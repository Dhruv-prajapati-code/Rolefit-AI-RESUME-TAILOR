const { pool } = require('../config/db');
const { extractKeywords } = require('../ai/keywordExtractor');
const { tailorResumeBullets } = require('../ai/resumeTailor');
const { scoreResume } = require('../ai/atsScorer');
const { generateEmail } = require('../ai/emailGenerator');
const { generateProjectBullets } = require('../ai/projectBulletGenerator');
const { findRelevantProjects } = require('../ai/embeddings');

/**
 * Full resume tailoring pipeline.
 */
async function tailorResume(userId, resumeId, jobId) {
  // Fetch resume
  const resumeResult = await pool.query(
    'SELECT * FROM resumes WHERE id = $1 AND user_id = $2',
    [resumeId, userId]
  );
  const resume = resumeResult.rows[0];
  if (!resume) throw Object.assign(new Error('Resume not found.'), { status: 404 });

  // Fetch job
  const jobResult = await pool.query(
    'SELECT * FROM jobs WHERE id = $1 AND user_id = $2',
    [jobId, userId]
  );
  const job = jobResult.rows[0];
  if (!job) throw Object.assign(new Error('Job not found.'), { status: 404 });

  // Step 1: Extract keywords from job description
  let extractedSkills = job.extracted_skills;
  if (!extractedSkills) {
    extractedSkills = await extractKeywords(job.description);
    await pool.query(
      'UPDATE jobs SET extracted_skills = $1 WHERE id = $2',
      [JSON.stringify(extractedSkills), jobId]
    );
  }

  // Step 2: Find relevant projects
  const relevantProjects = await findRelevantProjects(jobId, userId, 3);

  // Step 3: Tailor resume bullets
  const resumeData = resume.structured_data || {};
  const allBullets = [];
  if (resumeData.experience) {
    for (const exp of resumeData.experience) {
      if (exp.bullets) allBullets.push(...exp.bullets);
    }
  }

  let tailoredBullets = { tailored_bullets: allBullets };
  if (allBullets.length > 0) {
    const allSkills = [
      ...(extractedSkills.required_skills || []),
      ...(extractedSkills.technologies || []),
    ];
    tailoredBullets = await tailorResumeBullets(allBullets, allSkills);
  }

  // Step 4: Generate project bullets for selected projects
  const projectBullets = [];
  for (const project of relevantProjects) {
    if (!project.bullet_points || project.bullet_points.length === 0) {
      try {
        const bullets = await generateProjectBullets(project);
        projectBullets.push({ ...project, bullet_points: bullets.bullet_points });
      } catch {
        projectBullets.push(project);
      }
    } else {
      projectBullets.push(project);
    }
  }

  // Build tailored data
  const tailoredData = {
    ...resumeData,
    tailored_experience_bullets: tailoredBullets.tailored_bullets,
    selected_projects: projectBullets,
    job_skills: extractedSkills,
  };

  // Step 5: ATS Score
  const atsResult = await scoreResume(resumeData, job.description);

  // Extremely strict score parsing to guarantee an integer
  let finalAtsScore = 0;
  try {
    const rawVal = atsResult.score ?? atsResult.ats_score ?? 0;
    let floatVal = parseFloat(String(rawVal));
    if (isNaN(floatVal)) floatVal = 0;

    // Scale 0..1 to 0..100
    if (floatVal > 0 && floatVal <= 1) {
      floatVal = floatVal * 100;
    }

    finalAtsScore = parseInt(Math.round(floatVal), 10);
    if (isNaN(finalAtsScore)) finalAtsScore = 0;
  } catch (e) {
    console.error('[DEBUG] Failed to parse AI score:', e);
  }

  console.log(`[DEBUG] AI Raw Score: ${atsResult.score ?? atsResult.ats_score}, Final Normalized ATS Score for DB: ${finalAtsScore}`);

  // Store tailored resume
  const { rows } = await pool.query(
    `INSERT INTO tailored_resumes (user_id, resume_id, job_id, tailored_data, ats_score, ats_feedback, selected_projects)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      userId,
      resumeId,
      jobId,
      JSON.stringify(tailoredData),
      finalAtsScore, // Strictly an integer now
      JSON.stringify(atsResult),
      relevantProjects.map(p => p.id)
    ]
  );

  return rows[0];
}

/**
 * Get ATS score for a resume against a job.
 */
async function getAtsScore(userId, resumeId, jobId) {
  const resumeResult = await pool.query(
    'SELECT structured_data FROM resumes WHERE id = $1 AND user_id = $2',
    [resumeId, userId]
  );
  const jobResult = await pool.query(
    'SELECT description FROM jobs WHERE id = $1 AND user_id = $2',
    [jobId, userId]
  );

  if (resumeResult.rows.length === 0 || jobResult.rows.length === 0) {
    throw Object.assign(new Error('Resume or job not found.'), { status: 404 });
  }

  return scoreResume(resumeResult.rows[0].structured_data, jobResult.rows[0].description);
}

/**
 * Generate an application email.
 */
async function getApplicationEmail(userId, resumeId, jobId) {
  const resumeResult = await pool.query(
    'SELECT structured_data FROM resumes WHERE id = $1 AND user_id = $2',
    [resumeId, userId]
  );
  const jobResult = await pool.query(
    'SELECT * FROM jobs WHERE id = $1 AND user_id = $2',
    [jobId, userId]
  );

  if (resumeResult.rows.length === 0 || jobResult.rows.length === 0) {
    throw Object.assign(new Error('Resume or job not found.'), { status: 404 });
  }

  const rd = resumeResult.rows[0].structured_data || {};
  const job = jobResult.rows[0];

  return generateEmail({
    jobTitle: job.title,
    company: job.company,
    candidateName: rd.name,
    keySkills: rd.skills,
    candidateSummary: rd.summary,
  });
}

/**
 * Get user's tailored resumes.
 */
async function getTailoredResumes(userId) {
  const { rows } = await pool.query(
    `SELECT tr.*,
            json_build_object('title', j.title, 'company', j.company) AS jobs,
            json_build_object('title', r.title) AS resumes
     FROM tailored_resumes tr
     LEFT JOIN jobs j ON tr.job_id = j.id
     LEFT JOIN resumes r ON tr.resume_id = r.id
     WHERE tr.user_id = $1
     ORDER BY tr.created_at DESC`,
    [userId]
  );
  return rows;
}

module.exports = { tailorResume, getAtsScore, getApplicationEmail, getTailoredResumes };

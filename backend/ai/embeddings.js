const { pool } = require('../config/db');

/**
 * Find the most relevant projects for a given job using keyword matching.
 * Vector embeddings have been removed — uses simple text-based relevance.
 */
async function findRelevantProjects(jobId, userId, limit = 3) {
  // Get job description
  const jobResult = await pool.query(
    'SELECT * FROM jobs WHERE id = $1 AND user_id = $2',
    [jobId, userId]
  );
  const job = jobResult.rows[0];
  if (!job) throw new Error('Job not found.');

  // Get all user projects
  const projectsResult = await pool.query(
    'SELECT * FROM projects WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  const projects = projectsResult.rows;

  if (!projects || projects.length === 0) return [];
  if (projects.length <= limit) return projects;

  // Simple keyword matching: score projects by how many job keywords appear in project text
  const jobText = [job.title, job.company, job.description].filter(Boolean).join(' ').toLowerCase();
  const jobWords = new Set(
    jobText.split(/\W+/).filter(w => w.length > 2)
  );

  const scored = projects.map(project => {
    const projectText = [
      project.name,
      project.description,
      ...(project.tech_stack || []),
      ...(project.features || []),
      ...(project.bullet_points || []),
    ].filter(Boolean).join(' ').toLowerCase();

    const projectWords = projectText.split(/\W+/).filter(w => w.length > 2);
    const matchCount = projectWords.filter(w => jobWords.has(w)).length;

    return { ...project, relevance: matchCount };
  });

  scored.sort((a, b) => b.relevance - a.relevance);
  return scored.slice(0, limit);
}

module.exports = { findRelevantProjects };

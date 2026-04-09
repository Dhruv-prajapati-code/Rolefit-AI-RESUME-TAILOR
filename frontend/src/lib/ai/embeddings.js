import { pool } from '../db.js';

/**
 * Find the most relevant projects for a given job using keyword matching.
 * Vector embeddings have been removed — uses simple text-based relevance scoring.
 */
export async function findRelevantProjects(jobId, userId, limit = 3) {
  // Get job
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

  // Simple keyword matching: score projects by how many job keywords appear
  const jobText = [job.title, job.company, job.description].filter(Boolean).join(' ').toLowerCase();
  const jobWords = new Set(jobText.split(/\W+/).filter(w => w.length > 2));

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

    return { ...project, similarity: matchCount };
  });

  scored.sort((a, b) => b.similarity - a.similarity);
  return scored.slice(0, limit);
}

/**
 * Store job embedding is a no-op now (keyword matching only).
 * Kept for API compatibility with existing route code.
 */
export async function storeJobEmbedding(jobId) {
  // No-op: embeddings removed. Keyword matching is done at query time.
  return null;
}

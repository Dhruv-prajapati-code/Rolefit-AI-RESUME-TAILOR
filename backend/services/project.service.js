const { pool } = require('../config/db');

/**
 * Create a new project.
 */
async function createProject(userId, projectData) {
  const { rows } = await pool.query(
    `INSERT INTO projects (user_id, name, description, tech_stack, features, bullet_points, url)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      userId,
      projectData.name,
      projectData.description || null,
      projectData.tech_stack || [],
      projectData.features || [],
      projectData.bullet_points || [],
      projectData.url || null,
    ]
  );

  return rows[0];
}

/**
 * Get all projects for a user.
 */
async function getUserProjects(userId) {
  const { rows } = await pool.query(
    'SELECT * FROM projects WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  return rows;
}

/**
 * Get a single project.
 */
async function getProjectById(projectId, userId) {
  const { rows } = await pool.query(
    'SELECT * FROM projects WHERE id = $1 AND user_id = $2',
    [projectId, userId]
  );

  if (rows.length === 0) {
    throw Object.assign(new Error('Project not found.'), { status: 404 });
  }
  return rows[0];
}

/**
 * Update a project.
 */
async function updateProject(projectId, userId, updates) {
  // Build dynamic SET clause
  const fields = [];
  const values = [];
  let idx = 1;

  for (const [key, value] of Object.entries(updates)) {
    if (['name', 'description', 'tech_stack', 'features', 'bullet_points', 'url'].includes(key)) {
      fields.push(`${key} = $${idx}`);
      values.push(value);
      idx++;
    }
  }

  fields.push(`updated_at = NOW()`);
  values.push(projectId, userId);

  const { rows } = await pool.query(
    `UPDATE projects SET ${fields.join(', ')} WHERE id = $${idx} AND user_id = $${idx + 1} RETURNING *`,
    values
  );

  if (rows.length === 0) {
    throw Object.assign(new Error('Project not found.'), { status: 404 });
  }
  return rows[0];
}

/**
 * Delete a project.
 */
async function deleteProject(projectId, userId) {
  await pool.query(
    'DELETE FROM projects WHERE id = $1 AND user_id = $2',
    [projectId, userId]
  );
  return { message: 'Project deleted successfully.' };
}

module.exports = { createProject, getUserProjects, getProjectById, updateProject, deleteProject };

const { pool } = require('../config/db');

/**
 * Create a new application entry.
 */
async function createApplication(userId, appData) {
  const { rows } = await pool.query(
    `INSERT INTO applications (user_id, job_id, tailored_resume_id, status, notes, applied_at)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      userId,
      appData.job_id,
      appData.tailored_resume_id || null,
      appData.status || 'saved',
      appData.notes || null,
      appData.status === 'applied' ? new Date().toISOString() : null,
    ]
  );

  // Join job info
  if (rows[0] && rows[0].job_id) {
    const jobResult = await pool.query(
      'SELECT title, company FROM jobs WHERE id = $1',
      [rows[0].job_id]
    );
    rows[0].jobs = jobResult.rows[0] || null;
  }

  return rows[0];
}

/**
 * Get all applications for a user.
 */
async function getUserApplications(userId) {
  const { rows } = await pool.query(
    `SELECT a.*, json_build_object('title', j.title, 'company', j.company) AS jobs
     FROM applications a
     LEFT JOIN jobs j ON a.job_id = j.id
     WHERE a.user_id = $1
     ORDER BY a.created_at DESC`,
    [userId]
  );
  return rows;
}

/**
 * Update application status.
 */
async function updateApplication(appId, userId, updates) {
  const fields = [];
  const values = [];
  let idx = 1;

  if (updates.status) {
    fields.push(`status = $${idx}`);
    values.push(updates.status);
    idx++;
    if (updates.status === 'applied') {
      fields.push(`applied_at = $${idx}`);
      values.push(new Date().toISOString());
      idx++;
    }
  }
  if (updates.notes !== undefined) {
    fields.push(`notes = $${idx}`);
    values.push(updates.notes);
    idx++;
  }

  fields.push(`updated_at = NOW()`);
  values.push(appId, userId);

  const { rows } = await pool.query(
    `UPDATE applications SET ${fields.join(', ')} WHERE id = $${idx} AND user_id = $${idx + 1} RETURNING *`,
    values
  );

  if (rows.length === 0) {
    throw Object.assign(new Error('Application not found.'), { status: 404 });
  }

  // Join job info
  if (rows[0].job_id) {
    const jobResult = await pool.query(
      'SELECT title, company FROM jobs WHERE id = $1',
      [rows[0].job_id]
    );
    rows[0].jobs = jobResult.rows[0] || null;
  }

  return rows[0];
}

/**
 * Delete an application.
 */
async function deleteApplication(appId, userId) {
  await pool.query(
    'DELETE FROM applications WHERE id = $1 AND user_id = $2',
    [appId, userId]
  );
  return { message: 'Application deleted successfully.' };
}

module.exports = { createApplication, getUserApplications, updateApplication, deleteApplication };

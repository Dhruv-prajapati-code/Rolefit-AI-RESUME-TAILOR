const { pool } = require('../config/db');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const { structureResume } = require('../ai/resumeStructurer');

/**
 * Parse file buffer to extract text.
 */
async function extractText(fileBuffer, mimeType) {
  if (mimeType === 'application/pdf') {
    const data = await pdfParse(fileBuffer);
    return data.text;
  }

  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/msword'
  ) {
    const result = await mammoth.extractRawText({ buffer: fileBuffer });
    return result.value;
  }

  throw Object.assign(new Error('Unsupported file type. Upload PDF or DOCX.'), { status: 400 });
}

/**
 * Upload and parse a resume.
 */
async function uploadResume(userId, file, title) {
  const rawText = await extractText(file.buffer, file.mimetype);

  let structuredData = null;
  try {
    structuredData = await structureResume(rawText);
  } catch (err) {
    console.warn('AI resume structuring failed, storing raw text only:', err.message);
  }

  const { rows } = await pool.query(
    `INSERT INTO resumes (user_id, title, raw_text, structured_data, file_type)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      userId,
      title || file.originalname || 'My Resume',
      rawText,
      structuredData ? JSON.stringify(structuredData) : null,
      file.mimetype.includes('pdf') ? 'pdf' : 'docx',
    ]
  );

  return rows[0];
}

/**
 * Get all resumes for a user.
 */
async function getUserResumes(userId) {
  const { rows } = await pool.query(
    'SELECT * FROM resumes WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  return rows;
}

/**
 * Get a single resume by ID (must belong to user).
 */
async function getResumeById(resumeId, userId) {
  const { rows } = await pool.query(
    'SELECT * FROM resumes WHERE id = $1 AND user_id = $2',
    [resumeId, userId]
  );

  if (rows.length === 0) {
    throw Object.assign(new Error('Resume not found.'), { status: 404 });
  }
  return rows[0];
}

/**
 * Delete a resume.
 */
async function deleteResume(resumeId, userId) {
  await pool.query(
    'DELETE FROM resumes WHERE id = $1 AND user_id = $2',
    [resumeId, userId]
  );
  return { message: 'Resume deleted successfully.' };
}

module.exports = { uploadResume, getUserResumes, getResumeById, deleteResume };

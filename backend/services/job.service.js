const { pool } = require('../config/db');
const cheerio = require('cheerio');

/**
 * Scrape job description from a URL.
 */
async function scrapeJobDescription(url) {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch job page (${response.status})`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);
    $('script, style, nav, footer, header, iframe').remove();

    const selectors = [
      '.job-description', '.description__text', '[data-job-description]',
      '.job-details', '#job-description', '.posting-description', 'article', 'main',
    ];

    let text = '';
    for (const sel of selectors) {
      const el = $(sel);
      if (el.length && el.text().trim().length > 100) {
        text = el.text().trim();
        break;
      }
    }

    if (!text) text = $('body').text().trim();
    text = text.replace(/\s+/g, ' ').trim();
    if (text.length > 10000) text = text.substring(0, 10000);

    return text;
  } catch (err) {
    console.error('Job scrape error:', err.message);
    throw Object.assign(new Error('Could not extract job description from link.'), { status: 400 });
  }
}

/**
 * Create a new job entry.
 */
async function createJob(userId, jobData) {
  let description = jobData.description;

  if (!description && jobData.source_url) {
    description = await scrapeJobDescription(jobData.source_url);
  }

  if (!description || description.trim().length < 20) {
    throw Object.assign(new Error('Job description is required (paste text or provide a link).'), { status: 400 });
  }

  const { rows } = await pool.query(
    `INSERT INTO jobs (user_id, title, company, description, source_url)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [userId, jobData.title || null, jobData.company || null, description, jobData.source_url || null]
  );

  return rows[0];
}

/**
 * Get all jobs for a user.
 */
async function getUserJobs(userId) {
  const { rows } = await pool.query(
    'SELECT * FROM jobs WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  return rows;
}

/**
 * Get a single job by ID.
 */
async function getJobById(jobId, userId) {
  const { rows } = await pool.query(
    'SELECT * FROM jobs WHERE id = $1 AND user_id = $2',
    [jobId, userId]
  );

  if (rows.length === 0) {
    throw Object.assign(new Error('Job not found.'), { status: 404 });
  }
  return rows[0];
}

/**
 * Delete a job.
 */
async function deleteJob(jobId, userId) {
  await pool.query(
    'DELETE FROM jobs WHERE id = $1 AND user_id = $2',
    [jobId, userId]
  );
  return { message: 'Job deleted successfully.' };
}

module.exports = { createJob, getUserJobs, getJobById, deleteJob, scrapeJobDescription };

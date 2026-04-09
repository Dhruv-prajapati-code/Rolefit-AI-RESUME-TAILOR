require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { pool } = require('./config/db');
const fs = require('fs');
const path = require('path');

async function run() {
  try {
    const { rows } = await pool.query(
      `SELECT latex_content, tailored_data
       FROM tailored_resumes
       ORDER BY created_at DESC
       LIMIT 1`
    );

    if (rows.length === 0) {
      console.error('No tailored resumes found.');
      return;
    }

    const data = rows[0];
    const latex = data.latex_content || 'NO LATEX CONTENT';
    fs.writeFileSync(path.join(__dirname, 'tailored_resume_debug.tex'), latex);
    console.log('Saved to tailored_resume_debug.tex');
    console.log('Tailored Data Keys:', Object.keys(data.tailored_data || {}));
  } catch (err) {
    console.error('Error fetching:', err.message);
  } finally {
    await pool.end();
  }
}

run();

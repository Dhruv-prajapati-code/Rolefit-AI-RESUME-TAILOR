import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

export async function GET(request) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;

  try {
    const { rows } = await pool.query(
      `SELECT a.*, json_build_object('title', j.title, 'company', j.company) AS jobs
       FROM applications a
       LEFT JOIN jobs j ON a.job_id = j.id
       WHERE a.user_id = $1
       ORDER BY a.created_at DESC`,
      [auth.user.id]
    );
    return NextResponse.json({ applications: rows });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    if (!body.job_id) return NextResponse.json({ error: 'job_id is required.' }, { status: 400 });

    const { rows } = await pool.query(
      `INSERT INTO applications (user_id, job_id, tailored_resume_id, status, notes, applied_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        auth.user.id, body.job_id,
        body.tailored_resume_id || null,
        body.status || 'saved', body.notes || null,
        body.status === 'applied' ? new Date().toISOString() : null,
      ]
    );

    const app = rows[0];

    // Join job info
    if (app.job_id) {
      const jobResult = await pool.query(
        'SELECT title, company FROM jobs WHERE id = $1',
        [app.job_id]
      );
      app.jobs = jobResult.rows[0] || null;
    }

    return NextResponse.json({ application: app }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

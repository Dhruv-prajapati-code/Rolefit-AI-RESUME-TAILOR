import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { generateEmail } from '@/lib/ai/emailGenerator';

export async function POST(request) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;

  try {
    const { resume_id, job_id } = await request.json();
    if (!resume_id || !job_id) {
      return NextResponse.json({ error: 'resume_id and job_id are required.' }, { status: 400 });
    }

    const [resumeResult, jobResult] = await Promise.all([
      pool.query('SELECT structured_data FROM resumes WHERE id = $1 AND user_id = $2', [resume_id, auth.user.id]),
      pool.query('SELECT * FROM jobs WHERE id = $1 AND user_id = $2', [job_id, auth.user.id]),
    ]);

    if (resumeResult.rows.length === 0 || jobResult.rows.length === 0) {
      return NextResponse.json({ error: 'Resume or job not found.' }, { status: 404 });
    }

    const rd = resumeResult.rows[0].structured_data || {};
    const job = jobResult.rows[0];
    const emailText = await generateEmail({
      jobTitle: job.title, company: job.company,
      candidateName: rd.name, keySkills: rd.skills, candidateSummary: rd.summary,
    });

    return NextResponse.json({ email: emailText });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

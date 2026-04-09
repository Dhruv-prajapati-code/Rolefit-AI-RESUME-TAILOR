import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

export async function PUT(request) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;

  try {
    const { tailored_id, latex_content } = await request.json();

    if (!tailored_id || latex_content === undefined) {
      return NextResponse.json({ error: 'tailored_id and latex_content are required.' }, { status: 400 });
    }

    const { rows } = await pool.query(
      `UPDATE tailored_resumes SET latex_content = $1
       WHERE id = $2 AND user_id = $3
       RETURNING *`,
      [latex_content, tailored_id, auth.user.id]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Tailored resume not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, tailored_resume: rows[0] }, { status: 200 });
  } catch (err) {
    console.error('[UPDATE LATEX ERROR]', err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

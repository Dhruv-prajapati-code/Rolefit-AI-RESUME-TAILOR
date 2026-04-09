import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

// GET single resume
export async function GET(request, { params }) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const { rows } = await pool.query(
      'SELECT * FROM resumes WHERE id = $1 AND user_id = $2',
      [id, auth.user.id]
    );
    if (rows.length === 0) return NextResponse.json({ error: 'Resume not found.' }, { status: 404 });
    return NextResponse.json({ resume: rows[0] });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE resume
export async function DELETE(request, { params }) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    // Delete dependent tailored_resumes first (foreign key)
    await pool.query(
      'DELETE FROM tailored_resumes WHERE resume_id = $1 AND user_id = $2',
      [id, auth.user.id]
    );
    // Now delete the resume
    await pool.query(
      'DELETE FROM resumes WHERE id = $1 AND user_id = $2',
      [id, auth.user.id]
    );
    return NextResponse.json({ message: 'Resume deleted.' });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

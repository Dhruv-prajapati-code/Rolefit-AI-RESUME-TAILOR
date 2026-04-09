import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

export async function GET(request, { params }) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const { rows } = await pool.query(
      'SELECT * FROM jobs WHERE id = $1 AND user_id = $2',
      [id, auth.user.id]
    );
    if (rows.length === 0) return NextResponse.json({ error: 'Job not found.' }, { status: 404 });
    return NextResponse.json({ job: rows[0] });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    await pool.query(
      'DELETE FROM jobs WHERE id = $1 AND user_id = $2',
      [id, auth.user.id]
    );
    return NextResponse.json({ message: 'Job deleted.' });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

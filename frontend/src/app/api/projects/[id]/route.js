import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

export async function GET(request, { params }) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const { rows } = await pool.query(
      'SELECT * FROM projects WHERE id = $1 AND user_id = $2',
      [id, auth.user.id]
    );
    if (rows.length === 0) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    return NextResponse.json({ project: rows[0] });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await request.json();

    // Build dynamic SET clause
    const allowedFields = ['name', 'description', 'tech_stack', 'features', 'bullet_points', 'url'];
    const fields = [];
    const values = [];
    let idx = 1;

    for (const [key, value] of Object.entries(body)) {
      if (allowedFields.includes(key)) {
        fields.push(`${key} = $${idx}`);
        values.push(value);
        idx++;
      }
    }

    fields.push('updated_at = NOW()');
    values.push(id, auth.user.id);

    const { rows } = await pool.query(
      `UPDATE projects SET ${fields.join(', ')} WHERE id = $${idx} AND user_id = $${idx + 1} RETURNING *`,
      values
    );
    if (rows.length === 0) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    return NextResponse.json({ project: rows[0] });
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
      'DELETE FROM projects WHERE id = $1 AND user_id = $2',
      [id, auth.user.id]
    );
    return NextResponse.json({ message: 'Project deleted.' });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

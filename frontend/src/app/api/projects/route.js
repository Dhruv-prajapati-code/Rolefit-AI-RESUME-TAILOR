import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

export async function GET(request) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;

  try {
    const { rows } = await pool.query(
      'SELECT * FROM projects WHERE user_id = $1 ORDER BY created_at DESC',
      [auth.user.id]
    );
    return NextResponse.json({ projects: rows });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    if (!body.name) return NextResponse.json({ error: 'Project name is required.' }, { status: 400 });

    const { rows } = await pool.query(
      `INSERT INTO projects (user_id, name, description, tech_stack, features, bullet_points, url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        auth.user.id, body.name, body.description || null,
        body.tech_stack || [], body.features || [],
        body.bullet_points || [], body.url || null,
      ]
    );

    return NextResponse.json({ project: rows[0] }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';

export async function PUT(request, { params }) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    const body = await request.json();

    const fields = [];
    const values = [];
    let idx = 1;

    if (body.status) {
      fields.push(`status = $${idx}`);
      values.push(body.status);
      idx++;
      if (body.status === 'applied') {
        fields.push(`applied_at = $${idx}`);
        values.push(new Date().toISOString());
        idx++;
      }
    }
    if (body.notes !== undefined) {
      fields.push(`notes = $${idx}`);
      values.push(body.notes);
      idx++;
    }

    fields.push('updated_at = NOW()');
    values.push(id, auth.user.id);

    const { rows } = await pool.query(
      `UPDATE applications SET ${fields.join(', ')} WHERE id = $${idx} AND user_id = $${idx + 1}
       RETURNING *`,
      values
    );

    if (rows.length === 0) return NextResponse.json({ error: 'Application not found.' }, { status: 404 });

    const app = rows[0];
    // Join job info
    if (app.job_id) {
      const jobResult = await pool.query(
        'SELECT title, company FROM jobs WHERE id = $1',
        [app.job_id]
      );
      app.jobs = jobResult.rows[0] || null;
    }

    return NextResponse.json({ application: app });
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
      'DELETE FROM applications WHERE id = $1 AND user_id = $2',
      [id, auth.user.id]
    );
    return NextResponse.json({ message: 'Application deleted.' });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

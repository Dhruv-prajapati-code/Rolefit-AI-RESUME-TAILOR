import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { generateLatexRaw } from '@/lib/latexUtils';

export async function POST(request) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;

  try {
    const { resume_id, latex_template } = await request.json();

    // If latex_template is provided, save it first
    if (resume_id && latex_template) {
      await pool.query(
        'UPDATE resumes SET latex_template = $1 WHERE id = $2 AND user_id = $3',
        [latex_template, resume_id, auth.user.id]
      );
    }

    if (!resume_id) {
      return NextResponse.json({ error: 'resume_id is required.' }, { status: 400 });
    }

    const { rows } = await pool.query(
      'SELECT * FROM resumes WHERE id = $1 AND user_id = $2',
      [resume_id, auth.user.id]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Resume not found.' }, { status: 404 });
    }

    const resume = rows[0];
    const compiledLatex = generateLatexRaw(resume.structured_data || {}, resume.latex_template);
    return NextResponse.json({ latex_content: compiledLatex }, { status: 200 });
  } catch (err) {
    console.error('[RESUME LATEX GEN ERROR]', err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

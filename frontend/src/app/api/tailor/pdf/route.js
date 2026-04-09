import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { verifyAuth } from '@/lib/auth';
import { generateLatexRaw } from '@/lib/latexUtils';

export async function POST(request) {
  const auth = verifyAuth(request);
  if (auth.error) return auth.error;

  try {
    const { tailored_id, use_original } = await request.json();
    if (!tailored_id) {
      return NextResponse.json({ error: 'tailored_id is required.' }, { status: 400 });
    }

    // Fetch tailored resume with joined resume data
    const { rows } = await pool.query(
      `SELECT tr.*, 
              json_build_object(
                'structured_data', r.structured_data,
                'created_at', r.created_at,
                'latex_template', r.latex_template
              ) AS resumes
       FROM tailored_resumes tr
       LEFT JOIN resumes r ON tr.resume_id = r.id
       WHERE tr.id = $1 AND tr.user_id = $2`,
      [tailored_id, auth.user.id]
    );

    const tailored = rows[0];
    if (!tailored) {
      return NextResponse.json({ error: 'Tailored resume not found.' }, { status: 404 });
    }

    if (use_original) {
      const originalData = tailored.resumes?.structured_data;
      if (!originalData) return NextResponse.json({ error: 'Original data missing.' }, { status: 400 });
      const originalLatex = generateLatexRaw(originalData, tailored.resumes?.latex_template);
      return NextResponse.json({ latex_content: originalLatex }, { status: 200 });
    }

    // The full tailored payload
    const tailoredData = tailored.tailored_data;
    if (!tailoredData) {
      return NextResponse.json({ error: 'Tailored data is empty.' }, { status: 400 });
    }

    const latexString = generateLatexRaw(tailoredData, tailoredData.latex_code);

    // Save to database
    await pool.query(
      'UPDATE tailored_resumes SET latex_content = $1 WHERE id = $2',
      [latexString, tailored_id]
    );

    return NextResponse.json({ latex_content: latexString }, { status: 200 });

  } catch (err) {
    console.error('[PDF GEN ERROR]', err.message, err.stack);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

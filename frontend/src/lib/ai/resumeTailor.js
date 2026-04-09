import { callOllama } from './ollama.js';
import { safeJsonParse } from './jsonParser.js';

const PROMPT_PREFIX = 'Think step by step internally. Do not show reasoning.\n\n';

export async function tailorResumeBullets(resumeBullets, jobSkills) {
  const bulletsText = Array.isArray(resumeBullets)
    ? resumeBullets.map((b, i) => `${i + 1}. ${b}`).join('\n')
    : resumeBullets;

  const skillsText = Array.isArray(jobSkills) ? jobSkills.join(', ') : jobSkills;

  const prompt = `${PROMPT_PREFIX}You are an expert resume writer.

TASK:
Rewrite the resume to match the job description.

RULES:
- Do NOT add fake skills
- Use only provided data
- Add keywords from job description
- Each bullet must start with action verbs
- Keep bullet points short
- Add measurable impact where possible
- Avoid generic phrases

Job Skills: ${skillsText}

Current Bullets:
${bulletsText}

Return JSON: { "tailored_bullets": ["bullet1", "bullet2", ...] }

Return ONLY valid output. No explanations.
Return only JSON.`;

  const response = await callOllama(prompt);
  return safeJsonParse(response, {
    tailored_bullets: Array.isArray(resumeBullets) ? resumeBullets : [],
  });
}

export async function tailorSkills(currentSkills, jobSkills) {
  const skillsText = Array.isArray(currentSkills) ? currentSkills.join(', ') : (currentSkills || '');
  const jobText = Array.isArray(jobSkills) ? jobSkills.join(', ') : (jobSkills || '');

  const prompt = `${PROMPT_PREFIX}You are a professional resume optimization assistant. Return ONLY valid JSON.

Reorganize and prioritize the candidate's technical skills to match the job requirements.
Keep all original skills, but put the ones most relevant to the job first.

Job Skills: ${jobText}
Current Skills: ${skillsText}

Return JSON: { "tailored_skills": ["Skill 1", "Skill 2", ...] }

Return ONLY valid output. No explanations.
Return only JSON.`;

  const response = await callOllama(prompt);
  return safeJsonParse(response, {
    tailored_skills: Array.isArray(currentSkills) ? currentSkills : [],
  });
}

export async function tailorLatexTemplate(latexCode, jobDescription) {
  if (!latexCode || latexCode.trim().length < 50) return latexCode;

  const prompt = `${PROMPT_PREFIX}You are an elite LaTeX assistant specialized in content tailoring. Optimize the candidate's LaTeX resume code for the target job description.

CRITICAL RULES:
1. STRICT LAYOUT PRESERVATION: Preserve every formatting command, spacing command, structural header, and styling macro exactly as provided.
2. TAILOR CONTENT ONLY: Adjust only the bullet points inside \\begin{itemize} blocks and any summary paragraph to match the job keywords.
3. PRESERVE STRUCTURE: Do NOT add, remove, or reorganize projects, titles, or headers. Only optimize the text strings inside them.
4. AGGRESSIVE OPTIMIZATION: Rewrite bullets to match required keywords and titles.
5. Output ONLY raw updated LaTeX code. No code blocks, no descriptions, no markdown.
6. Return ONLY valid output. No explanations.

Target Job Description:
"""
${jobDescription.substring(0, 3000)}
"""

Target LaTeX Code:
"""
${latexCode}
"""`;

  const response = await callOllama(prompt);

  if (!response) {
    console.warn('[LATEX TAILOR] AI returned empty response.');
    return latexCode;
  }

  let cleaned = response.trim();

  const startIndex = cleaned.indexOf('\\documentclass');
  const endIndex = cleaned.lastIndexOf('\\end{document}');

  if (startIndex !== -1 && endIndex !== -1) {
    cleaned = cleaned.substring(startIndex, endIndex + 14); // 14 is length of '\end{document}'
  } else if (startIndex !== -1) {
    cleaned = cleaned.substring(startIndex);
  }

  return cleaned.trim();
}

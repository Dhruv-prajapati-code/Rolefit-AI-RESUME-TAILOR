const { callOllama } = require('./ollama');

const PROMPT_PREFIX = 'Think step by step internally. Do not show reasoning.\n\n';

/**
 * Rewrite resume bullets to match a specific job description.
 */
async function tailorResumeBullets(resumeBullets, jobSkills) {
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

Job Description Skills: ${skillsText}

Current Resume Bullets:
${bulletsText}

FORMAT:
Return JSON: { "tailored_bullets": ["bullet1", "bullet2", ...] }

Return ONLY valid output. No explanations.
Return only JSON.`;

  const response = await callOllama(prompt);

  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    return JSON.parse(jsonMatch[0]);
  } catch {
    throw new Error('Failed to parse tailored resume response.');
  }
}

module.exports = { tailorResumeBullets };

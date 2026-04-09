import { callOllama } from './ollama';

const PROMPT_PREFIX = 'Think step by step internally. Do not show reasoning.\n\n';

export async function generateEmail({ jobTitle, company, candidateName, keySkills, candidateSummary }) {
  const prompt = `${PROMPT_PREFIX}You are a professional email writing assistant. Generate a concise, professional job application email.

Job Title: ${jobTitle || 'the open position'}
Company: ${company || 'your company'}
Candidate: ${candidateName || 'the candidate'}
Skills: ${Array.isArray(keySkills) && keySkills.length > 0 ? keySkills.join(', ') : 'Not specified'}
Summary: ${candidateSummary || 'Not specified'}

Requirements:
- Professional and confident tone
- 5-8 sentences maximum
- Include a clear subject line
- Mention relevant skills that match the role
- End with a professional sign-off

Return with "Subject:" on the first line. Do not cut off the email.`;

  return callOllama(prompt);
}

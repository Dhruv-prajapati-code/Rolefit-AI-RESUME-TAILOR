const { callOllama } = require('./ollama');

const PROMPT_PREFIX = 'Think step by step internally. Do not show reasoning.\n\n';

/**
 * Generate a professional job application email.
 */
async function generateEmail({ jobTitle, company, candidateName, keySkills, candidateSummary }) {
  const prompt = `${PROMPT_PREFIX}You are a professional email writing assistant. Generate a concise, professional job application email.

Job Title: ${jobTitle || 'the open position'}
Company Name: ${company || 'your company'}
Candidate Name: ${candidateName || 'the candidate'}
Key Skills: ${Array.isArray(keySkills) ? keySkills.join(', ') : (keySkills || '')}
Candidate Summary: ${candidateSummary || ''}

Requirements:
- Professional and confident tone
- 5-8 sentences maximum
- Include a clear subject line
- Mention relevant skills that match the role
- End with a professional sign-off

Return the email as plain text with "Subject:" on the first line.`;

  return callOllama(prompt);
}

module.exports = { generateEmail };

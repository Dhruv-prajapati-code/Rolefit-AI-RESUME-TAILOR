const { callOllama } = require('./ollama');

const PROMPT_PREFIX = 'Think step by step internally. Do not show reasoning.\n\n';

/**
 * Extract skills and keywords from a job description.
 */
async function extractKeywords(jobDescription) {
  if (!jobDescription || jobDescription.trim().length < 20) {
    throw new Error('Job description is too short to analyze.');
  }

  const prompt = `${PROMPT_PREFIX}Extract technical keywords from job description.

Job Description:
"""
${jobDescription.substring(0, 6000)}
"""

OUTPUT:
{
  "skills": [],
  "tools": [],
  "keywords": [],
  "required_skills": [],
  "technologies": [],
  "experience_keywords": [],
  "soft_skills": [],
  "experience_level": "junior|mid|senior|lead",
  "role_type": "frontend|backend|fullstack|devops|data|design|other"
}

Return only JSON.`;

  const response = await callOllama(prompt);

  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    return JSON.parse(jsonMatch[0]);
  } catch {
    throw new Error('Failed to parse keyword extraction response.');
  }
}

module.exports = { extractKeywords };

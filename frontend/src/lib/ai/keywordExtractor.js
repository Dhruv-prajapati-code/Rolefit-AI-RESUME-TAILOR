import { callOllama } from './ollama';
import { safeJsonParse } from './jsonParser';

const PROMPT_PREFIX = 'Think step by step internally. Do not show reasoning.\n\n';

export async function extractKeywords(jobDescription) {
  if (!jobDescription || jobDescription.trim().length < 20) {
    throw new Error('Job description too short.');
  }

  const prompt = `${PROMPT_PREFIX}Extract technical keywords from job description.

Job Description:
"""
${jobDescription.substring(0, 6000)}
"""

Analyze and extract: job_title, company_name, required_skills, technologies, experience_keywords, soft_skills, experience_level (junior/mid/senior/lead), role_type (frontend/backend/fullstack/devops/data/design/other).

OUTPUT:
{
  "job_title": "string",
  "company_name": "string",
  "skills": [],
  "tools": [],
  "keywords": [],
  "required_skills": [],
  "technologies": [],
  "experience_keywords": [],
  "soft_skills": [],
  "experience_level": "string",
  "role_type": "string"
}

Return only JSON.`;

  const response = await callOllama(prompt);
  return safeJsonParse(response, {
    job_title: null,
    company_name: null,
    required_skills: [],
    technologies: [],
    experience_keywords: [],
    soft_skills: [],
  });
}

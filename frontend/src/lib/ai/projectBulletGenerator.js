import { callOllama } from './ollama';
import { safeJsonParse } from './jsonParser';

const PROMPT_PREFIX = 'Think step by step internally. Do not show reasoning.\n\n';

export async function generateProjectBullets(project, jobTitle = '', jobSkills = '') {
  const prompt = `${PROMPT_PREFIX}Improve resume project bullets:
- Strong verbs
- Add measurable results
- Remove weak phrases
${jobTitle ? `Tailor the bullets to highlight skills relevant to this job title: ${jobTitle}` : ''}
${jobSkills ? `Make sure to emphasize these skills if applicable: ${jobSkills}` : ''}

Project: ${project.name || ''}
Tech: ${Array.isArray(project.tech_stack) ? project.tech_stack.join(', ') : (project.tech_stack || '')}
Description: ${project.description || ''}
Features: ${Array.isArray(project.features) ? project.features.join(', ') : (project.features || '')}

Return JSON: { "bullet_points": ["bullet1", "bullet2", "bullet3"] }

Return only JSON.`;

  const response = await callOllama(prompt);
  return safeJsonParse(response, { bullet_points: [] });
}

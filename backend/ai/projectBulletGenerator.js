const { callOllama } = require('./ollama');

const PROMPT_PREFIX = 'Think step by step internally. Do not show reasoning.\n\n';

/**
 * Generate resume bullet points from a project description.
 */
async function generateProjectBullets(project) {
  const prompt = `${PROMPT_PREFIX}Improve resume project bullets:
- Strong verbs
- Add measurable results
- Remove weak phrases

Project Name: ${project.name || ''}
Tech Stack: ${Array.isArray(project.tech_stack) ? project.tech_stack.join(', ') : (project.tech_stack || '')}
Description: ${project.description || ''}
Features: ${Array.isArray(project.features) ? project.features.join(', ') : (project.features || '')}

Requirements:
- Use strong action verbs (Developed, Implemented, Engineered, Architected, etc.)
- Focus on technical impact and quantifiable results
- Generate exactly 3-4 bullet points
- Keep each bullet concise and impactful

Return JSON:
{ "bullet_points": ["bullet1", "bullet2", "bullet3"] }

Return only JSON.`;

  const response = await callOllama(prompt);

  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    return JSON.parse(jsonMatch[0]);
  } catch {
    throw new Error('Failed to parse project bullets response.');
  }
}

module.exports = { generateProjectBullets };

const { callOllama } = require('./ollama');

const PROMPT_PREFIX = 'Think step by step internally. Do not show reasoning.\n\n';

/**
 * Score a resume against a job description for ATS compatibility.
 */
async function scoreResume(resumeData, jobDescription) {
  const resumeSummary = typeof resumeData === 'string'
    ? resumeData
    : JSON.stringify(resumeData.experience || resumeData, null, 1).substring(0, 3000);

  const resumeSkills = Array.isArray(resumeData?.skills)
    ? resumeData.skills.join(', ')
    : 'Not specified';

  const prompt = `${PROMPT_PREFIX}You are an ATS system.

TASK:
Evaluate resume vs job description.

RULES:
- Be strict
- Compare skills and experience
- Do NOT give full score easily

Resume Skills: ${resumeSkills}
Resume Summary: ${resumeSummary}

Job Description:
${jobDescription.substring(0, 4000)}

OUTPUT JSON:
{
  "score": integer between 0 and 100,
  "matched_skills": [],
  "missing_skills": [],
  "improvements": []
}

Return only JSON.`;

  const response = await callOllama(prompt);

  try {
    // Extract JSON from response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    return JSON.parse(jsonMatch[0]);
  } catch {
    throw new Error('Failed to parse ATS score response.');
  }
}

module.exports = { scoreResume };

import { callOllama } from './ollama';
import { safeJsonParse } from './jsonParser';

const PROMPT_PREFIX = 'Think step by step internally. Do not show reasoning.\n\n';

export async function scoreResume(resumeData, jobDescription) {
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
  "ats_score": integer between 0 and 100,
  "matched_skills": [],
  "missing_skills": [],
  "keyword_gaps": [],
  "suggestions": [],
  "overall_feedback": ""
}

Return only JSON.`;

  const response = await callOllama(prompt);
  return safeJsonParse(response, {
    ats_score: 50,
    matched_skills: [],
    missing_skills: [],
    suggestions: ['Unable to fully analyze — try again.'],
    overall_feedback: '',
  });
}

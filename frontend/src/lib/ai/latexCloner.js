import { callOllama } from './ollama.js';

const PROMPT_PREFIX = 'Think step by step internally. Do not show reasoning.\n\n';

export async function cloneLatexTemplate(rawText) {
  if (!rawText || rawText.trim().length < 20) throw new Error('Resume text is too short to clone.');

  const prompt = `${PROMPT_PREFIX}You are an elite LaTeX compilation assistant specialized in modern resume design. Recreate the user's uploaded resume as a PERFECT, STRICTLY ONE-PAGE, compilable LaTeX document.

BASE ARCHITECTURE (Follow this EXACTLY):
\\documentclass[10pt,a4paper]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[left=0.4in, top=0.3in, right=0.4in, bottom=0.3in]{geometry}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
\\setlength{\\parindent}{0pt}
\\setlist[itemize]{leftmargin=*, itemsep=3pt, parsep=1pt, topsep=3pt}
\\titleformat{\\section}{\\large\\bfseries\\uppercase}{}{0em}{}[\\titlerule]
\\titlespacing*{\\section}{0pt}{8pt}{4pt}

\\begin{document}
% Header: Center the name.
% Use \\begin{center} {\\Huge \\textbf{Name}} \\\\ \\small ... \\end{center}
% Sections: Use \\section*{Title}
% Projects: \\textbf{Project Name --- Subtitle} \\hfill \\href{...}{[Link]}
% Escaping: Escape \\%, \\&, \\$, \\_, etc.
% NO UNICODE: Use standard LaTeX characters.
\\end{document}

CRITICAL RULES:
1. STRICT ONE-PAGE LIMIT: Skip minor items rather than overflow.
2. CONDENSE: If many projects/experiences, condense only overlength sections.
3. SPACING & LAYOUT REPLICATION: Replicate original layout spacing exactly.
4. EXTRACT LINKS: Include all URLs with \\href commands.
5. Output ONLY raw LaTeX code. No code blocks or markdown.

Resume text:
"""
${rawText.substring(0, 8000)}
"""`;

  const response = await callOllama(prompt);

  if (!response) {
    console.error('[LATEX CLONER] Received empty response from AI.');
    return `\\documentclass{article}\\begin{document}Error: AI failed to clone LaTeX\\end{document}`;
  }

  let cleaned = response.trim();
  if (cleaned.startsWith('\`\`\`latex')) cleaned = cleaned.substring(8);
  else if (cleaned.startsWith('\`\`\`tex')) cleaned = cleaned.substring(6);
  else if (cleaned.startsWith('\`\`\`')) cleaned = cleaned.substring(3);
  if (cleaned.endsWith('\`\`\`')) cleaned = cleaned.substring(0, cleaned.length - 3);

  return cleaned.trim();
}

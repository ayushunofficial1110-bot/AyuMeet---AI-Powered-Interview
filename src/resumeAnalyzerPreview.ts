export interface ResumeScoreItem {
  section: string;
  score: number;
  maxMarks: number;
}

export interface ResumeAnalysisRecord {
  id: number;
  userId: number;
  fileName: string;
  score: number;
  detectedSkills: string[];
  presentSections: string[];
  missingSections: string[];
  suggestions: string[];
  scoreBreakdown: ResumeScoreItem[];
  summaryMessage: string;
  createdAt: string;
}

const TECHNICAL_SKILLS: Array<{ label: string; regex: RegExp }> = [
  { label: 'Python', regex: /\bpython\b/i },
  { label: 'Java', regex: /\bjava\b(?!script)/i },
  { label: 'C++', regex: /(^|[^a-z0-9])c\+\+([^a-z0-9]|$)/i },
  { label: 'SQL', regex: /\bsql\b/i },
  { label: 'HTML', regex: /\bhtml5?\b/i },
  { label: 'CSS', regex: /\bcss3?\b/i },
  { label: 'JavaScript', regex: /\bjavascript\b|\bjs\b/i },
  { label: 'Flask', regex: /\bflask\b/i },
  { label: 'React', regex: /\breact(?:\.js|js)?\b/i },
  { label: 'MySQL', regex: /\bmysql\b/i },
  { label: 'SQLite', regex: /\bsqlite3?\b/i },
];

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_REGEX = /(?:\+?\d[\d\s\-()]{7,15}\d)/;
const METRIC_OR_ACTION_REGEX =
  /\b(built|developed|designed|implemented|created|improved|reduced|increased|led|managed|automated|tested)\b|\d+%/gi;

export function analyzeResumeTextPreview(text: string) {
  const lowered = text.toLowerCase();
  const words = text.match(/\b\w+\b/g) ?? [];
  const wordCount = words.length;
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const presentSections: string[] = [];
  const missingSections: string[] = [];
  const suggestions: string[] = [];
  const scoreBreakdown: ResumeScoreItem[] = [];

  // 1. Contact Information (10)
  const hasEmail = EMAIL_REGEX.test(text);
  const hasPhone = PHONE_REGEX.test(text);
  const hasProfileLink = ['linkedin', 'github', 'portfolio', 'contact'].some((t) => lowered.includes(t));
  let contactScore = 0;
  if (hasEmail) contactScore += 5;
  if (hasPhone || hasProfileLink) contactScore += 5;
  if (contactScore > 0) presentSections.push('Contact Information');
  else missingSections.push('Contact Information');
  if (!hasEmail || !hasPhone) {
    suggestions.push('Ensure clear contact details (email address and phone number) are placed at the top.');
  }
  scoreBreakdown.push({ section: 'Contact Information', score: contactScore, maxMarks: 10 });

  // 2. Education (15)
  const eduKeywords = [
    'education',
    'b.tech',
    'btech',
    'bca',
    'mca',
    'b.sc',
    'bsc',
    'bachelor',
    'master',
    'degree',
    'university',
    'college',
    'institute',
    'cgpa',
    'gpa',
  ];
  const eduHits = eduKeywords.filter((kw) => lowered.includes(kw)).length;
  const educationScore = eduHits >= 3 ? 15 : eduHits >= 1 ? 10 : 0;
  if (educationScore > 0) {
    presentSections.push('Education');
    if (eduHits < 3) {
      suggestions.push(
        'Improve education details by mentioning your degree, college name, graduation year, and CGPA/percentage.'
      );
    }
  } else {
    missingSections.push('Education');
    suggestions.push('Add an Education section with your degree, institution name, and graduation timeline.');
  }
  scoreBreakdown.push({ section: 'Education', score: educationScore, maxMarks: 15 });

  // 3. Technical Skills (20)
  const detectedSkills = TECHNICAL_SKILLS.filter((s) => s.regex.test(text)).map((s) => s.label);
  const hasSkillsHeading = ['skills', 'technical skills', 'technologies', 'programming languages'].some((kw) =>
    lowered.includes(kw)
  );
  const skillsScore =
    detectedSkills.length >= 5
      ? 20
      : detectedSkills.length >= 3
      ? 15
      : detectedSkills.length >= 1
      ? 10
      : hasSkillsHeading
      ? 5
      : 0;
  if (skillsScore > 0) {
    presentSections.push('Technical Skills');
    if (detectedSkills.length < 4) {
      suggestions.push(
        'Include more relevant technical skills (such as Python, SQL, HTML, CSS, JavaScript, or Flask) matched to your target role.'
      );
    }
  } else {
    missingSections.push('Technical Skills');
    suggestions.push(
      'Include a dedicated Technical Skills section listing your programming languages, frameworks, and databases.'
    );
  }
  scoreBreakdown.push({ section: 'Technical Skills', score: skillsScore, maxMarks: 20 });

  // 4. Projects (20)
  const projectKeywords = ['projects', 'project', 'academic project', 'capstone', 'built', 'developed', 'implemented'];
  const projectHits = projectKeywords.filter((kw) => lowered.includes(kw)).length;
  const hasProjectsHeader = ['projects', 'academic projects', 'personal projects', 'project'].some((kw) =>
    lowered.includes(kw)
  );
  const projectsScore = hasProjectsHeader && projectHits >= 2 ? 20 : hasProjectsHeader || projectHits >= 2 ? 12 : 0;
  if (projectsScore > 0) {
    presentSections.push('Projects');
    if (projectsScore < 20) {
      suggestions.push('Expand project descriptions to explain the tech stack used and what you personally built.');
    }
  } else {
    missingSections.push('Projects');
    suggestions.push(
      'Add a Projects section highlighting 2–3 academic or personal software projects with technologies used.'
    );
  }
  scoreBreakdown.push({ section: 'Projects', score: projectsScore, maxMarks: 20 });

  // 5. Work Experience (15)
  const expKeywords = [
    'experience',
    'work experience',
    'internship',
    'intern',
    'employment',
    'trainee',
    'industrial training',
  ];
  const expHits = expKeywords.filter((kw) => lowered.includes(kw)).length;
  const experienceScore = expHits >= 2 ? 15 : expHits === 1 ? 10 : 0;
  if (experienceScore > 0) presentSections.push('Work Experience');
  else {
    missingSections.push('Work Experience');
    suggestions.push('Include internships, industrial training, or part-time work experience if available.');
  }
  scoreBreakdown.push({ section: 'Work Experience', score: experienceScore, maxMarks: 15 });

  // 6. Certifications (10)
  const certKeywords = ['certifications', 'certification', 'certificate', 'certified', 'coursera', 'udemy', 'nptel', 'workshop'];
  const certHits = certKeywords.filter((kw) => lowered.includes(kw)).length;
  const certificationsScore = certHits >= 1 ? 10 : 0;
  if (certificationsScore > 0) presentSections.push('Certifications');
  else {
    missingSections.push('Certifications');
    suggestions.push('Include relevant certifications, completed workshops, or verified online courses if available.');
  }
  scoreBreakdown.push({ section: 'Certifications', score: certificationsScore, maxMarks: 10 });

  // 7. Readability & Completeness (10)
  const actionMatches = (text.match(METRIC_OR_ACTION_REGEX) ?? []).length;
  let readabilityScore = 0;
  if (wordCount >= 120) readabilityScore += 4;
  else if (wordCount >= 60) readabilityScore += 2;
  if (lines.length >= 12) readabilityScore += 3;
  if (actionMatches >= 2) readabilityScore += 3;
  else {
    suggestions.push('Add measurable achievements and strong action verbs (such as built, improved, or reduced by X%).');
  }
  if (wordCount < 120) {
    suggestions.push('Improve resume completeness with fuller bullet points describing your academic work and skills.');
  }
  scoreBreakdown.push({ section: 'Readability & Completeness', score: readabilityScore, maxMarks: 10 });

  const score =
    contactScore +
    educationScore +
    skillsScore +
    projectsScore +
    experienceScore +
    certificationsScore +
    readabilityScore;

  if (suggestions.length === 0) {
    suggestions.push('Great structure! Keep tailoring your skills and project impact statements for each job description.');
  }

  let summaryMessage =
    'Needs improvement. Add missing core sections and technical keywords to make your resume placement-ready.';
  if (score >= 75) {
    summaryMessage = 'Well-structured resume with strong section coverage across key placement areas.';
  } else if (score >= 50) {
    summaryMessage = 'Good foundation. Addressing the missing sections and suggestions below will strengthen your resume.';
  }

  return {
    score,
    detectedSkills,
    presentSections,
    missingSections,
    suggestions,
    scoreBreakdown,
    summaryMessage,
  };
}

export function extractBasicTextFromPdfBytes(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const header = String.fromCharCode(...bytes.slice(0, 5));
  if (header !== '%PDF-') {
    return '';
  }
  const raw = new TextDecoder('latin1').decode(bytes);
  const chunks: string[] = [];
  const parensMatches = raw.match(/\(([^()\\]{2,200})\)/g) ?? [];
  for (const m of parensMatches) {
    const inner = m.slice(1, -1).replace(/[^\x20-\x7E\n\r\t]/g, ' ').trim();
    if (inner.length >= 2) {
      chunks.push(inner);
    }
  }
  return chunks.join(' ');
}

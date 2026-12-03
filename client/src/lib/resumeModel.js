// The single source of truth for resume data. The backend fills this shape
// (via Gemini structured output) and every template renders from it.
export function createEmptyResume(goal = 'internship') {
  return {
    goal,
    personal: { fullName: '', headline: '', email: '', phone: '', location: '', linkedin: '', github: '', portfolio: '' },
    summary: '',
    education: [], // { institution, degree, field, location, startYear, endYear, grade }
    skills: [], // { category, items: [] }
    projects: [], // { name, role, techStack: [], link, startDate, endDate, bullets: [] }
    experience: [], // { title, organization, location, type, startDate, endDate, bullets: [] }
    certifications: [], // { name, issuer, date, link }
    achievements: [], // string[]
    languages: [], // { name, proficiency }
    extracurriculars: [], // { role, organization, description }
  };
}

export const SECTION_KEYS = ['personal', 'summary', 'education', 'skills', 'projects', 'experience', 'certifications', 'achievements', 'languages', 'extracurriculars'];

export const SECTION_LABELS = {
  personal: 'Contact details',
  summary: 'Summary',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  experience: 'Experience',
  certifications: 'Certifications',
  achievements: 'Achievements',
  languages: 'Languages',
  extracurriculars: 'Extracurriculars',
};

/** Which top-level sections differ between two resumes. */
export function diffSections(prev, next) {
  if (!prev || !next) return [];
  return SECTION_KEYS.filter((k) => JSON.stringify(prev[k]) !== JSON.stringify(next[k]));
}

// Rough completeness score (0–100) used for the progress bar.
export function completeness(resume) {
  if (!resume) return 0;
  const p = resume.personal || {};
  const checks = [
    Boolean(p.fullName),
    Boolean(p.email),
    Boolean(p.phone),
    Boolean(p.location),
    Boolean(p.linkedin || p.github || p.portfolio),
    resume.education?.length > 0,
    resume.skills?.length > 0,
    resume.projects?.length > 0 || resume.experience?.length > 0,
    resume.certifications?.length > 0 || resume.achievements?.length > 0,
    resume.languages?.length > 0 || resume.extracurriculars?.length > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export function isResumeEmpty(resume) {
  return completeness(resume) === 0 && !resume?.summary;
}

/** Name_Resume.pdf, safe for every OS. */
export function pdfFileName(resume) {
  const name = (resume?.personal?.fullName || 'My')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return `${name || 'My'}_Resume.pdf`;
}

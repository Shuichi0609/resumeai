// Helpers shared by every template (HTML preview + PDF), so new templates stay small.

// Section order depends on what the student is applying for.
export const SECTION_ORDER = {
  internship: ['summary', 'education', 'skills', 'projects', 'experience', 'certifications', 'achievements', 'extracurriculars', 'languages'],
  job: ['summary', 'experience', 'projects', 'skills', 'education', 'certifications', 'achievements', 'extracurriculars', 'languages'],
  freelance: ['summary', 'skills', 'projects', 'experience', 'education', 'certifications', 'achievements', 'languages', 'extracurriculars'],
};

export function sectionTitle(key, goal) {
  if (key === 'experience') return goal === 'freelance' ? 'Client Work & Experience' : 'Experience';
  return {
    summary: 'Summary',
    education: 'Education',
    skills: 'Skills',
    projects: 'Projects',
    certifications: 'Certifications',
    achievements: 'Achievements',
    languages: 'Languages',
    extracurriculars: 'Extracurricular Activities',
  }[key];
}

export function hasSection(resume, key) {
  const v = resume?.[key];
  return Array.isArray(v) ? v.length > 0 : Boolean(v);
}

/** Ordered list of section keys that actually have content. */
export function visibleSections(resume) {
  const order = SECTION_ORDER[resume?.goal] || SECTION_ORDER.internship;
  return order.filter((k) => hasSection(resume, k));
}

export function ensureUrl(url) {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export function displayUrl(url) {
  return String(url || '').replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '');
}

/** Contact items in display order; href is set for clickable ones. */
export function contactItems(p = {}) {
  return [
    p.location && { key: 'location', text: p.location },
    p.phone && { key: 'phone', text: p.phone, href: `tel:${p.phone.replace(/[^\d+]/g, '')}` },
    p.email && { key: 'email', text: p.email, href: `mailto:${p.email}` },
    p.linkedin && { key: 'linkedin', text: displayUrl(p.linkedin), href: ensureUrl(p.linkedin) },
    p.github && { key: 'github', text: displayUrl(p.github), href: ensureUrl(p.github) },
    p.portfolio && { key: 'portfolio', text: displayUrl(p.portfolio), href: ensureUrl(p.portfolio) },
  ].filter(Boolean);
}

export function dateRange(start, end) {
  if (start && end) return `${start} – ${end}`;
  return start || end || '';
}

export function degreeLine(e) {
  if (e.degree && e.field) return `${e.degree} in ${e.field}`;
  return e.degree || e.field || '';
}

export const joinParts = (...parts) => parts.filter(Boolean).join(', ');

// The PDF uses the built-in Helvetica font (WinAnsi encoding). Replace characters it
// can't draw so the PDF never shows garbage glyphs.
const PDF_REPLACEMENTS = { '‘': "'", '’': "'", '‚': "'", '“': '"', '”': '"', '„': '"', '₹': 'Rs.', '→': '->', '✓': '-', ' ': ' ', ' ': ' ', '​': '' };
const WINANSI_EXTRA = new Set('€ƒ…†‡ˆ‰Š‹ŒŽ•–—˜™š›œžŸ');
export function pdfSafe(text) {
  return String(text ?? '')
    .replace(/[‘’‚“”„₹→✓  ​]/g, (c) => PDF_REPLACEMENTS[c])
    .normalize('NFC')
    .split('')
    .filter((c) => c.charCodeAt(0) <= 0xff || WINANSI_EXTRA.has(c))
    .join('');
}

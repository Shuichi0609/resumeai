// Resume normalisation + the "never change facts" guard used after polishing.

const s = (v) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());
const arr = (v) => (Array.isArray(v) ? v : []);
const strList = (v) => arr(v).map(s).filter(Boolean);
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, s(o?.[k])]));
const nonEmpty = (o) => Object.values(o).some((v) => (Array.isArray(v) ? v.length : v));

export function emptyResume(goal = 'internship') {
  return normalizeResume({}, goal);
}

/** Coerce anything into the exact resume shape the client renders. */
export function normalizeResume(r = {}, goal = r?.goal || 'internship') {
  return {
    goal,
    personal: pick(r.personal, ['fullName', 'headline', 'email', 'phone', 'location', 'linkedin', 'github', 'portfolio']),
    summary: s(r.summary),
    education: arr(r.education).map((e) => pick(e, ['institution', 'degree', 'field', 'location', 'startYear', 'endYear', 'grade'])).filter(nonEmpty),
    skills: arr(r.skills).map((g) => ({ category: s(g?.category), items: strList(g?.items) })).filter((g) => g.items.length),
    projects: arr(r.projects).map((p) => ({
      ...pick(p, ['name', 'role', 'link', 'startDate', 'endDate']),
      techStack: strList(p?.techStack),
      bullets: strList(p?.bullets),
    })).filter(nonEmpty),
    experience: arr(r.experience).map((x) => ({
      ...pick(x, ['title', 'organization', 'location', 'type', 'startDate', 'endDate']),
      bullets: strList(x?.bullets),
    })).filter(nonEmpty),
    certifications: arr(r.certifications).map((c) => pick(c, ['name', 'issuer', 'date', 'link'])).filter(nonEmpty),
    achievements: strList(r.achievements),
    languages: arr(r.languages).map((l) => pick(l, ['name', 'proficiency'])).filter(nonEmpty),
    extracurriculars: arr(r.extracurriculars).map((x) => pick(x, ['role', 'organization', 'description'])).filter(nonEmpty),
  };
}

// ── Fact guard ───────────────────────────────────────────────────────────────
const norm = (t) => s(t).toLowerCase().replace(/[^a-z0-9+#]/g, '');
const numbers = (t) => (s(t).match(/\d+(?:[.,]\d+)*/g) || []).map((n) => n.replace(/,/g, ''));

/** True if `text` contains no number that is absent from `source`. Blocks invented metrics. */
export function noNewNumbers(text, source) {
  const allowed = new Set(numbers(source));
  return numbers(text).every((n) => allowed.has(n));
}

const textOf = (o) => JSON.stringify(o ?? '');

/**
 * Take polished WORDING from `polished`, but keep every FACT from `original`.
 * Facts = names, contact details, links, dates, institutions, certificates, languages.
 * Wording = summary, headline, bullets, achievement phrasing, skill grouping.
 * Any rewrite that introduces a number not present in the source is rejected.
 */
export function mergePolished(original, polished) {
  const o = normalizeResume(original, original.goal);
  const p = normalizeResume(polished, original.goal);
  const allText = textOf(o);
  const out = structuredClone(o);

  out.personal.headline = p.personal.headline && noNewNumbers(p.personal.headline, allText) ? p.personal.headline : o.personal.headline;
  out.summary = p.summary && noNewNumbers(p.summary, allText) ? p.summary : o.summary;

  const polishBullets = (origList, polList) =>
    origList.map((entry, i) => {
      const cand = polList[i]?.bullets;
      const ok = cand?.length && cand.every((b) => noNewNumbers(b, textOf(entry)));
      return { ...entry, bullets: ok ? cand : entry.bullets };
    });
  out.projects = polishBullets(o.projects, p.projects);
  out.experience = polishBullets(o.experience, p.experience);

  out.achievements = o.achievements.map((a, i) => (p.achievements[i] && noNewNumbers(p.achievements[i], a) ? p.achievements[i] : a));
  out.extracurriculars = o.extracurriculars.map((x, i) => {
    const d = p.extracurriculars[i]?.description;
    return { ...x, description: d && noNewNumbers(d, textOf(x)) ? d : x.description };
  });

  // Skills: allow regrouping/renaming categories, but never add a skill, never lose one.
  const originalSkills = new Map();
  o.skills.forEach((g) => g.items.forEach((item) => originalSkills.set(norm(item), item)));
  const used = new Set();
  const groups = p.skills
    .map((g) => ({
      category: g.category,
      items: g.items.filter((item) => {
        const k = norm(item);
        if (!originalSkills.has(k) || used.has(k)) return false;
        used.add(k);
        return true;
      }),
    }))
    .filter((g) => g.items.length);
  const missing = [...originalSkills.entries()].filter(([k]) => !used.has(k)).map(([, v]) => v);
  if (missing.length) groups.push({ category: groups.length ? 'Other' : '', items: missing });
  out.skills = groups.length ? groups : o.skills;

  return out;
}

// Fields whose numbers must come straight from the student (never inferred/calculated).
const FACT_NUMBER_FIELDS = ['startYear', 'endYear', 'startDate', 'endDate', 'date', 'grade', 'phone'];

/**
 * Chat-time guard: blank any date/grade/phone value that contains a number the
 * student never typed (and that wasn't already in the resume). Stops the model from
 * e.g. calculating "start year 2022" from "3rd year, graduating 2026".
 * Returns the list of fields that were cleared (for logging).
 */
export function stripInventedNumbers(next, prev, userText) {
  const source = `${userText}\n${JSON.stringify(prev)}`;
  const cleared = [];
  const check = (obj, path) => {
    for (const key of FACT_NUMBER_FIELDS) {
      if (obj && typeof obj[key] === 'string' && obj[key] && !noNewNumbers(obj[key], source)) {
        cleared.push(`${path}.${key}=${obj[key]}`);
        obj[key] = '';
      }
    }
  };
  check(next.personal, 'personal');
  for (const section of ['education', 'projects', 'experience', 'certifications']) {
    next[section].forEach((entry, i) => check(entry, `${section}[${i}]`));
  }
  return cleared;
}

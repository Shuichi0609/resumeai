import { Fragment } from 'react';
import { contactItems, dateRange, degreeLine, displayUrl, ensureUrl, joinParts, sectionTitle, visibleSections } from '../shared.js';
import './classic.css';

function Entry({ title, subtitle, date, meta, bullets, children }) {
  return (
    <div className="cl-entry">
      <div className="cl-row">
        <span className="cl-entry-title">{title}</span>
        {date && <span className="cl-date">{date}</span>}
      </div>
      {(subtitle || meta) && (
        <div className="cl-row">
          <span className="cl-sub">{subtitle}</span>
          {meta && <span className="cl-meta">{meta}</span>}
        </div>
      )}
      {children}
      {bullets?.length > 0 && <ul className="cl-bullets">{bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>}
    </div>
  );
}

const Link = ({ href, children }) => (href ? <a href={href} target="_blank" rel="noreferrer">{children}</a> : children);

const RENDER = {
  summary: (r) => <p className="cl-text">{r.summary}</p>,
  education: (r) => r.education.map((e, i) => (
    <Entry key={i} title={e.institution || degreeLine(e)} date={dateRange(e.startYear, e.endYear)}
      subtitle={e.institution ? degreeLine(e) : ''} meta={joinParts(e.grade && `Grade: ${e.grade}`, e.location)} />
  )),
  skills: (r) => (
    <div className="cl-skills">
      {r.skills.map((g, i) => (
        <p key={i} className="cl-text">{g.category && <strong>{g.category}: </strong>}{g.items.join(', ')}</p>
      ))}
    </div>
  ),
  projects: (r) => r.projects.map((p, i) => (
    <Entry key={i}
      title={<>{p.name}{p.link && <> | <Link href={ensureUrl(p.link)}>{displayUrl(p.link)}</Link></>}</>}
      date={dateRange(p.startDate, p.endDate)}
      subtitle={joinParts(p.role, p.techStack?.length ? p.techStack.join(', ') : '')}
      bullets={p.bullets} />
  )),
  experience: (r) => r.experience.map((x, i) => (
    <Entry key={i} title={joinParts(x.title, x.type && `(${x.type})`).replace(', (', ' (')}
      date={dateRange(x.startDate, x.endDate)} subtitle={x.organization} meta={x.location} bullets={x.bullets} />
  )),
  certifications: (r) => (
    <ul className="cl-bullets">
      {r.certifications.map((c, i) => (
        <li key={i}>
          <Link href={ensureUrl(c.link)}><strong>{c.name}</strong></Link>
          {c.issuer && ` – ${c.issuer}`}{c.date && ` (${c.date})`}
        </li>
      ))}
    </ul>
  ),
  achievements: (r) => <ul className="cl-bullets">{r.achievements.map((a, i) => <li key={i}>{a}</li>)}</ul>,
  languages: (r) => (
    <p className="cl-text">
      {r.languages.map((l, i) => (
        <Fragment key={i}>{i > 0 && ', '}{l.name}{l.proficiency && ` (${l.proficiency})`}</Fragment>
      ))}
    </p>
  ),
  extracurriculars: (r) => (
    <ul className="cl-bullets">
      {r.extracurriculars.map((x, i) => (
        <li key={i}>
          <strong>{joinParts(x.role, x.organization).replace(', ', ' – ')}</strong>
          {x.description && `: ${x.description}`}
        </li>
      ))}
    </ul>
  ),
};

export default function ClassicPreview({ resume, highlight }) {
  const p = resume.personal;
  const flash = (key) => (highlight?.sections?.includes(key) ? 'cl-flash' : '');
  const contacts = contactItems(p);

  return (
    <div className="tpl-classic">
      <header className={`cl-header ${flash('personal')}`} key={`h-${flash('personal') && highlight.at}`}>
        <h1 className="cl-name">{p.fullName || 'Your Name'}</h1>
        {p.headline && <div className="cl-headline">{p.headline}</div>}
        {contacts.length > 0 && (
          <div className="cl-contact">
            {contacts.map((c, i) => (
              <Fragment key={c.key}>
                {i > 0 && <span className="cl-sep">|</span>}
                <Link href={c.href}>{c.text}</Link>
              </Fragment>
            ))}
          </div>
        )}
      </header>

      {visibleSections(resume).map((key) => (
        <section key={`${key}-${flash(key) && highlight.at}`} className={`cl-section ${flash(key)}`}>
          <h2 className="cl-heading">{sectionTitle(key, resume.goal)}</h2>
          {RENDER[key](resume)}
        </section>
      ))}
    </div>
  );
}

// Classic ATS template – real text PDF via @react-pdf/renderer (selectable text, clickable links).
import { Document, Page, View, Text, Link, StyleSheet } from '@react-pdf/renderer';
import { contactItems, dateRange, degreeLine, joinParts, pdfSafe as t, sectionTitle, visibleSections, ensureUrl, displayUrl } from '../shared.js';

const NAVY = '#0f1b3d';
const s = StyleSheet.create({
  page: { paddingTop: 34, paddingBottom: 34, paddingHorizontal: 40, fontFamily: 'Helvetica', fontSize: 10, lineHeight: 1.35, color: '#1a1a1a' },
  header: { alignItems: 'center', marginBottom: 6 },
  name: { fontFamily: 'Helvetica-Bold', fontSize: 20, lineHeight: 1.2, color: NAVY },
  headline: { fontSize: 10.5, lineHeight: 1.3, color: '#444', marginTop: 4 },
  contact: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 5, fontSize: 9, color: '#333' },
  sep: { color: '#999', marginHorizontal: 4 },
  link: { color: '#333', textDecoration: 'none' },
  section: { marginTop: 10 },
  heading: { fontFamily: 'Helvetica-Bold', fontSize: 10.5, color: NAVY, letterSpacing: 0.8, textTransform: 'uppercase', borderBottomWidth: 0.75, borderBottomColor: NAVY, paddingBottom: 2, marginBottom: 5 },
  entry: { marginBottom: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  bold: { fontFamily: 'Helvetica-Bold' },
  rowLeft: { flex: 1, paddingRight: 8 },
  date: { fontSize: 9.5, color: '#333' },
  sub: { fontFamily: 'Helvetica-Oblique', color: '#333' },
  text: { marginBottom: 2 },
  bulletRow: { flexDirection: 'row', marginTop: 1.5 },
  bulletDot: { width: 10, paddingLeft: 2 },
  bulletText: { flex: 1 },
});

const Bullets = ({ items }) => (items || []).map((b, i) => (
  <View key={i} style={s.bulletRow} wrap={false}>
    <Text style={s.bulletDot}>•</Text>
    <Text style={s.bulletText}>{t(b)}</Text>
  </View>
));

function Entry({ title, date, subtitle, meta, bullets }) {
  return (
    <View style={s.entry} wrap={!(bullets?.length > 4)}>
      <View style={s.row} wrap={false}>
        <Text style={[s.bold, s.rowLeft]}>{title}</Text>
        {date ? <Text style={s.date}>{t(date)}</Text> : null}
      </View>
      {subtitle || meta ? (
        <View style={s.row} wrap={false}>
          <Text style={[s.sub, s.rowLeft]}>{t(subtitle)}</Text>
          {meta ? <Text style={s.date}>{t(meta)}</Text> : null}
        </View>
      ) : null}
      <Bullets items={bullets} />
    </View>
  );
}

const RENDER = {
  summary: (r) => <Text style={s.text}>{t(r.summary)}</Text>,
  education: (r) => r.education.map((e, i) => (
    <Entry key={i} title={t(e.institution || degreeLine(e))} date={dateRange(e.startYear, e.endYear)}
      subtitle={e.institution ? degreeLine(e) : ''} meta={joinParts(e.grade && `Grade: ${e.grade}`, e.location)} />
  )),
  skills: (r) => r.skills.map((g, i) => (
    <Text key={i} style={s.text}>
      {g.category ? <Text style={s.bold}>{t(g.category)}: </Text> : null}
      {t(g.items.join(', '))}
    </Text>
  )),
  projects: (r) => r.projects.map((p, i) => (
    <Entry key={i}
      title={<>{t(p.name)}{p.link ? <Text style={{ fontFamily: 'Helvetica' }}>{'  |  '}<Link src={ensureUrl(p.link)} style={s.link}>{t(displayUrl(p.link))}</Link></Text> : null}</>}
      date={dateRange(p.startDate, p.endDate)}
      subtitle={joinParts(p.role, p.techStack?.join(', '))}
      bullets={p.bullets} />
  )),
  experience: (r) => r.experience.map((x, i) => (
    <Entry key={i} title={t(joinParts(x.title, x.type && `(${x.type})`).replace(', (', ' ('))}
      date={dateRange(x.startDate, x.endDate)} subtitle={x.organization} meta={x.location} bullets={x.bullets} />
  )),
  certifications: (r) => r.certifications.map((c, i) => (
    <View key={i} style={s.bulletRow} wrap={false}>
      <Text style={s.bulletDot}>•</Text>
      <Text style={s.bulletText}>
        {c.link
          ? <Link src={ensureUrl(c.link)} style={[s.link, s.bold]}>{t(c.name)}</Link>
          : <Text style={s.bold}>{t(c.name)}</Text>}
        {t(`${c.issuer ? ` – ${c.issuer}` : ''}${c.date ? ` (${c.date})` : ''}`)}
      </Text>
    </View>
  )),
  achievements: (r) => <Bullets items={r.achievements} />,
  languages: (r) => (
    <Text style={s.text}>{t(r.languages.map((l) => (l.proficiency ? `${l.name} (${l.proficiency})` : l.name)).join(', '))}</Text>
  ),
  extracurriculars: (r) => r.extracurriculars.map((x, i) => (
    <View key={i} style={s.bulletRow} wrap={false}>
      <Text style={s.bulletDot}>•</Text>
      <Text style={s.bulletText}>
        <Text style={s.bold}>{t(joinParts(x.role, x.organization).replace(', ', ' – '))}</Text>
        {x.description ? t(`: ${x.description}`) : ''}
      </Text>
    </View>
  )),
};

export default function ClassicPdf({ resume }) {
  const p = resume.personal;
  const contacts = contactItems(p);
  return (
    <Document title={t(`${p.fullName || 'Resume'} - Resume`)} author={t(p.fullName)} creator="ResumeAI" producer="ResumeAI" subject="Resume">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <Text style={s.name}>{t(p.fullName || 'Your Name')}</Text>
          {p.headline ? <Text style={s.headline}>{t(p.headline)}</Text> : null}
          {contacts.length ? (
            <View style={s.contact}>
              {contacts.map((c, i) => (
                <View key={c.key} style={{ flexDirection: 'row' }}>
                  {i > 0 ? <Text style={s.sep}>|</Text> : null}
                  {c.href ? <Link src={c.href} style={s.link}>{t(c.text)}</Link> : <Text>{t(c.text)}</Text>}
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {visibleSections(resume).map((key) => (
          <View key={key} style={s.section}>
            <Text style={s.heading} minPresenceAhead={40}>{sectionTitle(key, resume.goal)}</Text>
            {RENDER[key](resume)}
          </View>
        ))}
      </Page>
    </Document>
  );
}

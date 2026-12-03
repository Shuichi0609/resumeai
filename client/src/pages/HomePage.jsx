import { useNavigate } from 'react-router-dom';
import { ArrowRight, BadgeCheck, FileDown, Mic, ShieldCheck, Sparkles } from 'lucide-react';
import { GOAL_LIST, GOALS } from '../lib/goals.js';
import { useSession } from '../context/SessionContext.jsx';

const FEATURES = [
  { icon: Sparkles, title: 'Chat, don\'t fill forms', text: 'Answer naturally — the AI turns paragraphs into structured sections.' },
  { icon: ShieldCheck, title: 'Never invents facts', text: 'Only your real experience, polished with strong action verbs.' },
  { icon: BadgeCheck, title: 'ATS-friendly', text: 'Clean single-column layout that applicant tracking systems can read.' },
  { icon: Mic, title: 'Voice input', text: 'Speak your answers and edit the text before sending.' },
  { icon: FileDown, title: 'Real PDF export', text: 'Selectable text and clickable links, A4, ready to submit.' },
];

export default function HomePage() {
  const { session, startSession } = useSession();
  const navigate = useNavigate();

  const choose = (goalId) => {
    if (session && session.messages.length > 1 &&
        !window.confirm('Starting a new resume will clear your current chat. Continue?')) return;
    startSession(goalId);
    navigate('/builder');
  };

  return (
    <div className="home">
      <section className="hero">
        <span className="eyebrow"><Sparkles size={14} /> Generative AI career assistant</span>
        <h1>Build a job-ready resume<br />by <span className="grad">just chatting</span>.</h1>
        <p className="hero-sub">
          ResumeAI interviews you like a career coach, organises your answers and writes an
          ATS-friendly resume — using only the facts you give it.
        </p>
        {session && (
          <button className="resume-banner" onClick={() => navigate('/builder')}>
            Continue your <strong>{GOALS[session.goal]?.title.toLowerCase()}</strong> <ArrowRight size={16} />
          </button>
        )}
      </section>

      <section className="goals" aria-label="Choose a resume type">
        <h2 className="section-heading">What are you applying for?</h2>
        <div className="goal-grid">
          {GOAL_LIST.map((g) => {
            const Icon = g.icon;
            return (
              <button key={g.id} className="goal-card" onClick={() => choose(g.id)}>
                <span className="goal-icon"><Icon size={24} /></span>
                <h3>{g.label}</h3>
                <p>{g.description}</p>
                <ul>{g.focus.map((f) => <li key={f}>{f}</li>)}</ul>
                <span className="goal-cta">Start <ArrowRight size={16} /></span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="features" aria-label="Features">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="feature">
            <Icon size={20} />
            <div><h4>{title}</h4><p>{text}</p></div>
          </div>
        ))}
      </section>

      <footer className="footer">
        ResumeAI · Generative AI final project · Powered by Google Gemini. Your chat stays in your browser — nothing is stored on a server.
      </footer>
    </div>
  );
}

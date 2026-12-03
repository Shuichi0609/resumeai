import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useSession } from '../context/SessionContext.jsx';
import { GOALS } from '../lib/goals.js';
import { api } from '../lib/api.js';
import ChatPanel from '../components/ChatPanel.jsx';
import PreviewPanel from '../components/PreviewPanel.jsx';

const STAGE_LABEL = {
  collecting: 'Collecting details',
  confirming: 'Awaiting confirmation',
  generated: 'Resume generated',
};

export default function BuilderPage() {
  const { session } = useSession();
  const [tab, setTab] = useState('chat'); // mobile only

  // Check the backend once so problems show up immediately during a demo.
  useEffect(() => {
    api.health()
      .then((h) => { if (!h.hasKey) toast.error('The AI is not configured: GEMINI_API_KEY is missing on the server.', { id: 'health', duration: 8000 }); })
      .catch((e) => toast.error(e.message, { id: 'health' }));
  }, []);

  if (!session) return <Navigate to="/" replace />;
  const goal = GOALS[session.goal];
  const GoalIcon = goal.icon;

  return (
    <div className="builder">
      <div className="builder-bar">
        <span className="goal-badge"><GoalIcon size={15} /> {goal.title}</span>
        <span className={`stage stage-${session.stage}`}>{STAGE_LABEL[session.stage]}</span>
      </div>

      <div className="mobile-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'chat'} className={tab === 'chat' ? 'active' : ''} onClick={() => setTab('chat')}>Chat</button>
        <button role="tab" aria-selected={tab === 'preview'} className={tab === 'preview' ? 'active' : ''} onClick={() => setTab('preview')}>Preview</button>
      </div>

      <div className={`builder-grid show-${tab}`}>
        <ChatPanel />
        <PreviewPanel />
      </div>
    </div>
  );
}

import { Sparkles, User } from 'lucide-react';
import FormattedText from './FormattedText.jsx';

export default function ChatMessage({ role, content }) {
  const isUser = role === 'user';
  return (
    <div className={`msg ${isUser ? 'msg-user' : 'msg-ai'}`}>
      <div className="msg-avatar" aria-hidden>
        {isUser ? <User size={16} /> : <Sparkles size={16} />}
      </div>
      <div className="msg-bubble">
        <FormattedText text={content} />
      </div>
    </div>
  );
}

export function TypingIndicator({ label }) {
  return (
    <div className="msg msg-ai" aria-live="polite">
      <div className="msg-avatar" aria-hidden><Sparkles size={16} /></div>
      <div className="msg-bubble typing" aria-label={label || 'ResumeAI is typing'}>
        <span className="dot" /><span className="dot" /><span className="dot" />
        {label && <span className="typing-label">{label}</span>}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { MessageSquareText, Sparkles, PencilLine } from 'lucide-react';
import toast from 'react-hot-toast';
import ChatMessage, { TypingIndicator } from './ChatMessage.jsx';
import ChatInput from './ChatInput.jsx';
import { useSession } from '../context/SessionContext.jsx';
import { api } from '../lib/api.js';
import { diffSections, SECTION_LABELS } from '../lib/resumeModel.js';

const CONFIRM_RE = /^(yes|yep|yeah|sure|ok(ay)?|go ahead|looks good|perfect|generate( it)?|yes,? (please|generate( it| my resume)?))[.! ]*$/i;

const DEFAULT_CHIPS = {
  collecting: ['Skip this section', "I don't have any"],
  confirming: ['Yes, generate it', 'I want to add more'],
  generated: ['Make it shorter', 'Change my email', 'Add a project'],
};

export default function ChatPanel() {
  const { session, addMessage, removeMessage, updateSession, commitResume } = useSession();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(null); // null | 'thinking' | 'generating'
  const listRef = useRef(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [session.messages.length, busy]);

  /** Apply a new resume from the server; returns the changed section keys. */
  const applyResume = (prev, next) => {
    const changed = diffSections(prev, next);
    commitResume(next, changed);
    return changed;
  };

  const generate = async (resume) => {
    setBusy('generating');
    try {
      const r = await api.generate({ goal: session.goal, resume });
      applyResume(resume, r.resume);
      updateSession({ stage: 'generated', quickReplies: [] });
      addMessage(
        'assistant',
        `✨ **Your resume is ready!** ${r.message || ''}\n\n` +
          'Check the preview, then hit **Download PDF**. Want changes? Just ask — e.g. "change my phone number", "add a project" or "make it shorter".'
      );
      toast.success('Resume generated!');
    } catch (e) {
      updateSession({ stage: 'confirming' });
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const send = async (text = input) => {
    const content = text.trim();
    if (!content || busy) return;
    // A plain "yes" while confirming skips a round-trip and goes straight to generation.
    if (session.stage === 'confirming' && CONFIRM_RE.test(content)) {
      setInput('');
      addMessage('user', content);
      return generate(session.resume);
    }
    const userMsg = addMessage('user', content);
    setInput('');
    setBusy('thinking');
    const { goal, stage, resume } = session;
    try {
      const messages = [...session.messages, userMsg].map(({ role, content: c }) => ({ role, content: c }));
      const r = await api.chat({ goal, stage, resume, messages });
      addMessage('assistant', r.reply);
      const changed = applyResume(resume, r.resume);
      updateSession({ stage: r.stage, quickReplies: r.quickReplies || [] });
      if (stage === 'generated' && changed.length) {
        toast.success(`Updated: ${changed.map((k) => SECTION_LABELS[k]).join(', ')}`);
      }
      if (r.action === 'generate') {
        setBusy(null);
        await generate(r.resume);
      }
    } catch (e) {
      // Put the text back so nothing the student typed is lost.
      removeMessage(userMsg.id);
      setInput(content);
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const confirmAndGenerate = () => {
    if (busy) return;
    addMessage('user', 'Yes, generate my resume.');
    generate(session.resume);
  };

  const chips = session.quickReplies?.length ? session.quickReplies : DEFAULT_CHIPS[session.stage];

  return (
    <section className="panel chat-panel" aria-label="Chat">
      <div className="panel-header">
        <div className="panel-title"><MessageSquareText size={18} /> Career chat</div>
        {session.stage === 'generated' && <span className="hint"><PencilLine size={14} /> Edit by chatting</span>}
      </div>

      <div className="chat-list" ref={listRef} aria-live="polite">
        {session.messages.map((m) => <ChatMessage key={m.id} role={m.role} content={m.content} />)}
        {busy === 'thinking' && <TypingIndicator />}
        {busy === 'generating' && <TypingIndicator label="Polishing your resume with action verbs…" />}
      </div>

      <div className="chat-footer">
        {session.stage === 'confirming' && !busy && (
          <div className="confirm-bar">
            <div>
              <strong>Everything look right?</strong>
              <span>I'll polish the wording without changing any facts.</span>
            </div>
            <button className="btn btn-primary btn-sm" onClick={confirmAndGenerate}>
              <Sparkles size={15} /> Generate resume
            </button>
          </div>
        )}
        <div className="quick-replies">
          {chips.map((q) => (
            <button key={q} className="chip" onClick={() => send(q)} disabled={Boolean(busy)}>{q}</button>
          ))}
        </div>
        <ChatInput value={input} onChange={setInput} onSend={() => send()} disabled={Boolean(busy)} />
      </div>
    </section>
  );
}

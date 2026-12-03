import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createEmptyResume } from '../lib/resumeModel.js';
import { greetingFor } from '../lib/goals.js';
import { uid } from '../lib/id.js';
import { DEFAULT_TEMPLATE } from '../templates/index.js';

const STORAGE_KEY = 'resumeai.session.v2';
const MAX_HISTORY = 15;
const SessionContext = createContext(null);

// stage: 'collecting' -> 'confirming' -> 'generated'
function newSession(goal) {
  return {
    version: 2,
    id: uid(),
    goal,
    stage: 'collecting',
    templateId: DEFAULT_TEMPLATE,
    resume: createEmptyResume(goal),
    history: [], // previous resume versions for Undo
    lastChange: null, // { sections: [], at }
    quickReplies: [],
    messages: [{ id: uid(), role: 'assistant', content: greetingFor(goal), ts: Date.now() }],
    createdAt: Date.now(),
  };
}

function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const s = raw ? JSON.parse(raw) : null;
    // Ignore anything that doesn't look like a valid session (e.g. older app versions).
    if (!s || s.version !== 2 || !Array.isArray(s.messages) || !s.resume) return null;
    return { ...s, lastChange: null };
  } catch {
    return null;
  }
}

export function SessionProvider({ children }) {
  const [session, setSession] = useState(loadSession);

  useEffect(() => {
    try {
      if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage full or blocked – app still works in memory */
    }
  }, [session]);

  const startSession = useCallback((goal) => setSession(newSession(goal)), []);
  const resetSession = useCallback(() => setSession(null), []);

  const addMessage = useCallback((role, content) => {
    const msg = { id: uid(), role, content, ts: Date.now() };
    setSession((s) => (s ? { ...s, messages: [...s.messages, msg] } : s));
    return msg;
  }, []);

  const removeMessage = useCallback((id) => {
    setSession((s) => (s ? { ...s, messages: s.messages.filter((m) => m.id !== id) } : s));
  }, []);

  const updateSession = useCallback((patch) => {
    setSession((s) => (s ? { ...s, ...(typeof patch === 'function' ? patch(s) : patch) } : s));
  }, []);

  /** Replace the resume, remembering the old one for Undo and which sections changed. */
  const commitResume = useCallback((next, sections) => {
    setSession((s) => {
      if (!s || !sections?.length) return s;
      return {
        ...s,
        resume: next,
        history: [...s.history, s.resume].slice(-MAX_HISTORY),
        lastChange: { sections, at: Date.now() },
      };
    });
  }, []);

  const undo = useCallback(() => {
    setSession((s) => {
      if (!s?.history.length) return s;
      const prev = s.history[s.history.length - 1];
      return { ...s, resume: prev, history: s.history.slice(0, -1), lastChange: null };
    });
  }, []);

  const value = useMemo(
    () => ({ session, startSession, resetSession, addMessage, removeMessage, updateSession, commitResume, undo }),
    [session, startSession, resetSession, addMessage, removeMessage, updateSession, commitResume, undo]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}

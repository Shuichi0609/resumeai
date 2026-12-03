import { useCallback, useEffect, useRef } from 'react';
import { Mic, Square, SendHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition.js';

export default function ChatInput({ value, onChange, onSend, disabled }) {
  const ref = useRef(null);
  const onError = useCallback((msg) => toast.error(msg, { id: 'voice', duration: 6000 }), []);
  const { supported, listening, start, stop } = useSpeechRecognition({ onText: onChange, onError });

  // Auto-grow the textarea up to a max height.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const send = () => {
    if (listening) stop();
    if (!disabled && value.trim()) onSend();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const toggleMic = () => {
    if (listening) {
      stop();
      ref.current?.focus();
    } else start(value);
  };

  return (
    <div className="chat-input-wrap">
      {listening && (
        <div className="listening" role="status">
          <span className="rec-dot" /> Listening… speak now, then tap <strong>stop</strong> and edit before sending.
        </div>
      )}
      <div className={`chat-input ${listening ? 'is-listening' : ''}`}>
        <button
          type="button"
          className={`icon-btn mic-btn ${listening ? 'recording' : ''} ${supported ? '' : 'unsupported'}`}
          title={supported ? (listening ? 'Stop recording' : 'Speak your answer') : 'Voice input needs Chrome or Edge'}
          aria-label={listening ? 'Stop voice input' : 'Start voice input'}
          aria-pressed={listening}
          onClick={toggleMic}
        >
          {listening ? <Square size={16} fill="currentColor" /> : <Mic size={18} />}
        </button>
        <textarea
          ref={ref}
          rows={1}
          value={value}
          placeholder={listening ? 'Listening…' : 'Type your answer…'}
          title="Enter to send · Shift+Enter for a new line"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Your message"
          maxLength={4000}
        />
        <button type="button" className="send-btn" onClick={send} disabled={disabled || !value.trim()} aria-label="Send message">
          <SendHorizontal size={18} />
        </button>
      </div>
    </div>
  );
}

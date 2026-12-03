import { useCallback, useEffect, useRef, useState } from 'react';

const SpeechRecognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);

const ERROR_MESSAGES = {
  'not-allowed': 'Microphone permission was denied. Click the lock/mic icon in the address bar, allow the microphone, then try again.',
  'service-not-allowed': 'Voice input is blocked in this browser. Please use Chrome or Edge, or type your answer.',
  'audio-capture': 'No microphone was found. Check that one is connected and not used by another app.',
  network: 'Voice input needs an internet connection to the browser\'s speech service (Brave and some privacy browsers block it). Try Chrome or Edge.',
  'no-speech': 'I didn\'t hear anything. Tap the mic and try speaking again.',
  'language-not-supported': 'Your browser does not support speech recognition for this language.',
};

function pickLang() {
  const lang = navigator.language || 'en-US';
  return lang.toLowerCase().startsWith('en') ? lang : 'en-US';
}

/**
 * Browser Web Speech API wrapper. Calls onText(fullText) with the base text plus the live
 * transcript, so the user sees words appear in the input box and can edit before sending.
 */
export function useSpeechRecognition({ onText, onError }) {
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);
  const supported = Boolean(SpeechRecognition);

  useEffect(() => () => recRef.current?.abort(), []);

  const stop = useCallback(() => recRef.current?.stop(), []);

  const start = useCallback((baseText = '') => {
    if (!supported) {
      onError?.('Voice input isn\'t supported in this browser. Please use Google Chrome or Microsoft Edge on desktop or Android.');
      return;
    }
    if (!window.isSecureContext) {
      onError?.('Voice input needs a secure (https://) page.');
      return;
    }
    recRef.current?.abort();
    const rec = new SpeechRecognition();
    rec.lang = pickLang();
    rec.interimResults = true;
    rec.continuous = !isAndroid; // Android Chrome duplicates words in continuous mode
    rec.maxAlternatives = 1;

    const prefix = baseText.trim() ? `${baseText.trim()} ` : '';
    rec.onresult = (event) => {
      // Rebuild from all results each time (avoids duplicated words).
      let text = '';
      for (let i = 0; i < event.results.length; i++) text += event.results[i][0].transcript;
      onText(prefix + text.replace(/\s+/g, ' ').trimStart());
    };
    rec.onerror = (event) => {
      if (event.error === 'aborted') return;
      onError?.(ERROR_MESSAGES[event.error] || `Voice input error: ${event.error}`);
    };
    rec.onend = () => {
      setListening(false);
      if (recRef.current === rec) recRef.current = null;
    };

    try {
      rec.start();
      recRef.current = rec;
      setListening(true);
    } catch {
      onError?.('Could not start the microphone. Please try again.');
    }
  }, [supported, onText, onError]);

  return { supported, listening, start, stop };
}

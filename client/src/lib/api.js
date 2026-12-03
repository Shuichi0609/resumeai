// Thin wrapper around the backend. The Gemini key never reaches the browser.
async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('Cannot reach the ResumeAI server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 502 || res.status === 504) throw new Error('The server is waking up or restarting. Please try again in a few seconds.');
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

const post = (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) });

export const api = {
  health: () => request('/health'),
  /** { goal, stage, resume, messages:[{role,content}] } -> { reply, resume, stage, action, quickReplies } */
  chat: (payload) => post('/chat', payload),
  /** { goal, resume } -> { resume, message } */
  generate: (payload) => post('/generate', payload),
};

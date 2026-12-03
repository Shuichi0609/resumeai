import { createApp } from './app.js';
import { PORT, GEMINI_MODEL, hasApiKey } from './config.js';

createApp().listen(PORT, () => {
  console.log(`ResumeAI server running on http://localhost:${PORT}`);
  console.log(`Model: ${GEMINI_MODEL} | API key loaded: ${hasApiKey() ? 'yes' : 'NO – add GEMINI_API_KEY'}`);
});

import { Router } from 'express';
import { generateJson, UserFacingError, currentModel } from './gemini.js';
import { chatResponseSchema, generateResponseSchema, STAGES } from './schema.js';
import { chatSystemPrompt, generateSystemPrompt } from './prompts.js';
import { normalizeResume, mergePolished, stripInventedNumbers } from './resume.js';
import { LIMITS, hasApiKey } from './config.js';

const GOALS = ['internship', 'job', 'freelance'];

/** Build Gemini `contents` from chat history: roles user/model, starts with user, no repeats. */
export function toContents(messages) {
  const trimmed = (Array.isArray(messages) ? messages : [])
    .filter((m) => m && typeof m.content === 'string' && m.content.trim())
    .slice(-LIMITS.maxHistoryMessages)
    .map((m) => ({ role: m.role === 'user' ? 'user' : 'model', text: m.content.slice(0, LIMITS.maxMessageChars) }));

  const contents = [];
  for (const m of trimmed) {
    const last = contents[contents.length - 1];
    if (last && last.role === m.role) last.parts[0].text += `\n\n${m.text}`;
    else contents.push({ role: m.role, parts: [{ text: m.text }] });
  }
  if (contents[0]?.role !== 'user') contents.unshift({ role: 'user', parts: [{ text: '(Student opened the chat.)' }] });
  return contents;
}

function readBody(body) {
  const goal = GOALS.includes(body?.goal) ? body.goal : 'internship';
  const stage = STAGES.includes(body?.stage) ? body.stage : 'collecting';
  const resume = normalizeResume(body?.resume || {}, goal);
  return { goal, stage, resume };
}

export function createRouter({ generate } = {}) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ ok: true, model: currentModel(), hasKey: hasApiKey() });
  });

  router.post('/chat', async (req, res, next) => {
    try {
      const { goal, stage, resume } = readBody(req.body);
      const messages = req.body?.messages;
      const lastUser = [...(messages || [])].reverse().find((m) => m?.role === 'user');
      if (!lastUser?.content?.trim()) throw new UserFacingError('Please type a message first.', 400);
      if (lastUser.content.length > LIMITS.maxMessageChars)
        throw new UserFacingError(`That message is too long (max ${LIMITS.maxMessageChars} characters). Try splitting it up.`, 400);

      const data = await generateJson(
        { system: chatSystemPrompt({ goal, stage, resume }), contents: toContents(messages), schema: chatResponseSchema },
        generate
      );

      // Server-side stage rules: the model can't skip straight to "generated" or regress from it.
      let nextStage = STAGES.includes(data.stage) ? data.stage : stage;
      if (stage === 'generated') nextStage = 'generated';
      if (nextStage === 'generated' && stage !== 'generated') nextStage = 'confirming';
      const action = data.action === 'generate' && stage === 'confirming' ? 'generate' : 'none';

      const nextResume = normalizeResume(data.resume, goal);
      const userText = messages.filter((m) => m?.role === 'user').map((m) => String(m.content)).join('\n');
      const cleared = stripInventedNumbers(nextResume, resume, userText);
      if (cleared.length) console.warn('[guard] removed inferred values:', cleared.join(', '));

      res.json({
        reply: String(data.reply || '').trim() || 'Got it! What would you like to add next?',
        resume: nextResume,
        stage: nextStage,
        action,
        quickReplies: (Array.isArray(data.quickReplies) ? data.quickReplies : []).map(String).filter(Boolean).slice(0, 3),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/generate', async (req, res, next) => {
    try {
      const { goal, resume } = readBody(req.body);
      if (!resume.personal.fullName && !resume.education.length && !resume.experience.length)
        throw new UserFacingError('There is not enough information yet. Keep chatting first!', 400);

      const data = await generateJson(
        {
          system: generateSystemPrompt({ goal }),
          contents: [{ role: 'user', parts: [{ text: JSON.stringify(resume) }] }],
          schema: generateResponseSchema,
          temperature: 0.5,
        },
        generate
      );

      res.json({
        resume: mergePolished(resume, data.resume || {}),
        message: String(data.message || '').trim(),
      });
    } catch (err) {
      next(err);
    }
  });

  router.use((_req, res) => res.status(404).json({ error: 'Not found' }));
  return router;
}

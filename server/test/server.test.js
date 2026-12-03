// Offline tests – a fake Gemini `generate` is injected, so no API key or network is needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { generateJson } from '../src/gemini.js';
import { mergePolished, normalizeResume, stripInventedNumbers, noNewNumbers } from '../src/resume.js';
import { toContents } from '../src/routes.js';

const base = normalizeResume({
  personal: { fullName: 'Asha Rao', email: 'asha@example.com', phone: '98765 43210' },
  education: [{ institution: 'ABC College', degree: 'BSc', endYear: '2026' }],
  skills: [{ category: '', items: ['python', 'Node.js', 'teamwork'] }],
  projects: [{ name: 'Todo App', techStack: ['React'], bullets: ['made a todo app with react for 3 friends'] }],
  achievements: ['2nd place in college quiz 2024'],
}, 'internship');

test('noNewNumbers detects invented metrics', () => {
  assert.equal(noNewNumbers('Served 3 friends', 'for 3 friends'), true);
  assert.equal(noNewNumbers('Improved speed by 40%', 'made it faster'), false);
});

test('mergePolished keeps facts, takes wording, rejects invented numbers and skills', () => {
  const polished = structuredClone(base);
  polished.personal.email = 'fake@evil.com';
  polished.education[0].institution = 'Harvard';
  polished.summary = 'Motivated student with 5 years of experience.'; // invented number
  polished.projects[0].bullets = ['Built a React to-do app used by 3 friends'];
  polished.achievements = ['Secured 2nd place in the 2024 college quiz'];
  polished.skills = [
    { category: 'Languages', items: ['Python', 'Kubernetes'] }, // Kubernetes is invented
    { category: 'Runtime', items: ['NodeJS'] },
  ];
  const out = mergePolished(base, polished);
  assert.equal(out.personal.email, 'asha@example.com');
  assert.equal(out.education[0].institution, 'ABC College');
  assert.equal(out.summary, ''); // rejected (number 5 not in source)
  assert.deepEqual(out.projects[0].bullets, ['Built a React to-do app used by 3 friends']);
  assert.equal(out.achievements[0], 'Secured 2nd place in the 2024 college quiz');
  const allSkills = out.skills.flatMap((g) => g.items);
  assert.ok(!allSkills.includes('Kubernetes'));
  assert.ok(allSkills.includes('teamwork')); // lost skill is restored
  assert.equal(allSkills.length, 3);
});

test('stripInventedNumbers blanks calculated dates', () => {
  const next = structuredClone(base);
  next.education[0].startYear = '2022';
  const cleared = stripInventedNumbers(next, base, "I'm in 3rd year, graduating 2026");
  assert.equal(next.education[0].startYear, '');
  assert.equal(next.education[0].endYear, '2026');
  assert.equal(cleared.length, 1);
});

test('toContents starts with user and merges consecutive roles', () => {
  const c = toContents([
    { role: 'assistant', content: 'hi' },
    { role: 'user', content: 'a' },
    { role: 'user', content: 'b' },
  ]);
  assert.equal(c[0].role, 'user');
  assert.equal(c[1].role, 'model');
  assert.equal(c[2].parts[0].text, 'a\n\nb');
});

test('generateJson falls back when a model is busy or retired', async () => {
  const seen = [];
  const fake = async ({ model }) => {
    seen.push(model);
    if (seen.length <= 2) throw Object.assign(new Error('high demand'), { status: 503 }); // busy, retried once
    if (seen.length === 3) throw Object.assign(new Error('not found'), { status: 404 }); // retired
    return { text: '{"ok":true}' };
  };
  const out = await generateJson({ system: 's', contents: [], schema: {} }, fake);
  assert.deepEqual(out, { ok: true });
  assert.equal(seen.length, 4);
  assert.equal(seen[0], seen[1]); // same model retried before falling back
  assert.equal(new Set(seen).size, 3);
});

test('generateJson maps 429 to a friendly error', async () => {
  const fake = async () => { throw Object.assign(new Error('quota'), { status: 429 }); };
  await assert.rejects(generateJson({ system: 's', contents: [], schema: {} }, fake), /too many requests/i);
});

async function withServer(generate, fn) {
  const server = createApp({ generate }).listen(0);
  const url = `http://localhost:${server.address().port}/api`;
  try { await fn(url); } finally { server.close(); }
}
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('POST /api/chat returns reply + normalized resume and enforces stage rules', async () => {
  const fake = async () => ({ text: JSON.stringify({
    reply: 'Nice!', resume: { personal: { fullName: 'Asha' } }, stage: 'generated', action: 'generate', quickReplies: ['Skip'],
  }) });
  await withServer(fake, async (url) => {
    const r = await post(`${url}/chat`, { goal: 'job', stage: 'collecting', resume: {}, messages: [{ role: 'user', content: 'I am Asha' }] });
    const d = await r.json();
    assert.equal(r.status, 200);
    assert.equal(d.resume.personal.fullName, 'Asha');
    assert.equal(d.stage, 'confirming'); // can't jump to generated
    assert.equal(d.action, 'none'); // generate only allowed from confirming
    assert.equal(d.resume.goal, 'job');
  });
});

test('POST /api/chat validates input', async () => {
  await withServer(async () => ({ text: '{}' }), async (url) => {
    const r = await post(`${url}/chat`, { messages: [] });
    assert.equal(r.status, 400);
    const r2 = await post(`${url}/chat`, { messages: [{ role: 'user', content: 'x'.repeat(5000) }] });
    assert.equal(r2.status, 400);
  });
});

test('POST /api/generate applies the fact guard', async () => {
  const fake = async () => ({ text: JSON.stringify({
    resume: { ...base, personal: { ...base.personal, fullName: 'Someone Else' }, summary: 'Driven student.' }, message: 'Polished!',
  }) });
  await withServer(fake, async (url) => {
    const d = await (await post(`${url}/generate`, { goal: 'internship', resume: base })).json();
    assert.equal(d.resume.personal.fullName, 'Asha Rao');
    assert.equal(d.resume.summary, 'Driven student.');
    assert.equal(d.message, 'Polished!');
  });
});

test('generateJson moves on when a model hangs (timeout)', async () => {
  const seen = [];
  const fake = ({ model, config }) => {
    seen.push(model);
    if (seen.length === 1) return new Promise((_, reject) => config.abortSignal.addEventListener('abort', () => reject(new Error('This operation was aborted'))));
    return Promise.resolve({ text: '{"ok":1}' });
  };
  const out = await generateJson({ system: 's', contents: [], schema: {}, timeoutMs: 50 }, fake);
  assert.deepEqual(out, { ok: 1 });
});

test('generateJson respects the total time budget (serverless limit)', async () => {
  const hang = ({ config }) => new Promise((_, reject) =>
    config.abortSignal.addEventListener('abort', () => reject(new Error('This operation was aborted'))));
  const t = Date.now();
  await assert.rejects(
    generateJson({ system: 's', contents: [], schema: {}, timeoutMs: 1000, totalBudgetMs: 2600 }, hang),
    /temporarily busy/i
  );
  const elapsed = Date.now() - t;
  assert.ok(elapsed < 3000, `took ${elapsed}ms – must finish inside the budget`);
});

test('Vercel mode: no static files, API works, pre-parsed body is accepted', async () => {
  const fake = async () => ({ text: JSON.stringify({ reply: 'Hi!', resume: {}, stage: 'collecting', action: 'none', quickReplies: [] }) });
  const app = createApp({ serveClient: false, generate: fake });
  process.env.VERCEL = '1';
  // Simulate a platform that already consumed + parsed the body before Express.
  const server = (await import('node:http')).createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      if (raw) req.body = JSON.parse(raw);
      app(req, res);
    });
  }).listen(0);
  try {
    const base = `http://localhost:${server.address().port}`;
    const r = await fetch(`${base}/api/chat?path=chat`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hello' }] }),
    });
    assert.equal(r.status, 200);
    assert.equal((await r.json()).reply, 'Hi!');
    const page = await fetch(`${base}/builder`);
    assert.equal(page.status, 404); // static files are Vercel's job, not the function's
  } finally {
    delete process.env.VERCEL;
    server.close();
  }
});

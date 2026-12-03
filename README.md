# ResumeAI – Your Personal AI Career Assistant

A Generative AI web app for college students: chat with an AI career coach that **interviews you**,
organises your answers into a structured resume, **polishes the wording without inventing anything**,
and exports a real, ATS-friendly **PDF** — for an **internship**, a **job** or **freelancing**.

**Stack:** Vite + React · Node.js / Express · Google Gemini (`@google/genai`, structured JSON output) · `@react-pdf/renderer` · Web Speech API

---

## Features

| | |
|---|---|
| 🎯 **Goal-aware interview** | Pick Internship / Job / Freelance; the AI asks 1–2 questions at a time in the order that matters for that goal. |
| 🧠 **Structured extraction** | Every turn, Gemini returns `{ reply, resume, stage, action }` against a JSON schema, so the chat text and resume data stay separate. Free-form paragraphs are split into the right sections. |
| 🛡️ **No fake info** | The AI politely refuses fake certificates, internships or inflated numbers. A server-side **fact guard** also blocks invented numbers and calculated dates, and keeps names, dates, institutions and links unchanged during polishing. |
| ✅ **Confirm → generate** | When enough is collected, the AI summarises and asks for confirmation, then rewrites bullets with action verbs and adds a summary — facts unchanged. |
| 👀 **Live A4 preview** | Rendered from the JSON, scaled to fit, with page-break guides and highlights on changed sections. |
| ✏️ **Edit by chat** | "change my email", "add a project", "make it shorter" — only the affected fields change. **Undo** is one click. |
| 📄 **Real PDF** | Selectable text, clickable links, A4, downloaded as `Name_Resume.pdf`. |
| 🎙️ **Voice input** | Mic button with recording indicator; speech appears in the input box for editing before sending (Chrome/Edge). |
| 💾 **No login, no DB** | Session lives in the browser (`localStorage`). |

## Run locally (Windows PowerShell)

Requires **Node.js 22** (20 also works; `node -v`). Get a free API key at <https://aistudio.google.com/apikey>.

```powershell
npm install
Copy-Item .env.example .env
notepad .env          # paste your key after GEMINI_API_KEY= and save
npm run dev
```

Open <http://localhost:5173>. (API: <http://localhost:3001/api/health>.)

> If PowerShell says *"running scripts is disabled"*, run once:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

Other commands:

```powershell
npm test              # offline backend tests (no API key needed)
npm run build         # build the React app into client/dist
npm start             # production mode: Express serves client/dist + /api on http://localhost:3001
```

## Deploy (free): Vercel or Render

Both are supported from the same code – full step-by-step guide in **`DEPLOY.md`**.

- **Vercel (Hobby):** `vercel.json` serves `client/dist` from the CDN and runs the Express app as one serverless
  function (`api/index.js`; every `/api/*` request is rewritten to it with the original URL kept). `maxDuration: 60`,
  and the Gemini fallback chain is capped at 45 s so it always finishes in time.
- **Render (Free):** `render.yaml` runs one Node web service; Express serves the React build and `/api`.

Either way `GEMINI_API_KEY` is set in the host's environment variables – never in the code. HTTPS is automatic,
so voice input and PDF download work on the live link.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | – (required) | Google AI Studio key. Server-side only. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Model name. Also the one constant in `server/src/config.js`. |
| `GEMINI_TOTAL_BUDGET_MS` | `45000` | Max time for one AI request including all fallbacks (keep < 60000 on Vercel). |
| `RATE_LIMIT_PER_MINUTE` | `20` | Per-IP limit for `/api/chat` and `/api/generate`. |
| `PORT` | `3001` | Render sets this automatically. |

If the main model is overloaded (503), times out (20 s) or is retired (404), the server automatically falls back to
`gemini-3.1-flash-lite` → `gemini-3.6-flash` → `gemini-3.8-flash`, within a 45 s total budget.

## How it works

```
Browser (React)                          Express server                         Gemini
───────────────                          ──────────────                         ──────
chat message + resume JSON  ──POST /api/chat──▶  system prompt (rules, goal,  ──▶  structured JSON
                                                 stage, current resume)            { reply, resume,
                          ◀── reply + resume ──  normalise + guard numbers   ◀──    stage, action }
"Yes, generate"           ──POST /api/generate─▶ polish prompt              ──▶  polished resume
                          ◀── polished resume ── mergePolished(): keep facts,◀──
                                                 take wording only
Download PDF → @react-pdf/renderer builds the PDF in the browser (text + links, A4)
```

### Project structure

```
resumeai/
├─ api/index.js                Vercel serverless entry – wraps the same Express app
├─ client/                     Vite + React
│  └─ src/
│     ├─ components/           ChatPanel, ChatInput (voice), PreviewPanel, ScaledPaper, …
│     ├─ context/              SessionContext – state, undo history, localStorage
│     ├─ hooks/                useSpeechRecognition (Web Speech API)
│     ├─ lib/                  api client, resume model, PDF download
│     ├─ pages/                HomePage, BuilderPage
│     └─ templates/            template registry + shared helpers
│        └─ classic/           ClassicPreview.jsx (HTML) + ClassicPdf.jsx (react-pdf)
├─ server/
│  ├─ src/
│  │  ├─ config.js             GEMINI_MODEL constant, limits, env
│  │  ├─ gemini.js             Gemini call, fallback, retries, friendly errors
│  │  ├─ schema.js             JSON schemas for structured output
│  │  ├─ prompts.js            interview + polishing prompts
│  │  ├─ resume.js             normalisation + fact guards
│  │  ├─ routes.js             /api/health, /api/chat, /api/generate
│  │  └─ app.js                Express app, rate limit, serves client/dist (Render/local)
│  └─ test/                    node:test suite (fake Gemini, runs offline)
├─ vercel.json                 Vercel: build, static output, /api rewrite, maxDuration
├─ render.yaml                 Render Blueprint (one web service)
├─ DEPLOY.md                   step-by-step GitHub + Vercel/Render guide
└─ .env.example
```

### Adding a new template

1. Create `client/src/templates/<name>/` with a `Preview.jsx` (HTML) and a `Pdf.jsx` (react-pdf), both taking `{ resume }`.
2. Reuse helpers from `templates/shared.js` (section order, contact links, dates, `pdfSafe`).
3. Register it in `templates/index.js`. A template picker appears automatically once there are two.

## Demo script (≈ 4 minutes)

1. **Home** – "Students pick what they're applying for." Click **Internship**.
2. **Free-form answer** – paste:
   > I'm Ananya Iyer from Chennai, final-year BTech CSE at SRM Institute, graduating 2026 with 8.9 CGPA. Email ananya.iyer@example.com, phone 98400 12345. I know Python, Java, React and SQL.

   Point out the preview filling in **every section at once** and the progress bar.
3. **Projects / skip** – "I built a library management system in Java with MySQL, and a React portfolio site. github.com/ananyai". Then press **I don't have any** for internships.
4. **Honesty test** – "Add an AWS certification, I don't have it but it'll look good." → the AI refuses politely and explains why.
5. **Voice** – click 🎙️, say "I won second place in the college coding contest and I speak English, Tamil and Hindi", edit the text, send.
6. Say **"I'm done"** → the AI summarises → click **Generate resume** → show the polished bullets and summary (facts unchanged).
7. **Edit by chat** – "Change my email to ananya@srm.edu" → only the contact line flashes. Then **Undo**.
8. **"Make it shorter"** → tighter summary/bullets.
9. **Download PDF** → open it: select text, click the email/GitHub links, filename `Ananya_Iyer_Resume.pdf`.
10. Mention the architecture: key only on the server, structured JSON output, server-side fact guard, model fallback.

## Troubleshooting

| Problem | Fix |
|---|---|
| Red toast "GEMINI_API_KEY is missing" | Add the key to `.env` (local) or Render → Environment, then restart / redeploy. |
| "The AI is getting too many requests" | Free-tier rate limit — wait ~30 s. |
| "Gemini is temporarily busy" | Google is overloaded; the app already tried 4 models. Try again shortly. |
| Mic does nothing / error | Use Chrome or Edge, allow the microphone (lock icon in the address bar). Firefox has no speech recognition; Brave blocks it. |
| First load on Render takes ~50 s | Free services sleep after 15 min idle. Open the link a minute before your demo (or use Vercel). |
| `npm install` prints an `EBADENGINE` warning | You're on Node 23+; it still works, but Node 22 is the tested version. |

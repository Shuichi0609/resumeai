# Deploying ResumeAI – Vercel or Render (both free)

Pick **one** host – both give you a single HTTPS link that works in any browser (HTTPS is what lets the
microphone / voice input work). The code supports both; nothing needs to change between them.

| | **Vercel (Hobby)** | **Render (Free)** |
|---|---|---|
| How it runs | React build on Vercel's CDN + `/api` as a serverless function (`api/index.js`) | One Node web service: Express serves the React build **and** `/api` |
| Config file | `vercel.json` | `render.yaml` |
| Cold start | ~1–3 s after idle | ~30–60 s after 15 min idle |
| Time limit per AI request | 60 s (`maxDuration`); the app caps the Gemini fallback chain at 45 s | none |
| Recommended for a demo | ✅ faster first load | ✅ also fine – open the link a minute early |

**The Gemini key** (`GEMINI_API_KEY`) is pasted into the host's **Environment Variables** screen.
It is never in the code, the zip or GitHub. Keep it out of screenshots and shared chats.

---

## Step 1 – Put the code on GitHub (needed for both hosts)

Create a GitHub account at <https://github.com> if you don't have one. Then choose **one** option.

### Option A – no installs, using the GitHub website

1. On GitHub click **+** (top right) → **New repository**.
2. Name: `resumeai`. Public or Private. **Do not** tick "Add a README". Click **Create repository**.
3. On the empty repo page, click the link **"uploading an existing file"**.
4. Unzip `resumeai.zip`. Open the `resumeai` folder in File Explorer, press **Ctrl+A** to select everything
   *inside* it (`api`, `client`, `server`, `package.json`, `package-lock.json`, `vercel.json`, `render.yaml`,
   `.gitignore`, `.env.example`, …) and drag it onto the GitHub page (Chrome or Edge keep the sub-folders).
   ⚠️ There must be **no** `node_modules` folder and **no** `.env` file in the upload.
5. Wait until all files are listed → **Commit changes**.
6. Check: the repo's main page shows `package.json`, `vercel.json` and `render.yaml` at the **top level**
   (not inside another `resumeai` folder).

### Option B – Git in PowerShell

```powershell
winget install --id Git.Git -e          # only if `git --version` fails; reopen PowerShell after
cd C:\path\to\resumeai                  # the unzipped folder
git init
git add .
git status                              # make sure .env and node_modules are NOT listed
git commit -m "ResumeAI v1"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/resumeai.git
git push -u origin main
```

---

## Step 2a – Deploy on Vercel (Hobby / free)

1. Go to <https://vercel.com/signup> → **Continue with GitHub** → choose the **Hobby** plan.
2. On the dashboard click **Add New… → Project**.
3. Under **Import Git Repository**, find `resumeai` → **Import**
   (if it's not listed: **Adjust GitHub App Permissions** → allow the repo).
4. On the **Configure Project** screen:
   - **Framework Preset:** leave as detected or choose **Other** – `vercel.json` sets everything anyway.
   - **Root Directory:** leave as `./`.
   - **Build and Output Settings:** leave the defaults (they're overridden by `vercel.json`:
     install `npm ci --include=dev`, build `npm run build`, output `client/dist`).
   - **Environment Variables:** add
     - Key `GEMINI_API_KEY` → Value: the Gemini key → **Add**.
5. Click **Deploy**. The build takes ~1–2 minutes and ends with *"Congratulations! You just deployed a new project"*.
6. Click **Continue to Dashboard**. Your link is under **Domains**, e.g. `https://resumeai-xyz.vercel.app`.

**Check it:** open `https://<your-domain>/api/health` → `{"ok":true,"model":"gemini-3.5-flash-lite","hasKey":true}`.
If `hasKey` is `false`: Project → **Settings → Environment Variables** → add `GEMINI_API_KEY` (all environments)
→ then **Deployments → ⋯ on the latest → Redeploy** (environment variables only apply to new deployments).

Good to know (Vercel):
- **Logs:** Project → **Logs** (or Deployments → a deployment → **Functions**) shows `[gemini] …` lines.
- **Time limit:** `vercel.json` sets `maxDuration: 60` for `api/index.js`; the app stops trying fallback models
  after 45 s, so requests never hit the limit.
- **Node version:** 22.x, taken from `package.json` `engines`.
- **Updates:** every push to `main` redeploys automatically. Other branches get preview links.
- **Deployment Protection:** if visitors see a Vercel login page, go to Settings → **Deployment Protection** and turn
  off **Vercel Authentication** for production (it's usually only on for preview links).

---

## Step 2b – Deploy on Render (Free) – alternative

1. Go to <https://render.com> → **Get Started** → sign up **with GitHub**.
2. **New +** → **Blueprint** → connect GitHub, allow the `resumeai` repo, select it.
3. Render reads `render.yaml` and shows one service, **resumeai** (Free). Paste the key into **GEMINI_API_KEY**.
4. **Apply**. The first build takes ~3–5 minutes. Logs end with:
   ```
   ResumeAI server running on http://localhost:10000
   Model: gemini-3.5-flash-lite | API key loaded: yes
   ==> Your service is live 🎉
   ```
5. Your link is at the top of the service page, e.g. `https://resumeai-xxxx.onrender.com`.

Manual alternative: **New + → Web Service** → repo → Runtime **Node**, Build `npm ci --include=dev && npm run build`,
Start `npm start`, Instance **Free**, env vars `GEMINI_API_KEY`, `NODE_VERSION`=`22`, `NODE_ENV`=`production`,
Health Check Path `/api/health`.

Good to know (Render): free services sleep after 15 min idle (first visit then takes ~30–60 s); pushes redeploy
automatically; change the key under **Environment** → **Save, rebuild and deploy**.

---

## Optional settings (either host)

| Variable | Default | Use |
|---|---|---|
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | e.g. `gemini-3.8-flash` for richer wording (slower, often busy on the free tier) |
| `GEMINI_TOTAL_BUDGET_MS` | `45000` | Max time for one AI request incl. fallbacks. On Vercel keep it below 60000. |
| `RATE_LIMIT_PER_MINUTE` | `20` | Per-visitor limit on AI requests (protects the key's quota). |

---

## Live-site test checklist

- [ ] `/api/health` shows `"hasKey":true`
- [ ] Home page loads; all three cards open the chat with a goal-specific greeting
- [ ] Refresh on `/builder` still loads the app (no 404)
- [ ] A long paragraph answer fills several resume sections at once
- [ ] "Add a fake certificate…" is politely refused and not added
- [ ] "I'm done" → summary + **Generate resume** button → polished resume appears
- [ ] "Change my email to …" updates only the contact line (it flashes); **Undo** reverts it
- [ ] "Make it shorter" tightens the text
- [ ] **Download PDF** → `Name_Resume.pdf`, text selectable, email/LinkedIn/GitHub links clickable
- [ ] 🎙️ in Chrome/Edge: allow the mic, speak, words appear in the box, edit, send
- [ ] 🎙️ in Firefox: shows the "use Chrome or Edge" message (expected)
- [ ] Refresh → chat and resume are still there; **New resume** starts over
- [ ] On a phone: Chat/Preview tabs work, PDF downloads

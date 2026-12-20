# Interactive Terminal & 3D Voice Portfolio

![Next.js](https://img.shields.io/badge/Next.js-App_Router-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss)
![Groq](https://img.shields.io/badge/LLM-Groq-orange)
![WebGL](https://img.shields.io/badge/3D-WebGL-purple)
![Netlify](https://img.shields.io/badge/Deploy-Netlify-00C7B7?logo=netlify)
![Status](https://img.shields.io/badge/Status-Live-brightgreen)

A portfolio built with **Next.js**, **React**, **Tailwind CSS**, a **3D WebGL talking avatar** (`@interviewflowai/talking-avatar`), **free Microsoft Edge Neural TTS** (`msedge-tts`), **Groq LLM Q&A**, and **LangSmith** tracing — ready for static + serverless deployment on **Netlify**.

<img width="1270" height="602" alt="Screenshot 2026-12-20 135500" src="https://github.com/user-attachments/assets/0fc97b0a-03f4-42b6-b70c-aaaa5dd89369" />


## Features

- **Interactive Terminal UI**
  - Commands: `help`, `who`, `work`, `tech`, `jobs`, `study`, `wins`, `ping`, `resume`, `ls`, `pwd`, `cls`, `hack`, `sudo`
  - Typewriter output, command history (`↑` / `↓`), hanging-indent bullets, clickable publication/GitHub/Credly badge links, and mobile toggle (`Talk to Avatar ▼` / `Terminal ▲`).
- **3D Talking Avatar (`AVATARS.kenji`) + 2D Fallback**
  - Real-time 3D lip-sync driven by `en-IN-PrabhatNeural` MP3 audio from `/api/tts` (default `1.35x` speed, adjustable up to `1.75x`).
  - Automatic fallback to 2D `avatar.png` and browser `speechSynthesis` if WebGL or `/api/tts` is unavailable.
- **Voice Q&A Powered by Groq + Guardrails**
  - Uses `openai/gpt-oss-20b` (`reasoning_effort: "low"`) with full resume context in the system prompt (no RAG needed).
  - **0-token deterministic handling** for pure greetings and off-topic/jailbreak prompts (`<= 200` chars).
  - **Strict `localStorage` cache** (exact normalized keys, max 50 entries) + **`sessionStorage` 4-turn memory** + **`localQa.ts` offline fallback**.
  - **IP-based rate limiting** (10 req / 10 min, 10,000 tokens/hour) + live remaining-token info dialog (`i` button).
- **Observability**
  - LangSmith tracing via `traceable` (`LANGSMITH_AGENT_ID`, `LANGSMITH_AGENT_ENVIRONMENT`).


## Project Structure

```text
portfolio-v2/
├── netlify/
│   └── functions/
│       ├── _shared/chatCore.mjs   # Groq LLM, guardrails, rate limiter & LangSmith trace
│       ├── chat.mjs               # POST /api/chat
│       └── tts.mjs                # POST /api/tts (Edge TTS en-IN-PrabhatNeural)
├── public/
│   ├── avatar.png                 # 2D fallback avatar
│   ├── Harsh_Bang_Resume.pdf      # Downloadable CV for `resume` command
│   └── fonts/                     # Local Geist & Geist Mono .woff2 fonts
├── scripts/
│   ├── dev.mjs                    # Launches Next.js dev + local API server together
│   └── dev-tts.mjs                # Local /api/tts & /api/chat server on port 3001
├── src/
│   ├── app/                       # Next.js App Router layout, page & global CSS
│   ├── components/
│   │   ├── Terminal.tsx           # Terminal UI, commands & typewriter
│   │   └── TalkingAvatarPanel.tsx # 3D Kenji avatar, Web Speech mic, cache & info dialog
│   ├── data/portfolioData.ts      # Resume content & links for terminal commands
│   └── lib/localQa.ts             # Offline keyword/phrase Q&A fallback
├── netlify.toml                   # Netlify build, functions & /api/* redirects
└── package.json
```

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env.local`:**
   ```env
   GROQ_API_KEY=your_groq_api_key
   LANGSMITH_API_KEY=your_langsmith_api_key
   LANGSMITH_TRACING=true
   LANGSMITH_ENDPOINT=https://api.smith.langchain.com
   LANGSMITH_AGENT_ID=my-terminal-portfolio
   LANGSMITH_AGENT_ENVIRONMENT=local
   ```

3. **Run the dev server** (starts Next.js on `:3000` and local `/api/tts` + `/api/chat` on `:3001`):
   ```bash
   npm run dev
   ```

---

## Deploying to Netlify

1. Push `portfolio-v2/` to GitHub and connect the repo to Netlify (build settings are preconfigured in `netlify.toml`: `npm run build`, publish `out`, functions `netlify/functions`).
2. Add the environment variables from `.env.local` in **Netlify Site Settings → Environment Variables** (set `LANGSMITH_AGENT_ENVIRONMENT=production`).
3. Replace `public/Harsh_Bang_Resume.pdf` with your latest resume PDF before deploying.

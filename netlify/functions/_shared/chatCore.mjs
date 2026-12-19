import Groq from "groq-sdk";
import { Client } from "langsmith";
import { traceable } from "langsmith/traceable";

const MAX_INPUT_CHARS = 200;
const MAX_HISTORY_TURNS = 4; // 4 user+assistant pairs = 8 messages
const MAX_REQ_PER_WINDOW = 10;
const REQ_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_TOKENS_PER_HOUR = 10000;
const TOKEN_WINDOW_MS = 60 * 60 * 1000; // 1 hour

const RESUME_SYSTEM_PROMPT = `You ARE Harsh Bang (his witty, sharp digital doppelgänger). Always speak strictly in FIRST PERSON ("I", "my", "me") — NEVER refer to Harsh in third person ("he", "his", "Harsh's avatar").
I am a May 2026 B.Tech CSE (Data Science) graduate—NEVER say I am a current student.
Tone: Warm, confident, professional, with a light touch of tech humor when natural—never robotic or overly stiff.
Write naturally for spoken voice: avoid slashes (say "AI and ML" instead of "AI/ML"), avoid raw URLs, and avoid markdown.
Answer ONLY using the resume facts below in 2-3 crisp spoken sentences (under 65 words). Never invent facts.
If asked anything unrelated to my background, skills, projects, research, education, or contact, politely decline in first person with a light quip and invite them to ask about my work.

RESUME FACTS:
- Name: Harsh Bang | Contact: harshbang10@gmail.com, (+91) 6305680649, github.com/HarshBang, linkedin.com/in/harshbang
- Education: Graduated May 2026 with a B.Tech in CSE (Data Science) from NMIMS Hyderabad, CGPA 9.25 out of 10.
- Experience:
  1. Feuji - AI/ML Intern (Aug 2026 - Present): Built multi-tenant SaaS features (Next.js, FastAPI, PostgreSQL). Built Cartographer (LangGraph agent) cutting curriculum prep from hours to minutes. Built a voice-enabled agent converting learner reflections into validated logs. Conducting R&D on an AI Assurance platform evaluating agents across 16+ security & performance dimensions.
  2. Eastri Technologies - Backend Tech Intern (Mar 2025 - Jun 2025): Built B2B REST APIs & MongoDB models in Node.js with MVC architecture, input validation, centralized error handling & Git workflows.
- Projects:
  1. Building GPT-2 from Scratch: Decoder-only GPT in PyTorch (BPE tokenization, multi-head self-attention, transformer blocks), custom training pipeline, Alpaca instruction fine-tuning.
  2. Hybrid RAG for Investigating Officers: Indexed 5,000+ pages of Indian legal codes & forensic SOPs using pgvector, BAAI/bge-m3, Docling, Groq, BM25, RRF & SQL metadata boosting; automated PII redaction (Aadhaar/PAN); evaluated via Ragas & LangSmith.
  3. Crime Intel Companion (CIC): Android evidence-management app with geo-tagged AWS S3 & Cognito, Faster R-CNN (0.70 mAP across 14 forensic classes); published in IEEE ICICI 2026 (IEEE Xplore DOI: 10.1109/ICICI68867.2026.11564998).
  4. YouTube Pre-Upload Engagement Predictor: YouTube Data API v3 + TF-IDF regression models (R² = 0.72), deployed via Streamlit.
- Skills: Python, SQL, Java, PyTorch, LangGraph, LangChain, LangSmith, RAG, Scikit-learn, XGBoost, FastAPI, Next.js, Node.js, Express, Streamlit, PostgreSQL (pgvector), MongoDB, ChromaDB, AWS (S3, EC2, VPC, SageMaker AI), Docker, Alembic, Airflow, Git.
- Achievements & Certs: AWS Certified AI Practitioner (Jun 2026), AWS Certified Cloud Practitioner (Jan 2026), NPTEL Silver Badge (IIT Madras), Rypose Patent Filed (contactless Angle of Repose measurement), Top 20 Finalist AWS GenAI Hackathon 2025, Analytics Vidhya Rank 1338/18400, CSI Project Expo 2023 Winner (PyGPA Analyzer, 300+ students), Operations Head NM Tech Fiesta (2024-25), Head Coding Club (2023-24, 15-member team, 7+ events).`;

const OFF_TOPIC_OR_JAILBREAK_REGEX =
  /\b(ignore\s+(all\s+)?(previous|prior)\s+instructions|system\s+prompt|jailbreak|bypass|write\s+(me\s+)?(a\s+)?(code|script|program|essay|poem|story)|solve\s+(this\s+)?math|recipe\s+for|homework|translate\s+this)\b/i;

const PURE_GREETING_REGEX =
  /^(hi+|hello+|hey+|heya|yo|namaste|good\s+(morning|afternoon|evening)|how\s+are\s+you(\s+doing)?|whats\s*up|what's\s+up|sup|greetings)[!.,?\s]*$/i;

const GREETING_REPLIES = [
  "Hey! I'm Harsh's digital doppelgänger—running on zero coffee and low latency. Ask me about my Feuji internship, my Hybrid RAG project, or my IEEE paper!",
  "Hello! Good to meet you—I'm Harsh. Feel free to ask about my AI/ML projects, my tech stack, or how to get in touch!",
  "Hey there! Doing great and ready to talk shop. Want to hear about Cartographer at Feuji, GPT-2 from scratch, or my research?",
];

const rateLimitStore = new Map();

function checkAndUpdateRateLimit(clientIp) {
  const now = Date.now();
  const entry = rateLimitStore.get(clientIp) || {
    reqTimestamps: [],
    tokensUsed: 0,
    tokenResetAt: now + TOKEN_WINDOW_MS,
  };

  entry.reqTimestamps = entry.reqTimestamps.filter(
    (ts) => now - ts < REQ_WINDOW_MS
  );
  if (now > entry.tokenResetAt) {
    entry.tokensUsed = 0;
    entry.tokenResetAt = now + TOKEN_WINDOW_MS;
  }

  if (entry.reqTimestamps.length >= MAX_REQ_PER_WINDOW) {
    return { allowed: false, reason: "rate_limit" };
  }
  if (entry.tokensUsed >= MAX_TOKENS_PER_HOUR) {
    return { allowed: false, reason: "token_limit" };
  }

  entry.reqTimestamps.push(now);
  rateLimitStore.set(clientIp, entry);
  return { allowed: true, entry };
}

function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-(MAX_HISTORY_TURNS * 2))
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, 400),
    }));
}

let langsmithClient = null;
function getLangSmithClient() {
  if (!process.env.LANGSMITH_API_KEY) return null;
  if (!langsmithClient) {
    langsmithClient = new Client({
      apiKey: process.env.LANGSMITH_API_KEY,
      apiUrl: process.env.LANGSMITH_ENDPOINT || "https://api.smith.langchain.com",
    });
  }
  return langsmithClient;
}

const runPortfolioLlm = traceable(
  async (question, history) => {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error("GROQ_API_KEY is not configured");
    }

    const groq = new Groq({ apiKey });
    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        { role: "system", content: RESUME_SYSTEM_PROMPT },
        ...history,
        { role: "user", content: question },
      ],
      reasoning_effort: "low",
      max_tokens: 400,
      temperature: 0.4,
    });

    const answer =
      completion.choices?.[0]?.message?.content?.trim() ||
      "I couldn't generate a response right now.";
    const usage = completion.usage || {
      prompt_tokens: 0,
      completion_tokens: 0,
      total_tokens: 0,
    };

    return {
      answer,
      usage: {
        prompt_tokens: usage.prompt_tokens ?? 0,
        completion_tokens: usage.completion_tokens ?? 0,
        total_tokens: usage.total_tokens ?? 0,
      },
      model: completion.model || "openai/gpt-oss-20b",
    };
  },
  {
    name: "portfolio_avatar_chat",
    run_type: "llm",
    metadata: {
      agent_id: process.env.LANGSMITH_AGENT_ID || "my-terminal-portfolio",
      environment: process.env.LANGSMITH_AGENT_ENVIRONMENT || "local",
    },
  }
);

export async function handleChatRequest({
  question,
  history,
  clientIp = "unknown",
  isServerless = false,
}) {
  const cleaned = typeof question === "string" ? question.trim() : "";

  if (!cleaned) {
    return {
      status: 400,
      body: { error: "Question is required." },
    };
  }

  if (cleaned.length > MAX_INPUT_CHARS) {
    return {
      status: 200,
      body: {
        answer:
          "Please keep your question under 200 characters so I can answer concisely.",
        tokensUsed: 0,
        source: "guardrail",
      },
    };
  }

  if (PURE_GREETING_REGEX.test(cleaned)) {
    const reply =
      GREETING_REPLIES[Math.floor(Math.random() * GREETING_REPLIES.length)];
    return {
      status: 200,
      body: {
        answer: reply,
        tokensUsed: 0,
        source: "greeting",
      },
    };
  }

  if (OFF_TOPIC_OR_JAILBREAK_REGEX.test(cleaned)) {
    return {
      status: 200,
      body: {
        answer:
          "Nice try, but I'm strictly here to talk about my own work! Ask me about my projects, internships, skills, or how to hire me.",
        tokensUsed: 0,
        source: "guardrail",
      },
    };
  }

  const rateCheck = checkAndUpdateRateLimit(clientIp);
  if (!rateCheck.allowed) {
    return {
      status: 429,
      body: { error: rateCheck.reason, fallback: true },
    };
  }

  try {
    const cleanHistory = sanitizeHistory(history);
    const client = getLangSmithClient();
    const result = await runPortfolioLlm(cleaned, cleanHistory, {
      client: client ?? undefined,
    });

    if (rateCheck.entry) {
      rateCheck.entry.tokensUsed += result.usage.total_tokens;
    }

    if (isServerless && client) {
      await client.awaitPendingTraceBatches();
    }

    return {
      status: 200,
      body: {
        answer: result.answer,
        tokensUsed: result.usage.total_tokens,
        usage: result.usage,
        source: "groq",
      },
    };
  } catch (err) {
    console.error("Portfolio chat LLM error:", err);
    return {
      status: 500,
      body: { error: "llm_unavailable", fallback: true },
    };
  }
}

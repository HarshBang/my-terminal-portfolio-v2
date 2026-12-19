import { PORTFOLIO_DATA } from "@/data/portfolioData";

interface QaEntry {
  id: string;
  keywords: string[];
  phrases: string[];
  answer: string;
  suggestedCommand?: string;
}

const QA_KNOWLEDGE_BASE: QaEntry[] = [
  {
    id: "greeting",
    keywords: ["hi", "hello", "hey", "greetings", "morning", "evening"],
    phrases: ["who are you", "introduce yourself", "about you", "tell me about yourself"],
    answer:
      "Hi! I'm Harsh Bang, a Computer Science and Data Science graduate from NMIMS Hyderabad with a 9.25 CGPA. I'm currently an AI/ML Intern at Feuji, building LangGraph agents, hybrid RAG pipelines, and full-stack SaaS apps with Next.js and FastAPI.",
    suggestedCommand: "who",
  },
  {
    id: "feuji",
    keywords: ["feuji", "current", "internship", "cartographer", "assurance", "voice"],
    phrases: ["current job", "current role", "what do you do now", "ai ml intern"],
    answer:
      "At Feuji, I work as an AI/ML Intern on a multi-tenant SaaS learning platform using Next.js, FastAPI, and PostgreSQL. I built Cartographer, a LangGraph agent that cuts curriculum prep from hours to minutes, a voice-enabled reflection logging agent, and I'm doing R&D on an AI Assurance platform evaluating agents across 16+ security and performance dimensions.",
    suggestedCommand: "jobs",
  },
  {
    id: "eastri",
    keywords: ["eastri", "backend", "node", "mongodb", "mvc"],
    phrases: ["previous internship", "backend intern", "eastri technologies"],
    answer:
      "At Eastri Technologies from March to June 2025, I worked as a Backend Tech Intern building REST APIs and MongoDB data models in Node.js. I improved maintainability using MVC architecture, input validation, and centralized error handling.",
    suggestedCommand: "jobs",
  },
  {
    id: "experience",
    keywords: ["experience", "work", "job", "jobs", "career", "intern"],
    phrases: ["work experience", "past roles"],
    answer:
      "I have two internships: currently I'm an AI/ML Intern at Feuji building LangGraph agents and full-stack SaaS features, and previously I was a Backend Tech Intern at Eastri Technologies building Node.js and MongoDB REST APIs.",
    suggestedCommand: "jobs",
  },
  {
    id: "rag",
    keywords: ["rag", "pgvector", "docling", "groq", "langsmith", "bm25", "pii", "officer", "legal"],
    phrases: ["investigating officers", "rag model", "hybrid rag", "first responder"],
    answer:
      "My Hybrid RAG project for Investigating Officers indexes over 5,000 pages of Indian legal codes and forensic SOPs using dense retrieval with BAAI/bge-m3, BM25, Reciprocal Rank Fusion, and SQL metadata boosting in pgvector. It also redacts PII like Aadhaar and PAN before embedding and is evaluated with Ragas and LangSmith.",
    suggestedCommand: "work",
  },
  {
    id: "gpt2",
    keywords: ["gpt", "gpt2", "gpt-2", "transformer", "alpaca", "bpe", "attention"],
    phrases: ["from scratch", "building gpt"],
    answer:
      "I implemented a decoder-only GPT-2 architecture from scratch in PyTorch—covering BPE tokenization, multi-head self-attention, positional embeddings, and transformer blocks—then integrated pretrained GPT-2 weights and fine-tuned on Alpaca-style instruction datasets.",
    suggestedCommand: "work",
  },
  {
    id: "cic",
    keywords: ["crime", "intel", "cic", "rcnn", "faster", "forensic", "android", "ieee", "xplore", "paper", "publication", "research"],
    phrases: ["crime intel", "research paper", "published paper"],
    answer:
      "Crime Intel Companion is an Android evidence-management app with geo-tagged AWS S3 storage and a Faster R-CNN model achieving 0.70 mAP across 14 forensic object classes. I published this research at IEEE ICICI 2026, indexed in IEEE Xplore.",
    suggestedCommand: "wins",
  },
  {
    id: "youtube",
    keywords: ["youtube", "engagement", "predictor", "tfidf", "tf-idf", "streamlit"],
    phrases: ["pre-upload", "youtube project"],
    answer:
      "The YouTube Pre-Upload Engagement Predictor uses the YouTube Data API v3 and TF-IDF features from titles and descriptions to predict video engagement before publishing. It achieved an R-squared score of 0.72 and is deployed as a Streamlit app.",
    suggestedCommand: "work",
  },
  {
    id: "projects",
    keywords: ["project", "projects", "built", "portfolio", "github"],
    phrases: ["what have you built", "best projects", "show projects"],
    answer:
      "My top projects are Building GPT-2 from Scratch in PyTorch, a Hybrid RAG model for Investigating Officers using pgvector and LangSmith, Crime Intel Companion (published in IEEE ICICI 2026), and a YouTube Pre-Upload Engagement Predictor. Type 'work' in the terminal to see their GitHub links!",
    suggestedCommand: "work",
  },
  {
    id: "tech",
    keywords: ["tech", "stack", "skills", "python", "java", "sql", "pytorch", "langgraph", "langchain", "fastapi", "nextjs", "next.js", "docker", "aws"],
    phrases: ["tech stack", "what languages", "what tools", "frameworks"],
    answer:
      "My core stack includes Python, SQL, and Java; PyTorch, LangGraph, LangChain, LangSmith, and Scikit-learn for AI/ML; FastAPI, Next.js, Node.js, and Streamlit for web backends; PostgreSQL with pgvector and MongoDB; plus AWS, Docker, Alembic, and Airflow.",
    suggestedCommand: "tech",
  },
  {
    id: "education",
    keywords: ["education", "college", "university", "nmims", "cgpa", "gpa", "degree", "study", "graduated", "graduation"],
    phrases: ["where did you study", "your degree", "your cgpa"],
    answer:
      "I completed my B.Tech in Computer Science and Engineering with a specialization in Data Science from NMIMS Hyderabad in May 2026, graduating with a 9.25 out of 10 CGPA.",
    suggestedCommand: "study",
  },
  {
    id: "wins",
    keywords: ["patent", "rypose", "certification", "certifications", "certified", "hackathon", "award", "awards", "achievement", "achievements", "club", "fiesta"],
    phrases: ["aws certified", "angle of repose", "coding club", "tech fiesta"],
    answer:
      "I hold both AWS Certified AI Practitioner and Cloud Practitioner certifications, filed a patent for Rypose (contactless Angle of Repose measurement), was a Top 20 finalist in the AWS GenAI Hackathon 2025, won CSI Project Expo 2023 for PyGPA Analyzer, and previously led the Coding Club.",
    suggestedCommand: "wins",
  },
  {
    id: "contact",
    keywords: ["contact", "email", "mail", "phone", "hire", "reach", "linkedin", "connect", "resume", "cv"],
    phrases: ["how to reach", "download resume", "hire you"],
    answer: `You can reach me at ${PORTFOLIO_DATA.contact.email} or connect on LinkedIn at ${PORTFOLIO_DATA.contact.linkedinLabel}. You can also type 'resume' in the terminal to download my CV or 'ping' for all links.`,
    suggestedCommand: "ping",
  },
];

export function answerPortfolioQuestion(rawQuery: string): {
  answer: string;
  suggestedCommand?: string;
} {
  const query = rawQuery.toLowerCase().trim();
  if (!query) {
    return {
      answer:
        "Ask me anything about my experience at Feuji, my GPT-2 or Hybrid RAG projects, my IEEE paper, or my tech stack!",
    };
  }

  const tokens = query
    .replace(/[^a-z0-9\s.-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  let bestEntry: QaEntry | null = null;
  let bestScore = 0;

  for (const entry of QA_KNOWLEDGE_BASE) {
    let score = 0;

    for (const phrase of entry.phrases) {
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`\\b${escaped}\\b`).test(query)) {
        score += 5;
      }
    }

    for (const kw of entry.keywords) {
      if (tokens.includes(kw)) {
        score += 3;
      } else if (kw.length >= 4 && tokens.some((t) => t.startsWith(kw))) {
        score += 1.5;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (bestEntry && bestScore >= 1.5) {
    return {
      answer: bestEntry.answer,
      suggestedCommand: bestEntry.suggestedCommand,
    };
  }

  return {
    answer:
      "I'm Harsh Bang, an AI/ML & Full-Stack Engineer. Try asking about my internship at Feuji, my Hybrid RAG or GPT-2 projects, my IEEE ICICI 2026 paper, my tech stack, or how to contact me!",
    suggestedCommand: "help",
  };
}

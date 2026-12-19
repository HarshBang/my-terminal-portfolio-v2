export interface ProjectItem {
  title: string;
  tech: string;
  bullets: string[];
  githubUrl?: string;
  githubLabel?: string;
}

export interface CertificationItem {
  label: string;
  url?: string;
}

export const PORTFOLIO_DATA = {
  name: "Harsh Bang",
  tagline: "AI/ML & Full-Stack Engineer | Building with Code and Data",
  welcomeRole:
    "Hi, I'm Harsh Bang, B.Tech CSE (Data Science) graduate & AI/ML Engineer.",
  who: "AI/ML & Full-Stack Engineer (B.Tech CSE - Data Science graduate, 9.25 CGPA) building GenAI agents, hybrid RAG systems, and scalable backends with Python, LangGraph, FastAPI, Next.js, PostgreSQL, and AWS.",
  tech: [
    {
      heading: "Programming & Databases:",
      items: "Python, SQL, Java, PostgreSQL (pgvector), MongoDB, ChromaDB",
    },
    {
      heading: "AI / ML & GenAI:",
      items: "PyTorch, LangGraph, LangChain, LangSmith, RAG, Scikit-learn, XGBoost",
    },
    {
      heading: "Backend & Web:",
      items: "FastAPI, Next.js, Node.js, Express, Streamlit",
    },
    {
      heading: "Cloud & DevOps:",
      items: "AWS (S3, EC2, VPC, SageMaker AI), Docker, Alembic, Airflow, Git",
    },
  ],
  jobs: [
    {
      heading: "Feuji - AI/ML Intern | Aug 2026 - Present",
      bullets: [
        "Built multi-tenant SaaS features using Next.js, FastAPI & PostgreSQL.",
        "Created Cartographer (LangGraph agent) to cut curriculum prep to mins.",
        "Built a voice agent turning learner reflections into validated logs.",
        "Researched AI Assurance platform evaluating agents across 16+ metrics.",
      ],
    },
    {
      heading: "Eastri Technologies - Backend Tech Intern | Mar 2025 - Jun 2025",
      bullets: [
        "Built B2B REST APIs and MongoDB data models using Node.js.",
        "Applied MVC architecture, input validation & centralized error handling.",
        "Documented API endpoints and schemas across Git-based workflows.",
      ],
    },
  ],
  study: {
    lines: [
      "B.Tech in Computer Science & Engineering (Data Science)",
      "Narsee Monjee Institute of Management Studies, Hyderabad",
      "Graduated: May 2026 (Sep 2022 - May 2026) | CGPA: 9.25/10",
    ],
    coursework:
      "Coursework: DSA, DBMS, Operating Systems, Computer Networks, Machine Learning, Deep Learning, NLP, Computer Vision, and Cloud Computing.",
  },
  wins: {
    publication: {
      title:
        "CrimeIntel Companion: Tamper-Proof Mobile Framework for AI Crime Investigation",
      venue: "Published in IEEE ICICI 2026 (DOI: 10.1109/ICICI68867.2026.11564998)",
      url: "https://ieeexplore.ieee.org/document/11564998",
      urlLabel: "ieeexplore.ieee.org/document/11564998",
    },
    certifications: [
      {
        label: "AWS Certified AI Practitioner (Jun 2026)",
        url: "https://www.credly.com/badges/90abae2c-d63a-4c84-af4d-4ab689db9ae7/public_url",
      },
      {
        label: "AWS Certified Cloud Practitioner (Jan 2026)",
        url: "https://www.credly.com/badges/122304e9-f356-40d5-9245-7a6482642205/public_url",
      },
      {
        label: "NPTEL Silver Badge - Joy of Computing with Python (Oct 2023)",
      },
    ] as CertificationItem[],
    achievements: [
      "Rypose (Patent Filed): Contactless Angle of Repose measurement system.",
      "Top 20 Finalist - AWS GenAI Hackathon 2025 using PartyRock (Bedrock).",
      "Ranked 1338/18,400 in Analytics Vidhya Employee Promotion Challenge.",
      "Winner of CSI Project Expo 2023 for PyGPA Analyzer (300+ students).",
    ],
    leadership: [
      "Operations Head, NM Tech Fiesta (2024 - 2025): Planning & execution.",
      "Head, Coding Club (2023 - 2024): Led 15-member team & 7+ tech events.",
    ],
  },
  projects: [
    {
      title: "Building GPT-2 from Scratch:",
      tech: "PyTorch, Transformers, NLP",
      bullets: [
        "Built decoder-only GPT in PyTorch (BPE, self-attention & blocks).",
        "Created training & generation pipeline; fine-tuned on Alpaca data.",
      ],
      githubUrl: "https://github.com/HarshBang/Building-GPT-2-from-Scratch",
      githubLabel: "github.com/HarshBang/Building-GPT-2-from-Scratch",
    },
    {
      title: "RAG Model for Investigating Officers:",
      tech: "Python, pgvector, bge-m3, Docling, Groq, LangSmith",
      bullets: [
        "Indexed 5,000+ legal/forensic pages with dense + BM25 + RRF search.",
        "Added PII redaction (Aadhaar/PAN) & Ragas + LangSmith evaluation.",
      ],
      githubUrl:
        "https://github.com/HarshBang/First-Responder-Crime-Scene-Assistant/",
      githubLabel:
        "github.com/HarshBang/First-Responder-Crime-Scene-Assistant",
    },
    {
      title: "Crime Intel Companion (CIC):",
      tech: "Python, Faster R-CNN, AWS S3, Cognito",
      bullets: [
        "Android app with geo-tagged AWS S3 storage & Faster R-CNN (0.70 mAP).",
        "Published research paper in IEEE ICICI 2026 (IEEE Xplore).",
      ],
      githubUrl: "https://github.com/HarshBang/CrimeIntel-Companion/",
      githubLabel: "github.com/HarshBang/CrimeIntel-Companion",
    },
    {
      title: "YouTube Pre-Upload Engagement Predictor:",
      tech: "Python, Scikit-learn, NLP, Streamlit",
      bullets: [
        "Fetched YouTube Data API v3 metadata & built TF-IDF text features.",
        "Trained regression models (R² = 0.72) and deployed via Streamlit.",
      ],
      githubUrl:
        "https://github.com/HarshBang/YouTube-Engagement-Predictor/tree/v2/preupload-engagement-model",
      githubLabel:
        "github.com/HarshBang/YouTube-Engagement-Predictor",
    },
  ] as ProjectItem[],
  contact: {
    email: "harshbang10@gmail.com",
    linkedin: "https://linkedin.com/in/harshbang",
    linkedinLabel: "linkedin.com/in/harshbang",
    github: "https://github.com/HarshBang",
    githubLabel: "github.com/HarshBang",
  },
  resumePath: "/Harsh_Bang_Resume.pdf",
  resumeFilename: "Harsh_Bang_Resume.pdf",
};

export type FocusDomain = "ai-ml" | "fullstack" | "data-bi";

export interface ProjectItem {
  id: string;
  code: string;
  title: string;
  tagline: string;
  category: "Full-Stack" | "AI & Security" | "Systems";
  year: string;
  description: string;
  problem: string;
  architecture: string;
  highlights: string[];
  tech: string[];
  github: string;
  accentColor: string;
  thumbnail: string;
  diagramType: "atheon" | "trustmed" | "rans" | "tracefund";
  metrics: { label: string; value: string }[];
}

export interface InternshipItem {
  id: string;
  role: string;
  company: string;
  location: string;
  duration: string;
  focus: string;
  highlights: string[];
  tools: string[];
}

export interface EducationItem {
  id: string;
  period: string;
  degree: string;
  institution: string;
  score: string;
  details: string;
}

export interface CertificationGroup {
  issuer: string;
  badge: string;
  items: { title: string; domain: string }[];
}

export const PROFILE = {
  name: "Abel K Varughese",
  monogram: "AV",
  shortName: "Abel",
  role: "AI/ML Engineer & Full-Stack Developer",
  educationBadge: "Integrated MCA · Saintgits (2022–2027)",
  location: "Kottayam, Kerala, India",
  timezone: "Asia/Kolkata",
  email: "abelkvarughese100@gmail.com",
  phone: "+91 97459 08217",
  github: "https://github.com/abel-kv",
  linkedin: "https://www.linkedin.com/in/abel-k-varughese",
  avatar: "/portfolio/assets/avatar.jpeg",
  resumePdf: "/portfolio/assets/resume.pdf",
  summary:
    "Final-year Integrated MCA student with hands-on experience building full-stack applications, AI-native cloud platforms, and data-driven systems using React, TypeScript, Python, FastAPI, SQL, and .NET / ASP.NET.",
  interests: ["AI & ML", "System Design", "Cloud Platforms", "Data Analytics", "Coding", "Music"],
};

export const PROJECTS: ProjectItem[] = [
  {
    id: "atheon",
    code: "PRJ-01",
    title: "Atheon — AI-Native Cloud Development Platform",
    tagline: "Full-stack cloud IDE, Git hosting, and multi-provider AI project runner",
    category: "Systems",
    year: "2026",
    description:
      "Built a full-stack cloud development platform with Git repository hosting, isolated browser workspaces, and a Monaco-powered cloud IDE (FastAPI, React, TypeScript, SQLite) featuring a multi-provider AI gateway and automated project runner.",
    problem:
      "Developers switching between local setups, Git hosts, and disconnected AI chat tools lose context and spend excessive time configuring multi-service environments.",
    architecture:
      "React + TypeScript Monaco IDE communicates with a FastAPI backend handling JWT auth, isolated workspaces, a multi-language code runner with terminal, and an AI gateway (Groq, Gemini, OpenAI, Ollama) that analyzes manifests to plan, install, and run multi-service apps.",
    highlights: [
      "Monaco-powered cloud IDE with Git repository hosting & isolated browser workspaces",
      "AI gateway (Groq, Gemini, OpenAI, Ollama) for repo-aware chat & reviewable diff proposals",
      "AI project runner that analyzes manifests, installs dependencies, and streams live per-service logs with failure diagnosis",
    ],
    tech: ["FastAPI", "React", "TypeScript", "SQLite", "Monaco", "AI Gateway"],
    github: "https://github.com/abel-kv/Atheon",
    accentColor: "#e11d27",
    thumbnail: "/portfolio/assets/projects/atheon.jpg",
    diagramType: "atheon",
    metrics: [
      { label: "AI Providers", value: "Groq · Gemini · OpenAI" },
      { label: "Backend", value: "FastAPI + SQLite" },
      { label: "Editor", value: "Monaco Cloud IDE" },
    ],
  },
  {
    id: "trustmed",
    code: "PRJ-02",
    title: "TrustMed — AI-Assisted Telemedicine Platform",
    tagline: "Tamper-evident medical record & telemedicine platform with SHA-256 integrity",
    category: "AI & Security",
    year: "2026",
    description:
      "Built a secure telemedicine platform connecting patients and clinicians with AI-assisted diagnostics, role-based access control, interactive dashboards, automated scheduling, and a SHA-256 blockchain-backed medical record trail.",
    problem:
      "Healthcare records often suffer from fragmented access, weak auditability, and lack of verifiable tamper resistance across clinical workflows.",
    architecture:
      "Implements a SHA-256 hash-chained medical record trail paired with strict role-based access control (RBAC), automated appointment scheduling, and AI-assisted diagnostic triage.",
    highlights: [
      "Blockchain-backed medical record trail using SHA-256 hashing for tamper-evident integrity",
      "Granular role-based access control (RBAC) for patients, doctors, and administrators",
      "AI-assisted diagnostic support with interactive clinical dashboards & automated scheduling",
    ],
    tech: ["React", "SHA-256", "AI Diagnostics", "RBAC", "Full-Stack"],
    github: "https://github.com/abel-kv/TrusMed",
    accentColor: "#e11d27",
    thumbnail: "/portfolio/assets/projects/trustmed.jpg",
    diagramType: "trustmed",
    metrics: [
      { label: "Integrity", value: "SHA-256 Chain" },
      { label: "Security", value: "Role-Based Access" },
      { label: "Workflow", value: "AI Triage + Scheduling" },
    ],
  },
  {
    id: "tracefund",
    code: "PRJ-03",
    title: "TraceFund — Programmable Public Fund Disbursement",
    tagline: "Blockchain token disbursement with real-time graph fraud detection (CBDC-aligned)",
    category: "AI & Security",
    year: "2026",
    description:
      "Designed a blockchain-based public fund disbursement system issuing programmable tokens with smart-contract category rules, a graph-based fraud detection layer, and a privacy-preserving public transparency dashboard aligned with RBI e-Rupee (CBDC).",
    problem:
      "Traditional public fund disbursements lack programmable spending guardrails and real-time visibility into layering or mule-account fraud patterns.",
    architecture:
      "Smart contracts enforce verified vendor & category spending (food, medicine), while a graph-based fraud engine analyzes wallet transaction flows in near real time alongside an anonymized public transparency dashboard.",
    highlights: [
      "Programmable tokens with smart contracts enforcing verified vendor & category rules (food, medicine)",
      "Graph-based fraud detection analyzing wallet flows to flag layering & mule-account patterns",
      "Public transparency dashboard aligned with the RBI e-Rupee (CBDC) pilot concept",
    ],
    tech: ["Blockchain", "Smart Contracts", "Graph Fraud Detection", "React", "Node.js"],
    github: "https://github.com/abel-kv/TraceFund.git",
    accentColor: "#e11d27",
    thumbnail: "/portfolio/assets/projects/tracefund.jpg",
    diagramType: "tracefund",
    metrics: [
      { label: "Fraud Engine", value: "Graph Analytics" },
      { label: "Policy", value: "Smart Contracts" },
      { label: "Alignment", value: "RBI e-Rupee (CBDC)" },
    ],
  },
  {
    id: "rans",
    code: "PRJ-04",
    title: "Rapid Aid Network System (RANS)",
    tagline: "Real-time emergency response & crisis resource routing platform",
    category: "Full-Stack",
    year: "2024",
    description:
      "Designed and built an emergency response coordination platform to connect aid providers with people in need during crises, featuring structured data modeling, automated request routing, and real-time resource allocation.",
    problem:
      "During emergencies, uncoordinated requests and fragmented supply visibility delay critical aid delivery.",
    architecture:
      "Structured relational aid schema with automated request triage, routing workflows, and live resource allocation tracking.",
    highlights: [
      "Structured data model for rapid emergency aid categorization and tracking",
      "Automated request routing and dispatch workflow engine",
      "Real-time resource allocation visibility for crisis responders",
    ],
    tech: ["Web Architecture", "SQL", "Workflow Automation", "Full-Stack"],
    github: "https://github.com/abel-kv/Rapid-Aid-network-System-RANS-",
    accentColor: "#e11d27",
    thumbnail: "/portfolio/assets/projects/rans.jpg",
    diagramType: "rans",
    metrics: [
      { label: "Dispatch", value: "Automated Routing" },
      { label: "Tracking", value: "Real-Time" },
      { label: "Domain", value: "Crisis Tech" },
    ],
  },
];

export const INTERNSHIPS: InternshipItem[] = [
  {
    id: "nextgen-da",
    role: "Data Analyst Intern",
    company: "NextGen Pro",
    location: "Palarivattom, Kerala",
    duration: "2026",
    focus: "Business Intelligence",
    highlights: [
      "Performed data cleaning, transformation, and exploratory analysis using Python.",
      "Created interactive dashboards and reports using Power BI and Tableau to support data-driven decision-making.",
    ],
    tools: ["Python", "Power BI", "Tableau", "Data Cleaning"],
  },
  {
    id: "nextgen-ds",
    role: "Data Science Intern",
    company: "NextGen Pro",
    location: "Palarivattom, Kerala",
    duration: "2025",
    focus: "NLP & Computer Vision",
    highlights: [
      "Developed and trained NLP-based chatbot applications.",
      "Built image object detection models to identify and classify objects from images.",
      "Worked on data analysis, machine learning model training, evaluation, and deployment workflows.",
    ],
    tools: ["Python", "NLP", "Object Detection", "ML Workflows"],
  },
  {
    id: "shristi-aiml",
    role: "AI/ML Intern",
    company: "Shristi Innovative",
    location: "Thiruvananthapuram, Kerala",
    duration: "2024 · 3 Weeks",
    focus: "Supervised Learning",
    highlights: [
      "Built Python-based machine learning models using data preprocessing and model evaluation techniques.",
      "Gained practical exposure to supervised learning algorithms and real-world AI applications.",
    ],
    tools: ["Python", "Supervised ML", "Preprocessing", "Evaluation"],
  },
];

export const EDUCATION: EducationItem[] = [
  {
    id: "mca",
    period: "2022 – 2027",
    degree: "Integrated Master of Computer Applications (IMCA)",
    institution: "Saintgits College of Engineering (Autonomous), Kottayam · KTU",
    score: "CGPA: 8.21",
    details:
      "Final-year Integrated MCA student specializing in Software Development, AI/ML, Databases, and System Design.",
  },
  {
    id: "higher-sec",
    period: "2022",
    degree: "Higher Secondary (Class XII)",
    institution: "Citadel Residential School, Ranni",
    score: "86%",
    details: "Built early foundations in programming, informatics practices, and analytical problem solving.",
  },
  {
    id: "secondary",
    period: "2020",
    degree: "Secondary (Class X)",
    institution: "Citadel Residential School, Ranni",
    score: "80.8%",
    details: "Strong academic foundation across mathematics, science, and computer fundamentals.",
  },
];

export const CERTIFICATIONS: CertificationGroup[] = [
  {
    issuer: "Infosys",
    badge: "2024 · AI & Automation",
    items: [
      { title: "Introduction to Artificial Intelligence", domain: "AI" },
      { title: "Introduction to Deep Learning", domain: "Deep Learning" },
      { title: "Introduction to Natural Language Processing", domain: "NLP" },
      { title: "Introduction to Data Science", domain: "Data Science" },
      { title: "Introduction to Robotic Process Automation", domain: "RPA" },
      { title: "Computer Vision 101", domain: "Vision" },
    ],
  },
  {
    issuer: "IBM",
    badge: "2022 & 2026 · Cloud, Data & Docker",
    items: [
      { title: "Docker Essentials: A Developer Introduction (2026)", domain: "Containers" },
      { title: "IBM Cloud Essentials V3 (2022)", domain: "Cloud" },
      { title: "SQL and Relational Databases 101 (2022)", domain: "Databases" },
      { title: "Introduction to Cloud (2022)", domain: "Cloud" },
    ],
  },
  {
    issuer: "Red Hat & IIT Bombay",
    badge: "2025 – 2026 · Systems & Web",
    items: [
      { title: "Getting Started with Linux Fundamentals (RH104-RHA)", domain: "Linux" },
      { title: "Bootstrap – Spoken Tutorial Project, IIT Bombay", domain: "Frontend UI" },
    ],
  },
];

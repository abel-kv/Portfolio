/**
 * Everything here restates portfolio.config.json (project write-ups, internships, certificates) in the shape the
 * new sections need. Nothing is claimed that is not in there.
 */

export interface Step {
  name: string;
  note: string;
}

/** How each project works, in order. Keys match the project names in the config. */
export const KATA: Record<string, { gist: string; steps: Step[] }> = {
  Orcus: {
    gist: "Point it at a repository and it works out how to run it.",
    steps: [
      { name: "Read", note: "Inspects the manifests in the repository" },
      { name: "Plan", note: "Writes an execution plan for every service" },
      { name: "Install", note: "Pulls in each service’s dependencies" },
      { name: "Run", note: "Streams live logs, one stream per service" },
      { name: "Diagnose", note: "AI explains what failed and proposes a diff" },
    ],
  },
  TrustMed: {
    gist: "From first symptom to a record nobody can quietly edit.",
    steps: [
      { name: "Triage", note: "AI-assisted diagnostic workflow" },
      { name: "Schedule", note: "Appointments are booked automatically" },
      { name: "Consult", note: "Clinicians work from interactive dashboards" },
      { name: "Seal", note: "Each record update is hashed with SHA-256" },
      { name: "Guard", note: "Patient, clinician and admin see only their tier" },
    ],
  },
  "Trace-Fund": {
    gist: "Public money that checks where it is being spent.",
    steps: [
      { name: "Issue", note: "Funds go out as programmable tokens" },
      { name: "Check", note: "Contracts verify the vendor and the category" },
      { name: "Settle", note: "Spending is approved or rejected on the spot" },
      { name: "Trace", note: "A wallet graph flags layering and mule accounts" },
      { name: "Publish", note: "Totals go public, beneficiaries stay private" },
    ],
  },
  RANS: {
    gist: "Getting the right supplies to the right people in a disaster.",
    steps: [
      { name: "Request", note: "Needs are logged by supply category" },
      { name: "Verify", note: "Only checked providers are connected" },
      { name: "Route", note: "Requests are dispatched automatically" },
      { name: "Allocate", note: "Stock is visible in real time" },
      { name: "Prioritise", note: "Critical shortages come first" },
    ],
  },
  BlankSpace: {
    gist: "Describe a site or capture one live, then edit every block visually.",
    steps: [
      { name: "Discover", note: "Ranks 70+ templates via Gemini AI" },
      { name: "Capture", note: "Extracts tokens & HTML via URL or MV3 extension" },
      { name: "Theme", note: "Applies global Brand Kits across every page" },
      { name: "Edit", note: "Drag-and-drop GrapesJS canvas with version history" },
      { name: "Publish", note: "Deploys to subdomains, ZIP bundles, or GitHub Pages" },
    ],
  },
};

/** Where a skill was put to use. */
export const PROOF = {
  orcus: "Orcus",
  trustmed: "TrustMed",
  tracefund: "Trace-Fund",
  rans: "RANS",
  blankspace: "BlankSpace",
  analyst: "Data Analyst internship, 2026",
  science: "Data Science internship, 2025",
  aiml: "AI/ML internship, 2024",
  certs: "Certificates",
} as const;

export type ProofId = keyof typeof PROOF;

export const ARSENAL: { group: string; skills: { name: string; proof: ProofId[] }[] }[] = [
  {
    group: "Build",
    skills: [
      { name: "React", proof: ["orcus", "trustmed", "tracefund", "blankspace"] },
      { name: "TypeScript", proof: ["orcus", "blankspace"] },
      { name: "FastAPI", proof: ["orcus"] },
      { name: "Node.js", proof: ["tracefund", "blankspace"] },
      { name: "Workflow automation", proof: ["rans", "trustmed"] },
      { name: "GrapesJS & Chrome Ext (MV3)", proof: ["blankspace"] },
    ],
  },
  {
    group: "Teach machines",
    skills: [
      { name: "Python", proof: ["analyst", "aiml"] },
      { name: "NLP chatbots", proof: ["science", "certs"] },
      { name: "Object detection", proof: ["science", "certs"] },
      { name: "Model evaluation", proof: ["science", "aiml"] },
      { name: "LLM gateways", proof: ["orcus", "blankspace"] },
    ],
  },
  {
    group: "Read data",
    skills: [
      { name: "SQL", proof: ["rans", "certs"] },
      { name: "SQLite", proof: ["orcus"] },
      { name: "Power BI", proof: ["analyst"] },
      { name: "Tableau", proof: ["analyst"] },
      { name: "Graph fraud detection", proof: ["tracefund"] },
    ],
  },
  {
    group: "Guard and run",
    skills: [
      { name: "JWT", proof: ["orcus"] },
      { name: "Role-based access", proof: ["trustmed", "blankspace"] },
      { name: "SHA-256 audit trail", proof: ["trustmed"] },
      { name: "Smart contracts", proof: ["tracefund"] },
      { name: "Docker", proof: ["certs"] },
      { name: "Linux", proof: ["certs"] },
    ],
  },
];

const cert = (file: string) => `/site/assets/certificates/${file}`;

/** The mark is what is cut into the stamp. Dates are the ones on the certificates or in the config. */
export const SEALS = [
  { mark: "Li", name: "Linux Fundamentals, RH104", by: "Red Hat", when: "2026", url: cert("redhat.pdf") },
  { mark: "Dk", name: "Docker Essentials", by: "IBM", when: "2026", url: cert("ibm-docker-essentials.pdf") },
  { mark: "Bs", name: "Bootstrap", by: "IIT Bombay", when: "2025", url: cert("iit-bombay-bootstrap.pdf") },
  { mark: "Ai", name: "Artificial Intelligence", by: "Infosys", when: "2024", url: cert("infosys-artificial-intelligence.pdf") },
  { mark: "Dl", name: "Deep Learning", by: "Infosys", when: "2024", url: cert("infosys-deep-learning.pdf") },
  { mark: "Np", name: "Natural Language Processing", by: "Infosys", when: "2024", url: cert("infosys-nlp.pdf") },
  { mark: "Ds", name: "Data Science", by: "Infosys", when: "2024", url: cert("infosys-data-science.pdf") },
  { mark: "Ra", name: "Robotic Process Automation", by: "Infosys", when: "2024", url: cert("infosys-rpa.pdf") },
  { mark: "Cv", name: "Computer Vision 101", by: "Infosys", when: "2024", url: cert("infosys-computer-vision.pdf") },
  { mark: "Sq", name: "SQL and Relational Databases", by: "IBM", when: "2023", url: cert("ibm-sql-101.pdf") },
  { mark: "Ce", name: "Cloud Essentials V3", by: "IBM", when: "2023", url: cert("ibm-cloud-essentials.pdf") },
  { mark: "Cl", name: "Introduction to Cloud", by: "IBM", when: "2022", url: cert("ibm-introduction-to-cloud.pdf") },
];

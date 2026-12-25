export interface SkillGroup {
  category: string;
  items: { name: string; icon: string }[];
}

export interface ExperienceItem {
  role: string;
  organization: string;
  location: string;
  period: string;
  type: 'Internship' | 'Leadership';
  highlights: string[];
  note?: string;
}

export interface EducationItem {
  degree: string;
  institution: string;
  location: string;
  period: string;
  grade: string;
  coursework: string[];
}

export interface HonorItem {
  title: string;
  context: string;
  detail?: string;
  badge: string;
}

export interface CertificationItem {
  title: string;
  issuer: string;
  date: string;
  summary: string;
}

export const profile = {
  name: 'Jeevan L',
  monogram: 'JL',
  eyebrow: "Hey, I'm",
  roles: [
    'Full Stack Developer',
    'Cybersecurity Enthusiast',
    'Backend Developer',
    'Cloud Security Enthusiast',
    'AI Application Developer',
  ],
  heroIntro:
    'I build software with security in mind. My interests span full-stack development, cloud security and AI-powered applications. Currently pursuing my MCA at Chanakya University.',
  location: 'Bengaluru, India',
  siteTitle: 'Jeevan L | Full Stack, Cloud Security & AI Development',
  siteDescription:
    'Portfolio of Jeevan L — MCA (Cybersecurity) student at Chanakya University building full-stack software, AWS drift tooling, CI/CD security analyzers, and AI applications.',
  email: 'jeevanl.1604@gmail.com' as string | null,
  github: 'https://github.com/jeevanL16' as string | null,
  githubHandle: 'jeevanL16',
  linkedin: 'https://linkedin.com/in/jeevan-l-940b7a370' as string | null,
  resumePdfUrl: null as string | null, // Original PDF contains phone number — keep excluded from dist/
  availability: {
    enabled: true,
    text: 'Open to internship opportunities',
    reviewAfter: '2027-06-30',
  },

  about: {
    heading: 'Building software that stays verifiable',
    paragraphs: [
      'I’m Jeevan L, an MCA (Cybersecurity) student at Chanakya University in Bengaluru. My work sits at the intersection of practical software engineering and security — building tools that catch risky workflow changes, detect cloud configuration drift, and keep AI outputs grounded in evidence.',
      'During my full-stack internship at EduPhoenix Solutions, I shipped UI components, connected REST APIs, and worked on relational databases. I prefer deterministic checks and thorough automated tests over guesswork.',
    ],
  },

  skillGroups: [
    {
      category: 'Security & Cloud',
      items: [
        { name: 'AWS (IAM, EC2, CloudTrail)', icon: 'cloud' },
        { name: 'GitHub Actions Security', icon: 'shield' },
        { name: 'Terraform (HCL)', icon: 'layers' },
        { name: 'Docker & Linux', icon: 'container' },
        { name: 'SARIF & Gitleaks Policy', icon: 'file-warning' },
      ],
    },
    {
      category: 'Backend & Databases',
      items: [
        { name: 'Python & Pydantic', icon: 'terminal' },
        { name: 'FastAPI & Django', icon: 'server' },
        { name: 'PostgreSQL & MySQL', icon: 'database' },
        { name: 'SQLite & REST APIs', icon: 'hard-drive' },
        { name: 'Boto3', icon: 'workflow' },
      ],
    },
    {
      category: 'Frontend & AI Systems',
      items: [
        { name: 'React & TypeScript', icon: 'code' },
        { name: 'Astro & CSS', icon: 'layout' },
        { name: 'RAG & ChromaDB', icon: 'search' },
        { name: 'BM25 & FlashRank', icon: 'cpu' },
        { name: 'Groq, Gemini & Ollama', icon: 'sparkles' },
      ],
    },
    {
      category: 'Testing & Reliability',
      items: [
        { name: 'pytest & Hypothesis', icon: 'flask' },
        { name: 'Playwright & axe-core', icon: 'scan' },
        { name: 'Vitest', icon: 'check-circle' },
        { name: 'ruff, mypy & bandit', icon: 'bug' },
        { name: 'Git & CI/CD', icon: 'git-branch' },
      ],
    },
  ] satisfies SkillGroup[],

  experience: [
    {
      role: 'Full Stack Development Intern',
      organization: 'EduPhoenix Solutions (EduPhoenix Private Limited)',
      location: 'Bengaluru',
      period: 'Feb 2025 – Apr 2025',
      type: 'Internship',
      highlights: [
        'Built responsive web application UI components and connected them to backend REST endpoints.',
        'Assisted in designing and querying relational database tables for core application flows.',
        'Debugged frontend and backend defects while collaborating with the engineering team to meet delivery schedules.',
      ],
    },
    {
      role: 'AWS Student Builder Group Leader (AWS Campus Ambassador)',
      organization: 'Chanakya University',
      location: 'Bengaluru',
      period: 'Campus community leadership',
      type: 'Leadership',
      highlights: [
        'Student campus community role focused on cloud architecture learning and hands-on student building.',
        'Deployed real-time student projects on Google Cloud Run and Vercel.',
      ],
      note: 'Independent student community leadership role — not employment at AWS.',
    },
  ] satisfies ExperienceItem[],

  education: [
    {
      degree: 'MCA (Cybersecurity)',
      institution: 'Chanakya University',
      location: 'Bengaluru',
      period: '2025 – 2027',
      grade: 'CGPA 9.32 / 10',
      coursework: ['Cloud Security', 'Machine Learning', 'Full-Stack Development', 'DBMS', 'Python', 'Java'],
    },
    {
      degree: 'BCA',
      institution: 'Best Degree College (Bengaluru North University)',
      location: 'Chikkaballapur',
      period: '2022 – 2025',
      grade: 'CGPA 9.30 / 10',
      coursework: ['Web Development', 'Python', 'MySQL', 'C', 'PHP'],
    },
  ] satisfies EducationItem[],

  honors: [
    {
      title: '13th out of 823',
      context: 'AMD Slingshot Campus Days, Bengaluru',
      detail: 'Cloud Run project deployment.',
      badge: 'Competition',
    },
    {
      title: 'Top 150 of ~2,000',
      context: 'Paytm AI Hackathon',
      detail: 'Shortlisted among nationwide hackathon submissions.',
      badge: 'Hackathon',
    },
    {
      title: 'Offline Finale Shortlist',
      context: 'HackerRiven',
      detail: 'Built with LangChain, FastAPI, and Claude.',
      badge: 'Finalist',
    },
  ] satisfies HonorItem[],

  certifications: [
    {
      title: 'Python Programming Bootcamp (7-Day)',
      issuer: 'Udemy',
      date: 'Jul 2025',
      summary: 'Intensive Python fundamentals, scripting patterns, and practical exercises.',
    },
    {
      title: 'AI Tools Workshop',
      issuer: 'be10X',
      date: 'Apr 2024',
      summary: 'Practical applied workflow automation using contemporary AI tools.',
    },
  ] satisfies CertificationItem[],

  contact: {
    heading: "Let's build something reliable",
    body: 'Open to software, backend, cloud security, and AI application internships. Reach out directly by email or connect on GitHub and LinkedIn.',
  },
};

export function getActiveAvailability(): string | null {
  const { enabled, text, reviewAfter } = profile.availability;
  if (!enabled) return null;
  if (reviewAfter && Date.now() > new Date(`${reviewAfter}T23:59:59Z`).getTime()) return null;
  return text;
}

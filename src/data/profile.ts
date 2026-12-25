export interface SkillGroup {
  category: string;
  items: { name: string; icon: string; projectHref?: string; projectLabel?: string }[];
}

export interface ExperienceItem {
  role: string;
  organization: string;
  location: string;
  period: string;
  type: 'Internship' | 'Leadership';
  highlights: string[];
  technologies?: string[];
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
  displayHeading: 'Jeevan L.',
  monogram: 'JL',
  eyebrow: "Hey, I'm",
  roles: [
    'Full Stack Developer',
    'Backend Developer',
    'Cybersecurity Enthusiast',
    'Cloud Security Enthusiast',
    'AI Application Developer',
  ],
  heroIntroLines: [
    'I enjoy building software and understanding how it works behind the scenes, from developing backend systems to figuring out what could go wrong with them.',
    "I'm currently pursuing my MCA in Cybersecurity at Chanakya University, Bengaluru.",
  ],
  heroIntro:
    "I enjoy building software and understanding how it works behind the scenes, from developing backend systems to figuring out what could go wrong with them. I'm currently pursuing my MCA in Cybersecurity at Chanakya University, Bengaluru.",
  location: 'Bengaluru, India',
  siteTitle: 'Jeevan L — Software Development & Cybersecurity',
  siteDescription:
    'Portfolio of Jeevan L, an MCA (Cybersecurity) student in Bengaluru building backend software, cloud security tools, CI/CD checks, and AI applications.',
  email: 'jeevanl.1604@gmail.com' as string | null,
  github: 'https://github.com/jeevanL16' as string | null,
  githubHandle: 'jeevanL16',
  linkedin: 'https://linkedin.com/in/jeevan-l-940b7a370' as string | null,
  resumePdfUrl: null as string | null,
  availability: {
    enabled: true,
    text: 'Open to internships',
    reviewAfter: '2027-06-30',
  },

  about: {
    heading: 'About me',
    paragraphs: [
      'I started with web development, building applications and connecting frontend interfaces with backend APIs and databases.',
      'During my full-stack internship at EduPhoenix Solutions, I got to work on both sides of an application. As I explored cybersecurity further, I became interested in how software behaves when something goes wrong.',
      'That interest led me to build projects around cloud security, CI/CD pipelines and AI-powered applications.',
      "I'm currently exploring opportunities where I can work on real engineering problems, learn from experienced developers and contribute to useful products.",
    ],
  },

  skillGroups: [
    {
      category: 'Programming',
      items: [
        { name: 'Python', icon: 'terminal', projectHref: '/projects/clouddrift/', projectLabel: 'CloudDrift' },
        { name: 'TypeScript', icon: 'code', projectHref: '/projects/pipelineguard/', projectLabel: 'PipelineGuard' },
        { name: 'JavaScript', icon: 'code' },
        { name: 'SQL', icon: 'database', projectHref: '/projects/#archive', projectLabel: 'recruiter-bot' },
        { name: 'C', icon: 'terminal' },
      ],
    },
    {
      category: 'Backend Development',
      items: [
        { name: 'FastAPI', icon: 'server', projectHref: '/projects/evara-rag/', projectLabel: 'EVARA' },
        { name: 'Django', icon: 'server' },
        { name: 'Flask', icon: 'server', projectHref: '/projects/#archive', projectLabel: 'Blood Donation Portal' },
        { name: 'REST APIs', icon: 'workflow' },
        { name: 'Pydantic', icon: 'check-circle', projectHref: '/projects/eventgenie/', projectLabel: 'EventGenie' },
      ],
    },
    {
      category: 'Frontend Development',
      items: [
        { name: 'React', icon: 'code', projectHref: '/projects/clouddrift/', projectLabel: 'CloudDrift' },
        { name: 'Astro', icon: 'layout' },
        { name: 'HTML & CSS', icon: 'layout' },
        { name: 'Streamlit', icon: 'layout', projectHref: '/projects/eventgenie/', projectLabel: 'EventGenie' },
      ],
    },
    {
      category: 'Cloud and DevOps',
      items: [
        { name: 'AWS (IAM, EC2, CloudTrail)', icon: 'cloud', projectHref: '/projects/clouddrift/', projectLabel: 'CloudDrift' },
        { name: 'Terraform', icon: 'layers', projectHref: '/projects/clouddrift/', projectLabel: 'CloudDrift' },
        { name: 'GitHub Actions', icon: 'shield', projectHref: '/projects/pipelineguard/', projectLabel: 'PipelineGuard' },
        { name: 'Docker & Linux', icon: 'container' },
      ],
    },
    {
      category: 'Cybersecurity',
      items: [
        { name: 'CI/CD Workflow Analysis', icon: 'shield', projectHref: '/projects/pipelineguard/', projectLabel: 'PipelineGuard' },
        { name: 'Cloud Drift Detection', icon: 'cloud', projectHref: '/projects/clouddrift/', projectLabel: 'CloudDrift' },
        { name: 'Input Sanitization', icon: 'file-warning', projectHref: '/projects/eventgenie/', projectLabel: 'EventGenie' },
        { name: 'SARIF Reporting', icon: 'file-warning', projectHref: '/projects/pipelineguard/', projectLabel: 'PipelineGuard' },
      ],
    },
    {
      category: 'Databases',
      items: [
        { name: 'PostgreSQL', icon: 'database' },
        { name: 'MySQL', icon: 'database', projectHref: '/projects/#archive', projectLabel: 'recruiter-bot' },
        { name: 'SQLite', icon: 'hard-drive', projectHref: '/projects/clouddrift/', projectLabel: 'CloudDrift' },
        { name: 'ChromaDB', icon: 'search', projectHref: '/projects/evara-rag/', projectLabel: 'EVARA' },
      ],
    },
    {
      category: 'AI and Document Intelligence',
      items: [
        { name: 'Document Q&A (RAG)', icon: 'search', projectHref: '/projects/evara-rag/', projectLabel: 'EVARA' },
        { name: 'BM25 & Reranking', icon: 'cpu', projectHref: '/projects/evara-rag/', projectLabel: 'EVARA' },
        { name: 'Groq, Gemini & Ollama', icon: 'sparkles', projectHref: '/projects/eventgenie/', projectLabel: 'EventGenie' },
      ],
    },
    {
      category: 'Testing and Tools',
      items: [
        { name: 'pytest & Hypothesis', icon: 'flask', projectHref: '/projects/eventgenie/', projectLabel: 'EventGenie' },
        { name: 'Playwright', icon: 'scan', projectHref: '/projects/clouddrift/', projectLabel: 'CloudDrift' },
        { name: 'Vitest', icon: 'check-circle', projectHref: '/projects/#archive', projectLabel: 'Trip-Splitter' },
        { name: 'Git & GitHub', icon: 'git-branch' },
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
      technologies: ['HTML/CSS', 'JavaScript', 'REST APIs', 'Relational Databases'],
      highlights: [
        'Built responsive user interface components and connected them to backend REST endpoints.',
        'Worked with relational database tables and queries for day-to-day application flows.',
        'Tracked down and fixed bugs across the frontend and backend with the engineering team.',
      ],
    },
    {
      role: 'AWS Student Builder Group Leader',
      organization: 'Chanakya University',
      location: 'Bengaluru',
      period: 'Campus community leadership',
      type: 'Leadership',
      technologies: ['AWS', 'Google Cloud Run', 'Vercel'],
      highlights: [
        'Coordinated a student community focused on learning cloud fundamentals and building small projects together.',
        'Deployed student project demos on Google Cloud Run and Vercel.',
      ],
      note: 'Independent student community role at Chanakya University, not employment at AWS.',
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
      detail: 'Recognised for a project deployed on Cloud Run.',
      badge: 'Competition',
    },
    {
      title: 'Top 150 of ~2,000',
      context: 'Paytm AI Hackathon',
      detail: 'Shortlisted among nationwide submissions.',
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
      summary: 'Hands-on Python basics, scripting exercises, and small command-line programs.',
    },
    {
      title: 'AI Tools Workshop',
      issuer: 'be10X',
      date: 'Apr 2024',
      summary: 'Introductory workshop covering practical everyday workflows with AI tools.',
    },
  ] satisfies CertificationItem[],

  contact: {
    heading: "Let's get in touch.",
    body: "Have an opportunity, a project in mind, or just a question? Feel free to drop me a message. I'd love to hear from you.",
  },
};

export function getActiveAvailability(): string | null {
  const { enabled, text, reviewAfter } = profile.availability;
  if (!enabled) return null;
  if (reviewAfter && Date.now() > new Date(`${reviewAfter}T23:59:59Z`).getTime()) return null;
  return text;
}

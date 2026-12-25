export interface ArchiveRepo {
  name: string;
  subtitle: string;
  category: 'Security' | 'AI & RAG' | 'Full-stack & Backend';
  typeLabel: string;
  year: string;
  stack: string[];
  summary: string;
  note: string;
  repoUrl: string;
}

export const archiveRepos: ArchiveRepo[] = [
  {
    name: 'recruiter-bot',
    subtitle: 'Candidate and job matching API',
    category: 'Full-stack & Backend',
    typeLabel: 'Take-home assignment',
    year: '2026',
    stack: ['Python', 'FastAPI', 'MySQL', 'Docker'],
    summary:
      'Matches candidates and job postings using clear, explainable scoring written directly in parameterized SQL instead of an ORM, plus a set of analytics queries.',
    note: '40 pytest tests passing',
    repoUrl: 'https://github.com/jeevanL16/recruiter-bot',
  },
  {
    name: 'Trip-Splitter',
    subtitle: 'Shared group expense tracker',
    category: 'Full-stack & Backend',
    typeLabel: 'Frontend take-home',
    year: '2026',
    stack: ['TypeScript', 'React', 'Redux Toolkit', 'Vitest'],
    summary:
      'Splits group travel costs right in the browser using integer paise math so every shared balance adds back up to ₹0.00 with no rounding drift.',
    note: '106 Vitest tests passing',
    repoUrl: 'https://github.com/jeevanL16/Trip-Splitter',
  },
  {
    name: 'Campus Placement Drive Tracker',
    subtitle: 'Desktop eligibility and offer tracker',
    category: 'Full-stack & Backend',
    typeLabel: 'MCA academic project',
    year: '2026',
    stack: ['Python', 'Tkinter', 'SQLite'],
    summary:
      'Desktop tool built strictly with Python’s standard library to manage student eligibility, placement drives, and job offers with safe SQL queries and foreign-key rules.',
    note: 'Zero external dependencies · 60-student sample data',
    repoUrl:
      'https://github.com/jeevanL16/Campus-Placement-Drive-Student-Eligibility-Tracker-University-Career-Services-',
  },
  {
    name: 'Blood Donation Portal',
    subtitle: 'Donor registry and request web app',
    category: 'Full-stack & Backend',
    typeLabel: 'BCA academic project · Team of 3',
    year: '2026',
    stack: ['Python', 'Flask', 'MySQL', 'Bootstrap'],
    summary:
      'Early college web project that lets donors register, handles emergency blood requests, provides admin review, and exports donor lists to Excel.',
    note: 'Built with two classmates during BCA',
    repoUrl: 'https://github.com/jeevanL16/Blood-Donation-portal',
  },
];

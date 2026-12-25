export interface ArchiveRepo {
  name: string;
  subtitle: string;
  category: 'Security' | 'AI & RAG' | 'Full-stack & Backend';
  typeLabel: string;
  year: string;
  stack: string[];
  summary: string;
  evidence: string;
  repoUrl: string;
}

export const archiveRepos: ArchiveRepo[] = [
  {
    name: 'recruiter-bot',
    subtitle: 'Two-way candidate–job matching API',
    category: 'Full-stack & Backend',
    typeLabel: 'Take-home assignment',
    year: '2026',
    stack: ['Python', 'FastAPI', 'Raw MySQL 8.0', 'Docker'],
    summary:
      'Explainable matching API built without an ORM, using parameterized raw SQL, composite rank indexes, atomic recomputation, and a 5-query SQL analytics script.',
    evidence: '40 pytest tests passing · ruff and mypy clean',
    repoUrl: 'https://github.com/jeevanL16/recruiter-bot',
  },
  {
    name: 'Trip-Splitter',
    subtitle: 'Group expense ledger with zero-loss rounding',
    category: 'Full-stack & Backend',
    typeLabel: 'Frontend take-home',
    year: '2026',
    stack: ['TypeScript 6 (strict)', 'React 19', 'Redux Toolkit', 'Vitest'],
    summary:
      'Browser-persisted expense splitter using integer paise and Hamilton-Hare remainder apportionment so balances sum to exactly ₹0.00, guarded by runtime type checks.',
    evidence: '106 Vitest tests passing · ESLint jsx-a11y clean',
    repoUrl: 'https://github.com/jeevanL16/Trip-Splitter',
  },
  {
    name: 'Campus Placement Drive Tracker',
    subtitle: 'Desktop eligibility & offer management',
    category: 'Full-stack & Backend',
    typeLabel: 'MCA Sem III academic project',
    year: '2026',
    stack: ['Python 3', 'Tkinter / ttk', 'SQLite3'],
    summary:
      'Standard-library desktop tool enforcing FOREIGN KEY RESTRICT rules, 100% parameterized SQL queries, and atomic transactions across student, drive, and offer tables.',
    evidence: 'Zero third-party dependencies · 60-student sample DB',
    repoUrl:
      'https://github.com/jeevanL16/Campus-Placement-Drive-Student-Eligibility-Tracker-University-Career-Services-',
  },
  {
    name: 'Blood Donation Portal',
    subtitle: 'Donor registry & emergency request app',
    category: 'Full-stack & Backend',
    typeLabel: 'BCA academic project · Team of 3',
    year: '2026',
    stack: ['Python', 'Flask', 'MySQL', 'Bootstrap'],
    summary:
      'Earlier academic web application for registering donors, submitting emergency blood requests, moderating entries, and exporting records to Excel.',
    evidence: 'Earlier foundational project (team of 3)',
    repoUrl: 'https://github.com/jeevanL16/Blood-Donation-portal',
  },
];

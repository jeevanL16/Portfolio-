import type { ArchStage } from '../components/ArchitectureExplorer.astro';

export interface VerificationRow {
  category: string;
  scope: string;
  result: string;
  status: 'verified' | 'simulation' | 'pending';
}

export interface DecisionItem {
  title: string;
  decision: string;
  tradeoff: string;
}

export interface WalkthroughItem {
  imageSrc: string;
  imageAlt: string;
  heading: string;
  text: string;
}

export interface StackGroup {
  group: string;
  tools: string;
  note: string;
}

export interface CaseStudyDetail {
  slug: string;
  archTitle: string;
  archCaption: string;
  stages: ArchStage[];
  problemParagraphs: string[];
  motivation: string;
  contributionHeading: string;
  contributionItems: string[];
  teamScopeItems?: string[];
  solutionParagraphs: string[];
  walkthrough: WalkthroughItem[];
  stackGroups: StackGroup[];
  decisions: DecisionItem[];
  securityNotes: string[];
  verificationTitle: string;
  verificationRows: VerificationRow[];
  limitations: string[];
  futureWork: string[];
}

export const caseStudyDetails: Record<string, CaseStudyDetail> = {
  pipelineguard: {
    slug: 'pipelineguard',
    archTitle: 'How PipelineGuard checks a pipeline',
    archCaption:
      'PipelineGuard combines workflow analysis, secret scanning, and artifact checks with a FastAPI backend and the Gatehouse React interface. My main module is Stage 01.',
    stages: [
      {
        id: 'wf',
        step: '01',
        label: 'Workflow analysis',
        sublabel: 'My module',
        accent: 'mint',
        detail:
          'Reads GitHub Actions YAML, reusable workflows, and composite actions using a restricted yaml.SafeLoader with file-size, depth, node-count, and alias limits. Runs 6 checks covering 23 security rules plus 2 parser guard rules.',
        evidence: 'security/workflow/',
      },
      {
        id: 'sec',
        step: '02',
        label: 'Secret scanning',
        sublabel: 'Team work',
        accent: 'neutral',
        detail:
          'Wraps Gitleaks rules to catch private keys, AWS tokens, GitHub tokens, and API keys. Masks the raw secret values before anything leaves the runner.',
        evidence: 'security/secrets/',
      },
      {
        id: 'art',
        step: '03',
        label: 'Build file integrity',
        sublabel: 'Team work',
        accent: 'neutral',
        detail:
          'Checks SHA-256 hashes of build outputs against trusted digests in constant time to spot unexpected modifications.',
        evidence: 'security/artifacts/',
      },
      {
        id: 'api',
        step: '04',
        label: 'Scoring & reports',
        sublabel: 'SARIF · FastAPI',
        accent: 'amber',
        detail:
          'My workflow module assigns a repeatable 0–100 risk score (grade A–F), creates a SHA-256 fingerprint for each finding, and exports SARIF, JSON, and cleaned text reports. Backend adapters store events with an audit trail.',
        evidence: 'security/workflow/risk.py, reporter.py · backend/app/',
      },
      {
        id: 'ui',
        step: '05',
        label: 'Gatehouse console',
        sublabel: 'React 19',
        accent: 'mint',
        detail:
          'Includes a browser YAML playground and a triage dashboard for reviewing findings, incidents, workflow rules, and pipeline history. I also contributed motion and accessibility updates to this interface.',
        evidence: 'dashboard/',
      },
    ],
    problemParagraphs: [
      'A green checkmark on a pull request only tells you the pipeline finished without crashing. It does not warn you when a workflow pastes untrusted issue titles directly into a shell command, checks out fork code with elevated tokens, or grants write-all permissions.',
      'Leaked keys inside repositories and quietly altered build files add two more ways a release can go wrong. PipelineGuard puts workflow checks, secret scanning, and artifact verification into one review screen.',
    ],
    motivation:
      'For our 3-person capstone project, I wanted to build the GitHub Actions workflow analyzer because CI/CD YAML files run real code in production — and parsing untrusted YAML safely is a practical security problem worth solving properly.',
    contributionHeading: 'What I built (team of 3)',
    contributionItems: [
      'Built the GitHub Actions analyzer in security/workflow/, including a restricted YAML parser with size, depth, node-count, and alias limits to stop denial-of-service inputs.',
      'Implemented 6 detector groups covering 23 workflow rules (PG-WF-001 through PG-WF-023) plus guard rules (900/901) mapped to CWEs.',
      'Added repeatable 0–100 risk scoring (grade A–F), 64-character SHA-256 finding fingerprints, and SARIF 2.1.0, JSON, and sanitized text report outputs.',
      'Wrote hostile-input tests, Hypothesis fuzz checks, regex backtracking timing audits, 16 benign and 12 evasion sample workflows, and the repository’s own pinned CI workflow.',
      'Also contributed frontend animation, reduced-motion, and accessibility improvements to the Gatehouse console.',
    ],
    teamScopeItems: [
      'Secret scanning wrapper using Gitleaks with raw value masking',
      'Artifact integrity checks using chunked SHA-256 comparison',
      'FastAPI backend, login/RBAC, alerting, PostgreSQL migrations, and deployment files',
      'CycloneDX SBOM release packaging — shared work with hmvishwasballari-design (13 commits) and Saikiranr27 (7 commits)',
    ],
    solutionParagraphs: [
      'Every finding follows one shared JSON schema recording rule ID, severity, CWE, file path, line number, pass/block decision, and a SHA-256 fingerprint. That makes deduplication, policy gates, and GitHub SARIF uploads straightforward.',
      'Because a scanner can be attacked through malformed YAML files, the parser enforces strict memory and nesting limits before running any rules, and every regular expression is timed against 50,000-character inputs.',
    ],
    walkthrough: [
      {
        imageSrc: '/images/projects/pipelineguard/cover.webp',
        imageAlt: 'PipelineGuard overview console displaying sample repositories and PG-WF-001 finding.',
        heading: 'Overview console',
        text: 'Shows open findings, connected repositories, pass or block decisions, and the highest-priority item waiting for review. Uses sample fixture repositories (pipe-vuln-repo and pipe-clean-repo).',
      },
      {
        imageSrc: '/images/projects/pipelineguard/dashboard.webp',
        imageAlt: 'PipelineGuard findings triage table with severity, risk score, and filter options.',
        heading: 'Findings triage table',
        text: 'Lets reviewers sort and filter findings by severity, risk score, source module (workflow, secret, or artifact), and open or resolved status.',
      },
      {
        imageSrc: '/images/projects/pipelineguard/incidents.webp',
        imageAlt: 'PipelineGuard high-severity incidents view showing active critical and high findings.',
        heading: 'High-severity incidents',
        text: 'Highlights critical and high-risk alerts waiting for containment or sign-off, with keyboard navigation (j/k and Enter) for quick review.',
      },
      {
        imageSrc: '/images/projects/pipelineguard/features.webp',
        imageAlt: 'PipelineGuard workflows rule catalog listing PG-WF-001 to PG-WF-008 with fixes.',
        heading: 'Workflow rule catalog',
        text: 'Lists each rule ID alongside its CWE mapping and clear remediation guidance explaining why a pattern is risky and how to fix it safely.',
      },
    ],
    stackGroups: [
      { group: 'Backend & CLI', tools: 'Python 3.11+, PyYAML, FastAPI', note: 'Safe YAML parsing, rule engine, reporting, and API ingestion.' },
      { group: 'Frontend', tools: 'React 19, TypeScript, Vite', note: 'Gatehouse triage console and browser YAML playground.' },
      { group: 'Database', tools: 'PostgreSQL, SQLite', note: 'Stores runs, findings, suppressions, and audit records.' },
      { group: 'Security', tools: 'GitHub Actions, Gitleaks, SARIF 2.1.0, SHA-256', note: 'Workflow rules, secret masking, artifact hashes, and pinned self-checks.' },
      { group: 'Testing', tools: 'pytest, Hypothesis, ruff, mypy, bandit', note: 'Unit/lab tests, fuzzing, type checks, and security linting.' },
      { group: 'Deployment', tools: 'Docker', note: 'Containerized local setup for backend, database, and dashboard.' },
    ],
    decisions: [
      {
        title: 'Strict YAML parsing with resource limits',
        decision: 'Block unsafe YAML tags, alias bombs, deep nesting, oversized files, and symlink escapes before rules run.',
        tradeoff: 'Unusually large generated files trigger a guard rule instead of crashing the CI runner or silently skipping.',
      },
      {
        title: 'Distinguish env: variables from direct shell interpolation',
        decision: 'Flag ${{ github.event.* }} inside run: or script blocks while allowing safer indirect env: bindings.',
        tradeoff: 'Needed more AST context tracking, which reduced false alarms across the 16 safe sample workflows.',
      },
      {
        title: 'Rule-based offline checks instead of an LLM',
        decision: 'Keep every rule check, score, and fingerprint reproducible in pure Python with zero API calls.',
        tradeoff: 'Cannot read the internals of arbitrary external scripts — noted openly in our limitations.',
      },
    ],
    securityNotes: [
      'Terminal reports strip ANSI escape sequences and Unicode bidirectional control characters so malicious filenames cannot spoof console output.',
      'The repository’s own CI workflow runs with read-only repository permissions and pins every GitHub Action to a full 40-character commit hash.',
      'The public repo intentionally holds off on picking an open-source license until all three teammates agree on terms.',
      'All vulnerable workflows and sample secret strings inside the repository are test fixtures.',
    ],
    verificationTitle: 'Tests and checks',
    verificationRows: [
      {
        category: 'Workflow engine tests',
        scope: 'security/workflow/',
        result: '383 tests passing (README); earlier Phase 6 run recorded 362/362 passing at 98.41% coverage with warnings as errors.',
        status: 'verified',
      },
      {
        category: 'Linting & dependency checks',
        scope: 'scripts/check.ps1',
        result: 'ruff, mypy --strict (48 files), bandit, and pip-audit reported 0 issues.',
        status: 'verified',
      },
      {
        category: 'Fuzzing & regex timing',
        scope: 'Hypothesis + 50k inputs',
        result: 'No crashes found; every compiled regex finished under 0.15s on 50,000-character inputs.',
        status: 'verified',
      },
      {
        category: 'SARIF schema & repo scan',
        scope: 'OASIS SARIF 2.1.0 + CI',
        result: 'Output passed offline JSON Schema validation; scanning the repo’s own workflows returned 0 findings.',
        status: 'verified',
      },
      {
        category: 'Optional advanced adapters',
        scope: 'Multi-CI / KMS / JIT',
        result: 'Turned off by default or library-only as documented in docs/blueprint_status.md.',
        status: 'pending',
      },
    ],
    limitations: [
      'Analyses workflow YAML and composite actions statically; it does not inspect the runtime code of remote third-party actions.',
      'Does not track tainted data across arbitrary external shell scripts.',
      'Open-source license selection is still pending agreement among all three contributors.',
    ],
    futureWork: [
      'Extend rule checks cleanly to GitLab CI, CircleCI, and Tekton.',
      'Show incremental baseline diffs directly inside pull request comments using existing finding fingerprints.',
      'Finalise a shared open-source license for public reuse.',
    ],
  },

  clouddrift: {
    slug: 'clouddrift',
    archTitle: 'How CloudDrift tracks AWS changes',
    archCaption:
      'The CLI and local browser console share one Python service layer and SQLite storage. Scanning uses read-only AWS calls; lab rollback tests require a separate profile.',
    stages: [
      {
        id: 'scan',
        step: '01',
        label: 'Read-only scan',
        sublabel: 'STS · IAM · EC2',
        accent: 'mint',
        detail:
          'Confirms account identity with STS, reads global IAM once per account, and pages through EC2 security groups across enabled Regions. Failed reads are marked incomplete so missing data is never misread as a deletion.',
        evidence: 'src/clouddrift/aws.py · 7 read actions',
      },
      {
        id: 'baseline',
        step: '02',
        label: 'Approved baseline',
        sublabel: 'SQLite snapshot',
        accent: 'mint',
        detail:
          'Normalizes IAM policy JSON and security group rules before storing snapshots. You review and approve a baseline with a reason and timestamp; approving a new one retires the old version.',
        evidence: 'src/clouddrift/normalize.py · storage.py',
      },
      {
        id: 'diff',
        step: '03',
        label: 'Spot drift',
        sublabel: '11 rule families',
        accent: 'amber',
        detail:
          'Compares complete snapshots against the approved baseline using YAML-configurable rules for IAM and EC2 security groups. Temporary exemptions require a reason and expiry time.',
        evidence: 'src/clouddrift/rules.py · config/rules.yaml',
      },
      {
        id: 'trail',
        step: '04',
        label: 'Check CloudTrail',
        sublabel: 'Event History',
        accent: 'amber',
        detail:
          'Looks up matching management events in CloudTrail (global IAM in us-east-1, EC2 in the resource Region) and labels each match confirmed, ambiguous, or unknown instead of guessing.',
        evidence: 'src/clouddrift/trail.py',
      },
      {
        id: 'evidence',
        step: '05',
        label: 'Export & lab rollback',
        sublabel: 'SHA-256 report',
        accent: 'mint',
        detail:
          'Saves local or pseudonymized public JSON and Markdown reports with SHA-256 checksums. Rollbacks run only in an isolated test lab under a separate write profile with preview confirmation.',
        evidence: 'src/clouddrift/report.py · remediation.py',
      },
    ],
    problemParagraphs: [
      'A one-off cloud security scanner might flag an open port, even if your team meant to allow it temporarily. Terraform compares code against managed state, yet often misses quick manual edits made directly in the AWS Console.',
      'When an unexpected permission or firewall rule appears overnight, you want clear answers: what changed compared to the last approved snapshot, which CloudTrail event explains it, and a clean report you can share without leaking account IDs.',
    ],
    motivation:
      'I built CloudDrift to practice the work that happens after an alert — minimal AWS permissions, careful comparison logic, honest handling of delayed logs, and shareable audit reports.',
    contributionHeading: 'What I built',
    contributionItems: [
      'Built the full solo project: Python scanning and diff engine, Pydantic schemas, SQLite storage, CLI, loopback-only API, React/TypeScript web console, Terraform test lab, and automated tests.',
      'Published under the MIT License on GitHub with setup guides for Windows and Unix, a threat model, and runbook notes.',
    ],
    solutionParagraphs: [
      'CloudDrift keeps data collection separate from evaluation. Each observation records its account, Region, resource ID, and whether the read finished completely, so API throttling never triggers false “resource deleted” warnings.',
      'Both the command line and local browser interface call the same service layer and keep fixture/demo data completely separate from real AWS scans. Sample runs always show a visible DEMO / FIXTURE tag.',
    ],
    walkthrough: [
      {
        imageSrc: '/images/projects/clouddrift/cover.webp',
        imageAlt: 'CloudDrift Security Overview screen using DEMO/FIXTURE data showing counts and resource relationships.',
        heading: 'Security overview',
        text: 'Summarizes monitored resources, open drift findings, severity counts, and scan coverage across Global IAM and regional security groups using offline sample data.',
      },
      {
        imageSrc: '/images/projects/clouddrift/iam-policy-comparison.webp',
        imageAlt: 'CloudDrift IAM policy comparison highlighting an added inline Allow iam:ListRoles policy.',
        heading: 'Side-by-side IAM comparison',
        text: 'Highlights the exact added or changed policy lines next to the approved baseline so reviewers can read what changed without scanning raw JSON dumps.',
      },
      {
        imageSrc: '/images/projects/clouddrift/features.webp',
        imageAlt: 'CloudDrift CloudTrail Investigation screen displaying matched event details and timeline.',
        heading: 'CloudTrail investigation',
        text: 'Pairs each changed resource with matching CloudTrail management events, showing the reasons behind a match and whether attribution is confirmed or uncertain.',
      },
      {
        imageSrc: '/images/projects/clouddrift/evidence-center.webp',
        imageAlt: 'CloudDrift Evidence and Reports screen with JSON and Markdown export bundles and checksum verification.',
        heading: 'Evidence and reports',
        text: 'Generates local or pseudonymized JSON and Markdown bundles with SHA-256 manifests that reviewers can verify offline.',
      },
    ],
    stackGroups: [
      { group: 'Backend & CLI', tools: 'Python 3.11, Boto3, Pydantic', note: 'AWS collection, snapshot normalization, drift rules, and reporting.' },
      { group: 'Frontend', tools: 'React, TypeScript', note: 'Local web console served on loopback (127.0.0.1).' },
      { group: 'Database', tools: 'SQLite', note: 'Stores versioned snapshots, approved baselines, and scan metadata.' },
      { group: 'Cloud', tools: 'AWS (IAM, EC2, CloudTrail, STS), Terraform', note: 'Read-only scanning plus an isolated Terraform sandbox lab.' },
      { group: 'Testing', tools: 'pytest, Botocore Stubber, Playwright', note: 'Unit tests, stubbed AWS workflows, and multi-viewport UI checks.' },
    ],
    decisions: [
      {
        title: 'Compare against approved snapshots',
        decision: 'Version approved baselines in SQLite with a hash, operator name, reason, and timestamp.',
        tradeoff: 'Requires approving a baseline once before drift alerts start, cutting down noisy alerts dramatically.',
      },
      {
        title: 'Show uncertainty when logs lag behind',
        decision: 'Mark CloudTrail attribution as confirmed, ambiguous, or unknown instead of picking the closest event.',
        tradeoff: 'Some findings stay unattributed when logs are delayed, which avoids blaming the wrong user.',
      },
      {
        title: 'Keep the console local-only',
        decision: 'Bind the web console strictly to 127.0.0.1 with same-origin checks and keep lab writes on a separate CLI profile.',
        tradeoff: 'Designed for one reviewer at a time rather than a hosted multi-user service, keeping hosting free and attack surface small.',
      },
    ],
    securityNotes: [
      'Uses only 7 read-only permissions for scans: iam:GetAccountAuthorizationDetails, iam:GetPolicy, iam:GetPolicyVersion, ec2:DescribeRegions, ec2:DescribeSecurityGroups, ec2:DescribeSecurityGroupRules, and cloudtrail:LookupEvents.',
      'Checks STS caller identity on every segment and blocks custom SDK endpoint overrides.',
      'Public exports replace real account IDs, ARNs, and resource IDs with per-export pseudonyms and include a SHA-256 checksum manifest.',
      'This portfolio site has no live AWS access; the comparison demos on this page use redacted sample data.',
    ],
    verificationTitle: 'Testing and validation',
    verificationRows: [
      {
        category: 'Live read-only AWS scan (Dec 20, 2026)',
        scope: 'Global IAM + 17 Regions',
        result: '18/18 segments complete (3 roles, 1 user, 1 group, 4 policies, 21 security groups, 40 rules); follow-up scan reported 0 drift.',
        status: 'verified',
      },
      {
        category: 'Report integrity (Dec 20 & 24)',
        scope: 'Pseudonymized JSON & Markdown',
        result: '4 SHA-256 manifests verified; real account IDs, ARNs, and resource IDs confirmed absent from --public exports.',
        status: 'verified',
      },
      {
        category: 'Terraform test lab (Dec 24, 2026)',
        scope: '53/53 preflight checks · ap-south-1',
        result: 'Created 4 isolated resources with 0 unexpected updates; explicit deny-all permission boundary verified.',
        status: 'verified',
      },
      {
        category: 'Controlled IAM change drill (Dec 24, 2026)',
        scope: 'Approved PutRolePolicy on lab role',
        result: 'Detected CD-IAM-004 and matched the exact us-east-1 CloudTrail request ID while access remained denied by boundary.',
        status: 'verified',
      },
      {
        category: 'Offline simulation & UI suite',
        scope: 'Botocore Stubber + Playwright',
        result: '70 Python tests (86.36% coverage) and 7 Playwright tests across 11 routes and 7 viewport sizes.',
        status: 'simulation',
      },
      {
        category: 'Live security-group rollback drill',
        scope: 'Separate write profile',
        result: 'Not run live yet — rollback simulations run offline until an isolated write profile is configured.',
        status: 'pending',
      },
    ],
    limitations: [
      'Uses CloudTrail Event History (up to 90 days) rather than an organization-wide CloudTrail Lake.',
      'Reports observed configuration risk, not full effective permissions across SCPs, session policies, or VPC routing.',
      'Covers IAM and EC2 security groups only; S3 policies and real-time event streaming are outside current scope.',
    ],
    futureWork: [
      'Support scanning multiple scoped AWS accounts with per-account coverage summaries.',
      'Trigger targeted scans automatically from change events instead of manual runs.',
      'Add optional SIEM export formatting with explicit field-level redaction.',
    ],
  },

  'evara-rag': {
    slug: 'evara-rag',
    archTitle: 'How EVARA finds and checks answers',
    archCaption:
      'Documents are hashed to skip duplicates, split into overlapping passages, searched by both meaning and exact keywords, reranked, and checked against the source excerpts.',
    stages: [
      {
        id: 'ingest',
        step: '01',
        label: 'Read & index files',
        sublabel: '850 / 175 chars',
        accent: 'mint',
        detail:
          'Extracts text from PDF, DOCX, CSV, JSON, Markdown, HTML, and ZIP files. Uses MD5 hashes so unchanged files are not re-indexed, storing chunks and page numbers in ChromaDB.',
        evidence: 'backend/app/services/parser.py, chunker.py, indexer.py',
      },
      {
        id: 'shield',
        step: '02',
        label: 'Input check',
        sublabel: 'Pattern filter',
        accent: 'amber',
        detail:
          'Runs a lightweight regex check to flag common prompt-injection and jailbreak phrases before passing queries to search or the model.',
        evidence: 'backend/app/services/guardrails.py',
      },
      {
        id: 'hybrid',
        step: '03',
        label: 'Combined search',
        sublabel: 'Meaning + exact terms',
        accent: 'mint',
        detail:
          'Runs ChromaDB vector search alongside BM25 keyword search so both broad questions and exact tokens like CVE IDs or port numbers show up. Includes ±1 surrounding page so tables stay whole.',
        evidence: 'backend/app/services/retriever.py',
      },
      {
        id: 'rerank',
        step: '04',
        label: 'Rerank passages',
        sublabel: 'Top 8 excerpts',
        accent: 'mint',
        detail:
          'Removes duplicates, keeps total context under 6,000 characters, and reranks candidates with FlashRank so only the 8 most relevant passages reach Groq (Llama-3.3-70B).',
        evidence: 'backend/app/services/retriever.py · llm.py',
      },
      {
        id: 'audit',
        step: '05',
        label: 'Citation check',
        sublabel: '25% word overlap',
        accent: 'amber',
        detail:
          'Compares sentences in the reply against retrieved text using a 25% word-overlap threshold and warns if support looks thin. Falls back to showing raw source passages if the API fails.',
        evidence: 'backend/app/services/guardrails.py · frontend/src/App.tsx',
      },
    ],
    problemParagraphs: [
      'When you search through hundreds of PDF pages or security scan exports, pure meaning-based search often misses exact labels like CVE-2017-0144, port numbers, or hostnames.',
      'And when an AI assistant replies with smooth paragraphs and no page numbers, it takes just as long to double-check whether the answer actually came from your file.',
    ],
    motivation:
      'I built EVARA to make document search faster and easier to verify — pairing keyword matching with page citations and a structured mode for reading vulnerability reports.',
    contributionHeading: 'What I built',
    contributionItems: [
      'Built the entire solo project: FastAPI backend, ChromaDB + BM25 search, FlashRank reranker, incremental file indexing, input/output checks, and the React/TypeScript interface.',
      'Added inline [filename | Page N] citations, a Security Copilot layout, token usage display, and fallback to raw passages when the Groq API is unavailable.',
    ],
    solutionParagraphs: [
      'EVARA offers two working modes: normal document Q&A (summaries, timelines, comparisons) and Security Copilot mode (grouping answers by Asset, Severity, Finding, Evidence, and Recommendation).',
      'Keeping the retrieved context inside a 6,000-character budget helps replies stay quick, focused, and mindful of free-tier API limits.',
    ],
    walkthrough: [
      {
        imageSrc: '/images/projects/evara-rag/cover.webp',
        imageAlt: 'EVARA Security Copilot analyzing a sample vulnerability report with inline page citations.',
        heading: 'Security Copilot mode',
        text: 'Breaks down findings from a sample scan report with clear severity labels and inline [filename | Page N] links pointing back to the source page.',
      },
      {
        imageSrc: '/images/projects/evara-rag/dashboard.webp',
        imageAlt: 'EVARA normal document Q&A mode displaying indexed files and token usage.',
        heading: 'Normal document Q&A',
        text: 'Synthesizes answers across uploaded files while showing the indexed document list and per-query token cost.',
      },
      {
        imageSrc: '/images/projects/evara-rag/features.webp',
        imageAlt: 'EVARA empty workspace showing drag-and-drop uploader and starter prompt shortcuts.',
        heading: 'Upload workspace',
        text: 'Drag-and-drop uploader supporting PDF, DOCX, CSV, JSON, Markdown, HTML, and ZIP files, plus starter prompts for common reviews.',
      },
    ],
    stackGroups: [
      { group: 'Backend', tools: 'Python, FastAPI', note: 'File parsing, search pipeline, reranking, and API routes.' },
      { group: 'Frontend', tools: 'React, TypeScript', note: 'Dual-mode interface with light/dark theme and citation tags.' },
      { group: 'Database', tools: 'ChromaDB', note: 'Local persistent storage for document chunks and embeddings.' },
      { group: 'AI & Search', tools: 'Sentence-Transformers, BM25, FlashRank, Groq', note: 'Combines keyword and semantic search with fast hosted generation.' },
    ],
    decisions: [
      {
        title: 'Combine keyword search with vector search',
        decision: 'Pair all-MiniLM-L6-v2 embeddings with BM25 and include adjacent pages.',
        tradeoff: 'Does slightly more work per question than vector-only search, but catches exact CVE codes and keeps multi-page tables intact.',
      },
      {
        title: 'Skip unchanged files during indexing',
        decision: 'Check file MD5 hashes before re-embedding uploaded documents.',
        tradeoff: 'Saves time and compute on repeated uploads; SHA-256 would be better if tamper checking were needed.',
      },
      {
        title: 'Show raw excerpts on API outage',
        decision: 'After 3 failed retries, display the ranked source passages with page numbers instead of an empty error.',
        tradeoff: 'Not as concise as a written summary, yet still useful right away when the network or quota fails.',
      },
    ],
    securityNotes: [
      'API keys stay in a gitignored .env file; .env.example lists only empty key names.',
      'The regex input check and word-overlap check help catch obvious issues, but they are simple safeguards rather than guaranteed protection against all prompt injections or subtle AI mistakes.',
    ],
    verificationTitle: 'Current testing and behavior',
    verificationRows: [
      {
        category: 'Interactive dual-mode demo',
        scope: 'Local FastAPI + ChromaDB + React',
        result: 'Tested manually on a sample vulnerability scan report; inline [filename | Page N] citations shown in screenshots.',
        status: 'verified',
      },
      {
        category: 'Automated test suite',
        scope: 'pytest / search quality benchmarks',
        result: 'Not added to the repo yet — writing retrieval accuracy and guardrail tests is the top next step.',
        status: 'pending',
      },
      {
        category: 'API timeout fallback',
        scope: '3× retry backoff',
        result: 'Displays ranked source passages and an offline notice when Groq cannot be reached.',
        status: 'simulation',
      },
    ],
    limitations: [
      'No automated pytest or retrieval benchmark suite committed yet.',
      'The 25% word-overlap check catches missing wording, not subtle contradictions like flipped numbers or negations.',
      'Regex filtering catches common prompt-injection phrases only, not disguised instructions.',
      'First startup needs internet access to download the FlashRank reranking model.',
    ],
    futureWork: [
      'Add a pytest suite measuring search recall and checking guardrail behavior.',
      'Switch MD5 file tracking to SHA-256 and double-check exact numbers/CVE IDs against cited text.',
      'Add optional fully local Ollama mode for private documents.',
    ],
  },

  eventgenie: {
    slug: 'eventgenie',
    archTitle: 'How EventGenie plans safely on free APIs',
    archCaption:
      'Creative ideas come from the language model while budget totals and calendar dates are calculated strictly in Python. Free-tier rate limits fall back cleanly to backup providers.',
    stages: [
      {
        id: 'intake',
        step: '01',
        label: 'Clean input',
        sublabel: 'Pydantic v2',
        accent: 'mint',
        detail:
          'Collects event type (wedding, birthday, community), city, guest count, budget, date, style, and language. Strips control characters and enforces limits before building any prompt.',
        evidence: 'app/schemas.py · tests/test_security.py',
      },
      {
        id: 'router',
        step: '02',
        label: 'Cache & provider fallback',
        sublabel: 'Groq → Gemini → Ollama',
        accent: 'amber',
        detail:
          'Checks a local SQLite cache first. On new requests, tries Groq, then Gemini, then local Ollama, and finally a built-in sample plan if every API hits rate limits.',
        evidence: 'app/cache.py · app/llm/router.py',
      },
      {
        id: 'math',
        step: '03',
        label: 'Budget & date math',
        sublabel: 'Pure Python',
        accent: 'mint',
        detail:
          'Takes only suggested percentages and day offsets from the model, then computes exact rounding to 100.0% and clamps task deadlines safely between today and the event date.',
        evidence: 'app/tools/budget.py · scheduler.py',
      },
      {
        id: 'i18n',
        step: '04',
        label: 'Six-language checks',
        sublabel: 'Indic support (Beta)',
        accent: 'neutral',
        detail:
          'Supports English, Hindi, Kannada, Telugu, Tamil, and Marathi with automated key-parity tests and script/number checks on translated text.',
        evidence: 'app/i18n/ · app/tools/translate.py',
      },
      {
        id: 'ui',
        step: '05',
        label: 'Readable output',
        sublabel: 'Accessible tables',
        accent: 'mint',
        detail:
          'Displays budgets and timelines as clear tables with plain status tags (TODO, DOING, DONE) across desktop and phone screens.',
        evidence: 'app/main.py · Streamlit Cloud',
      },
    ],
    problemParagraphs: [
      'When you build a live planning app on free AI APIs, two things go wrong right away: providers throttle requests during demos, and models frequently return budgets adding up to 99.4% or schedule vendor deposits after the event date.',
      'EventGenie solves both by letting the AI handle creative suggestions while keeping all calculations, caching, and fallbacks in regular Python code.',
    ],
    motivation:
      'I built EventGenie for a hackathon to see if the careful checking habits from my security projects could make a live, multilingual consumer app genuinely dependable on free-tier hosting.',
    contributionHeading: 'What I built',
    contributionItems: [
      'Solo author across 57 commits: Streamlit interface, input schemas, multi-provider failover router, SQLite response cache, rate limiter, budget and date calculators, six-language dictionaries, CI setup, and live deployment.',
      'Wrote 182 automated tests covering input safety, provider failover, language parity, color contrast, and Hypothesis property tests.',
    ],
    solutionParagraphs: [
      'For every request, the model returns structured JSON with rough percentages and relative days before the event. Pure Python code reconciles rounding remainders and validates every date before showing the plan.',
      'Repeat requests read from a local SQLite cache in milliseconds, saving scarce free-tier calls. Visitors can also enter their own temporary API key in session memory.',
    ],
    walkthrough: [
      {
        imageSrc: '/images/projects/eventgenie/cover.webp',
        imageAlt: 'EventGenie home screen with planning options and quick overview.',
        heading: 'Landing screen',
        text: 'Introduces the six supported languages, three event categories, and four outputs per plan, with buttons to jump into a custom plan or view a sample.',
      },
      {
        imageSrc: '/images/projects/eventgenie/sample-plan.webp',
        imageAlt: 'EventGenie planner form alongside a wedding sample plan showing benchmark fallback and budget table.',
        heading: 'Planner and budget breakdown',
        text: 'Shows the event input form beside a generated sample plan. Even when the AI API key is unavailable or rate-limited, the fallback notice appears clearly and the budget table totals 100%.',
      },
      {
        imageSrc: '/images/projects/eventgenie/how-it-works.webp',
        imageAlt: 'EventGenie event type cards for wedding, birthday, and community planning plus How It Works steps.',
        heading: 'Event templates and steps',
        text: 'Lets visitors start from wedding, birthday, or community templates covering budget, timeline, vendor checklist, and ideas.',
      },
    ],
    stackGroups: [
      { group: 'Frontend', tools: 'Streamlit', note: 'Responsive planning interface deployed on Streamlit Community Cloud.' },
      { group: 'Backend', tools: 'Python 3.11+, Pydantic v2', note: 'Validation schemas, budget math, date clamping, and provider router.' },
      { group: 'Database', tools: 'SQLite', note: 'SHA-256 keyed response cache for fast repeat lookups.' },
      { group: 'AI Providers', tools: 'Groq, Google Gemini, Ollama', note: 'Automatic failover plus built-in fallback plan on rate limits.' },
      { group: 'Testing', tools: 'pytest, Hypothesis, GitHub Actions', note: '182 automated tests including 200+ property runs per math tool.' },
    ],
    decisions: [
      {
        title: 'Keep math out of the language model',
        decision: 'Handle all percentage rounding and date scheduling in pure Python tested with Hypothesis.',
        tradeoff: 'Requires a stricter JSON format, but eliminates 100%-sum errors and impossible deadlines.',
      },
      {
        title: 'Automatic multi-provider fallback',
        decision: 'Try Groq → Gemini → Ollama → built-in benchmark plan on rate limits or errors.',
        tradeoff: 'Fallback plans are less personalized, yet the app always returns a working plan.',
      },
      {
        title: 'Readable tables over decorative charts',
        decision: 'Use semantic tables and clear text labels (TODO, DOING, DONE) instead of color-only graphics.',
        tradeoff: 'Simpler visually, much easier to read on mobile and with screen readers.',
      },
    ],
    securityNotes: [
      'Optional user-supplied API keys stay strictly in temporary session memory and are never saved to disk or logs.',
      'Input tests check character stripping, length limits, delimiter escaping, and XSS protection.',
      'Production secrets live in Streamlit Cloud settings; the repo includes only an empty template file.',
    ],
    verificationTitle: 'Automated checks and deployment',
    verificationRows: [
      {
        category: 'pytest test suite',
        scope: '17 test files',
        result: '182 tests passing with 90% core coverage on GitHub Actions CI.',
        status: 'verified',
      },
      {
        category: 'Hypothesis property checks',
        scope: 'budget.py & scheduler.py',
        result: '200+ random runs per tool confirming totals equal 100.0% and dates stay valid.',
        status: 'verified',
      },
      {
        category: 'Language parity checks',
        scope: 'en, hi, kn, te, ta, mr',
        result: '7 key-parity tests and 19 script/number consistency tests.',
        status: 'verified',
      },
      {
        category: 'Contrast & mobile checks',
        scope: 'AppTest + 390px review',
        result: 'Core text pairings meet WCAG 2.1 AA contrast with 44px button targets.',
        status: 'verified',
      },
      {
        category: 'Live hosting',
        scope: 'Streamlit Community Cloud',
        result: 'Live public URL; free-tier apps sleep when idle and take a few seconds to wake up.',
        status: 'simulation',
      },
    ],
    limitations: [
      'Budget figures are general benchmark estimates for planning, not real vendor quotes.',
      'Indic translations keep numbers and dates accurate, though natural regional phrasing is still Beta.',
      'No real vendor booking or payment flow.',
    ],
    futureWork: [
      'Gather native-speaker feedback to polish Indic phrasing.',
      'Export plans directly to clean PDF and calendar (.ics) files.',
      'Track response times and outage patterns across free-tier providers.',
    ],
  },
};

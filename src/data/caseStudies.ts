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
  decisions: DecisionItem[];
  securityNotes: string[];
  verificationTitle: string;
  verificationRows: VerificationRow[];
  limitations: string[];
  futureWork: string[];
}

export const caseStudyDetails: Record<string, CaseStudyDetail> = {
  clouddrift: {
    slug: 'clouddrift',
    archTitle: 'CloudDrift end-to-end architecture',
    archCaption:
      'CLI and same-origin loopback console share one Python service layer and mode-specific SQLite store. AWS reads stay strictly read-only; lab writes require a separate profile.',
    stages: [
      {
        id: 'scan',
        step: '01',
        label: 'Read-only inventory',
        sublabel: 'STS · IAM · EC2',
        accent: 'mint',
        detail:
          'Verifies the caller account and partition with STS, disables custom SDK endpoint overrides, collects global IAM once per account, and paginates EC2 security groups across enabled Regions. Failed or inconsistent reads mark a segment incomplete so partial data never masquerades as deleted resources.',
        evidence: 'src/clouddrift/aws.py · config/scanner-policy.json (7 read actions)',
      },
      {
        id: 'baseline',
        step: '02',
        label: 'Normalize & baseline',
        sublabel: 'SQLite · rev hash',
        accent: 'mint',
        detail:
          'Normalizes IAM policy JSON and semantic security group rules before storing snapshots in SQLite. Operators draft, inspect, and explicitly approve a baseline bound to its snapshot hash, operator, reason, and timestamp. Approving a new revision deprecates the previous one.',
        evidence: 'src/clouddrift/normalize.py · src/clouddrift/storage.py',
      },
      {
        id: 'diff',
        step: '03',
        label: 'Drift detection',
        sublabel: '11 rule families',
        accent: 'amber',
        detail:
          'Compares complete, credential-compatible segments against the approved baseline and evaluates YAML-configurable rules (CD-IAM-001–007, CD-SG-001–003, CD-BASE-001). Expiring exemptions require a target ARN pattern, reason, and timezone-aware timestamp while keeping findings visible.',
        evidence: 'src/clouddrift/rules.py · config/rules.yaml',
      },
      {
        id: 'trail',
        step: '04',
        label: 'CloudTrail lookup',
        sublabel: 'Event History',
        accent: 'amber',
        detail:
          'Queries management Event History (global IAM in us-east-1; EC2 in the resource Region) with bounded lookback up to 90 days. Matches account, target, category, and timing, then records explicit confidence: confirmed, ambiguous, or unknown. Never fabricates an actor or timestamp.',
        evidence: 'src/clouddrift/trail.py · shared account/Region rate limiter',
      },
      {
        id: 'evidence',
        step: '05',
        label: 'Export & lab rollback',
        sublabel: 'SHA-256 manifest',
        accent: 'mint',
        detail:
          'Exports local or --public pseudonymized JSON and Markdown bundles accompanied by independently verifiable SHA-256 manifests. Optional isolated-lab rollbacks require a separate write profile, exact preview hash, fresh isolation read-back, and post-change independent verification.',
        evidence: 'src/clouddrift/report.py · src/clouddrift/remediation.py',
      },
    ],
    problemParagraphs: [
      'A point-in-time cloud posture scanner flags broad IAM policies or open security group rules, but produces noisy alerts when an exception was actually approved. Terraform compares declared HCL against managed state, yet misses console edits or resources created outside Terraform.',
      'When an unexpected rule appears overnight, a morning reviewer needs three concrete answers: what exact field differs from the approved baseline, which AWS management events could explain it (and whether attribution is certain or ambiguous), and a tamper-evident bundle to attach to the review decision.',
    ],
    motivation:
      'I built CloudDrift to practice the defensive engineering discipline that comes after detection — least-privilege AWS collection, deterministic normalization, honest handling of delayed audit logs, and verifiable evidence exports.',
    contributionHeading: 'My contribution',
    contributionItems: [
      'Sole author and architect of the Python engine, Pydantic models, SQLite persistence layer, CLI, loopback API (console.py), React/TypeScript web console, Terraform isolated lab, and test suites.',
      'Published under the MIT License on GitHub with Windows and Unix setup docs, threat model, runbook, and verification records.',
    ],
    solutionParagraphs: [
      'CloudDrift separates data collection from judgment. Every scan keys observations by partition, account, resource type, Region, and stable AWS ID, persisting raw completeness metadata per segment. Comparing only complete, compatible segments eliminates false “resource deleted” findings after throttling or permission errors.',
      'The CLI and local React console share the exact same Python application service and mode-specific SQLite stores (fixture vs live). Demo fixture runs always carry a persistent DEMO / FIXTURE label and never touch AWS credentials.',
    ],
    decisions: [
      {
        title: 'Approved baselines instead of stateless rule alerts',
        decision: 'Version every approved snapshot in SQLite with hash, operator, reason, and schema version.',
        tradeoff: 'Requires an initial human review step to approve a baseline, in exchange for far cleaner drift signals and traceable approval history.',
      },
      {
        title: 'Preserve uncertainty in CloudTrail attribution',
        decision: 'Model event correlation explicitly as confirmed, ambiguous, or unknown instead of picking the nearest timestamp.',
        tradeoff: 'Some findings stay unattributed when Event History is delayed or lacks matching records, which is safer than blaming the wrong session.',
      },
      {
        title: 'Loopback-only HTTP console & separate write profile',
        decision: 'Bind the UI to 127.0.0.1 with same-origin checks, a custom console header, and bounded JSON; keep live writes gated to a CLI-only remediator identity.',
        tradeoff: 'Single-operator local workflow rather than multi-user SaaS, removing server hosting costs and shrinking the attack surface dramatically.',
      },
    ],
    securityNotes: [
      '7-action read-only scanner policy: iam:GetAccountAuthorizationDetails, iam:GetPolicy, iam:GetPolicyVersion, ec2:DescribeRegions, ec2:DescribeSecurityGroups, ec2:DescribeSecurityGroupRules, and cloudtrail:LookupEvents.',
      'STS caller identity verified per segment; custom endpoint overrides disabled to prevent redirection attacks.',
      'Reports exported with --public replace AWS account IDs, caller ARNs, and resource IDs with per-export pseudonyms and attach a SHA-256 manifest.',
      'Redacted Gitleaks scans verified zero secrets across visible commits; npm audit reported zero advisories for the React console tree.',
      'No AWS account identifiers, live tokens, or write operations are connected to this portfolio site.',
    ],
    verificationTitle: 'Verified results (live read-only vs. controlled lab vs. offline tests)',
    verificationRows: [
      {
        category: 'Live read-only AWS scan (Dec 20, 2026)',
        scope: 'Global IAM + 17 enabled EC2 Regions (18/18 segments complete)',
        result: '3 roles, 1 user, 1 group, 4 customer policies, 21 SGs / 40 rules; 21 CloudTrail lookups; 0 drift on follow-up scan; SQLite integrity_check ok',
        status: 'verified',
      },
      {
        category: 'Evidence export integrity (Dec 20 & 24)',
        scope: 'Pseudonymized JSON & Markdown bundles',
        result: '4 SHA-256 manifests verified; real account ID, caller ARN, and resource IDs confirmed absent from --public reports',
        status: 'verified',
      },
      {
        category: 'Controlled Terraform lab (Dec 24, 2026)',
        scope: '53/53 preflight checks · isolated ap-south-1 sandbox',
        result: '4 adds, 0 updates, 0 deletes; deny-only trust + explicit deny-all permissions boundary verified independently',
        status: 'verified',
      },
      {
        category: 'Live IAM drill (Dec 24, 2026)',
        scope: 'Approved PutRolePolicy on isolated lab role',
        result: 'Detected CD-IAM-004 with exact us-east-1 CloudTrail attribution matching write request ID; effective access stayed denied',
        status: 'verified',
      },
      {
        category: 'Offline simulation & rollback suite',
        scope: 'Botocore Stubber + fixture workflow + Playwright',
        result: '70 Python tests (86.36% coverage), 7 Playwright tests across 11 routes × 7 viewports, axe checks on overview & mobile Findings',
        status: 'simulation',
      },
      {
        category: 'Live SG drill & live rollback',
        scope: 'Approval-gated lab execution',
        result: 'Separate remediator profile not configured yet; live execution and cleanup remain approval-gated',
        status: 'pending',
      },
    ],
    limitations: [
      'Uses CloudTrail management Event History with up to a 90-day lookback, not an organization-wide CloudTrail lake.',
      'Reports observed configuration risk — cannot compute full effective IAM permissions (session policies, SCPs, resource policies) or live VPC network reachability.',
      'Scope covers IAM and EC2 security groups; S3 policies, real-time EventBridge streaming, and multi-account collection are out of scope.',
      'One Pillow transitive advisory lacked a fixed PyPI release at audit time (CloudDrift does not evaluate ImageMath expressions).',
    ],
    futureWork: [
      'Multi-account scoped collection with per-account coverage reporting.',
      'Event-triggered targeted scans with deduplication and periodic reconciliation.',
      'Optional SIEM export format with explicit field-level redaction controls.',
    ],
  },

  pipelineguard: {
    slug: 'pipelineguard',
    archTitle: 'PipelineGuard CI/CD gate architecture',
    archCaption:
      'PipelineGuard combines three independent scanning modules with a FastAPI ingestion backend and the Gatehouse React console. My confirmed module is Stage 01 (security/workflow/).',
    stages: [
      {
        id: 'wf',
        step: '01',
        label: 'Workflow engine (My module)',
        sublabel: 'PG-WF-001–023',
        accent: 'mint',
        detail:
          'Parses GitHub Actions YAML, reusable workflows, and composite actions using a strict yaml.SafeLoader wrapper with size, depth, node-count, and alias-bomb defenses. Runs 6 detectors across 23 CWE-mapped rules plus 2 parser/detector guard rules (900/901).',
        evidence: 'security/workflow/ · Member 1 module (383 tests; 98.41% cov in PROGRESS.md)',
      },
      {
        id: 'sec',
        step: '02',
        label: 'Secrets policy (Team)',
        sublabel: 'Gitleaks wrapper',
        accent: 'neutral',
        detail:
          'Team scope wrapping Gitleaks rules with fail-closed severity mapping (private keys, AWS tokens, GitHub PATs, API keys). Raw secret bytes are masked before telemetry leaves the runner.',
        evidence: 'security/secrets/ · Team scope',
      },
      {
        id: 'art',
        step: '03',
        label: 'Artifact integrity (Team)',
        sublabel: 'SHA-256 verify',
        accent: 'neutral',
        detail:
          'Team scope performing chunked constant-time (hmac.compare_digest) SHA-256 verification against trusted external digests to detect tampered build outputs.',
        evidence: 'security/artifacts/ · Team scope',
      },
      {
        id: 'api',
        step: '04',
        label: 'Scoring & API ingestion',
        sublabel: 'SARIF · FastAPI',
        accent: 'amber',
        detail:
          'My workflow module computes a deterministic 0–100 risk score (grade A–F), 64-character SHA-256 event fingerprints, OASIS SARIF 2.1.0, JSON, and sanitized text reports. Team integration adapters send normalized events to FastAPI + SQLite/PostgreSQL with an immutable audit log.',
        evidence: 'security/workflow/risk.py, reporter.py · backend/app/',
      },
      {
        id: 'ui',
        step: '05',
        label: 'Gatehouse console',
        sublabel: 'React 19 · Vite 8',
        accent: 'mint',
        detail:
          'Pairs a public browser YAML playground with an authenticated triage console (ranked findings queue, evidence drawer, artifact verifier, audit trail). Jeevan also contributed motion, reduced-motion, and Firefox 159 axe accessibility fixes.',
        evidence: 'dashboard/ · v1.1.0 release (team capstone)',
      },
    ],
    problemParagraphs: [
      'Teams often treat a green CI badge as proof of build safety. In practice, a workflow can finish successfully while interpolating untrusted issue text into shell commands, checking out fork pull requests under pull_request_target, requesting write-all permissions, or referencing mutable action tags.',
      'Beyond the YAML itself, leaked credentials in repositories and modified build artifacts create adjacent supply-chain gaps. PipelineGuard brings workflow inspection, secret scanning, and artifact verification into one evidence-first triage pipeline.',
    ],
    motivation:
      'For our 3-person capstone, I owned the static workflow security module because CI/CD YAML is an executable attack surface disguised as configuration — and parsing untrusted YAML safely is a classic real-world defensive engineering problem.',
    contributionHeading: 'Confirmed contribution (Member 1, team of 3)',
    contributionItems: [
      'Engineered security/workflow/: strict yaml.SafeLoader parser with DoS limits, line-accurate AST mapping, and symlink/path-traversal defenses.',
      'Built 6 detector families (injection, permissions, commands, network, modification/persistence, supply chain) implementing 23 rules (PG-WF-001–023) plus system guard rules PG-WF-900/901.',
      'Implemented deterministic risk scoring (0–100, grade A–F), 64-char SHA-256 event fingerprints, and OASIS SARIF 2.1.0, JSON, and ANSI/bidi-sanitized text reporters.',
      'Authored hostile-input tests, Hypothesis fuzzing, ReDoS timing audits, 16 benign + 12 evasion regression workflows, mutation sanity checks, and the SHA-pinned self-dogfood CI workflow.',
      'Git history also shows Gatehouse v2 frontend motion, reduced-motion, and cross-browser accessibility commits by jeevanL16.',
    ],
    teamScopeItems: [
      'Secrets detection wrapper (security/secrets/, Gitleaks policy and masking)',
      'Artifact integrity verification (security/artifacts/, chunked SHA-256 and optional Cosign/SLSA checks)',
      'FastAPI backend, Argon2id authentication, RBAC/alerting integrations, PostgreSQL migrations, and deployment manifests',
      'CycloneDX SBOM release packaging (v1.1.0) — collaborative scope with hmvishwasballari-design (13 commits) and Saikiranr27 (7 commits)',
    ],
    solutionParagraphs: [
      'Every workflow finding follows a strict schema (pipelineguard-event.schema.json) containing rule ID, severity, CWE mapping, file, line number, BLOCK/WARN action, suppression status, and deterministic SHA-256 fingerprint. That contract lets downstream policy checks, deduplication, and SARIF upload operate without fragile string parsing.',
      'Because hostile YAML files can attack the scanner itself, the parser enforces size, nesting depth, node-count, and alias-expansion budgets before running any detector, and regexes are audited against 50,000-character backtracking inputs.',
    ],
    decisions: [
      {
        title: 'Strict yaml.SafeLoader + resource budgets',
        decision: 'Reject unsafe tags, alias bombs, deep nesting, oversized files, and symlink escapes before detection runs.',
        tradeoff: 'Highly unusual or giant generated workflows emit PG-WF-900 instead of being silently skipped or crashing the CI runner.',
      },
      {
        title: 'Separate env: assignment from shell interpolation',
        decision: 'Flag ${{ github.event.* }} directly inside run: or github-script while treating indirect env: passing as safe.',
        tradeoff: 'Slightly more AST context tracking required, cutting false positives sharply across the 16 benign reference workflows.',
      },
      {
        title: 'Deterministic offline analysis over LLM guesswork',
        decision: 'Keep rule evaluation, risk scores, and fingerprints 100% deterministic in pure Python.',
        tradeoff: 'Cannot reason about arbitrary external script bodies, which we document openly in docs/limitations.md.',
      },
    ],
    securityNotes: [
      'Outputs sanitized against ANSI escape sequences, OSC sequences, and Unicode bidirectional control characters in terminal text mode.',
      'Self-dogfood workflow .github/workflows/pipelineguard-ci.yml uses top-level permissions: contents: read and pins every GitHub Action to a 40-character commit SHA.',
      'Public repository intentionally holds its open-source license pending co-author agreement (commit 546961c), so this portfolio notes “no license attached yet” rather than assuming MIT.',
      'Vulnerable workflow fixtures under labs/ and dummy secret samples exist solely for scanner regression tests.',
    ],
    verificationTitle: 'Workflow engine & release verification',
    verificationRows: [
      {
        category: 'Workflow unit, lab & E2E tests',
        scope: 'security/workflow/ (benign, evasion, hostile, CLI, API)',
        result: '383 tests passing (README & résumé). PROGRESS.md Phase 6 Step 11 recorded 362/362 passing at 98.41% coverage with -W error.',
        status: 'verified',
      },
      {
        category: 'Static quality & supply chain',
        scope: 'scripts/check.ps1 unified gate',
        result: 'ruff (incl. C901 <= 10), mypy --strict (48 files), bandit, and pip-audit all reported 0 issues',
        status: 'verified',
      },
      {
        category: 'Fuzzing, ReDoS & mutation checks',
        scope: 'Hypothesis + regex audit + 5 manual mutations',
        result: 'Crash-free fuzzing; every compiled regex <= 0.15s on 50k inputs; 5/5 subsystem mutations caught by tests',
        status: 'verified',
      },
      {
        category: 'Schema & dogfood CI',
        scope: 'OASIS SARIF 2.1.0 + repo workflows',
        result: 'Offline JSON Schema validation passed; dogfood scan of repo workflows reported 0 findings',
        status: 'verified',
      },
      {
        category: 'Optional advanced modules',
        scope: 'KMS/JIT/RBAC/multi-CI runtime adapters',
        result: 'Documented as OFF by default or partial/library-only inside docs/blueprint_status.md',
        status: 'pending',
      },
    ],
    limitations: [
      'Static analysis inspects workflow YAML and composite actions, not the runtime source code of remote third-party actions.',
      'Multi-file taint tracking across arbitrary external shell scripts is outside the current deterministic engine scope.',
      'License file is intentionally pending co-author agreement across the 3-person team.',
    ],
    futureWork: [
      'Expand rule parity and shared test fixtures across GitLab CI, CircleCI, and Tekton adapters.',
      'Add incremental baseline diff views inside PR comments using the existing SHA-256 fingerprint contract.',
      'Complete co-author license decision for public reuse.',
    ],
  },

  'evara-rag': {
    slug: 'evara-rag',
    archTitle: 'EVARA-RAG hybrid retrieval & guardrail pipeline',
    archCaption:
      'Every uploaded document passes MD5 deduplication and semantic chunking before parallel dense + BM25 search, cross-encoder reranking, and lexical grounding checks.',
    stages: [
      {
        id: 'ingest',
        step: '01',
        label: 'Parse & MD5 index',
        sublabel: '850 / 175 chunks',
        accent: 'mint',
        detail:
          'Parses PDF, DOCX, CSV, JSON, Markdown, HTML, and ZIP inputs. Computes MD5 file hashes so unchanged documents skip redundant re-indexing, allowing page-level incremental inserts, updates, and atomic deletes inside persistent ChromaDB.',
        evidence: 'backend/app/services/parser.py, chunker.py, indexer.py',
      },
      {
        id: 'shield',
        step: '02',
        label: 'Input Shield',
        sublabel: 'Regex filter',
        accent: 'amber',
        detail:
          'Applies a first-layer regex filter blocking common jailbreak phrases, prompt injection attempts, and SQL/shell override patterns before queries touch retrieval or LLM inference.',
        evidence: 'backend/app/services/guardrails.py',
      },
      {
        id: 'hybrid',
        step: '03',
        label: 'Hybrid search + expand',
        sublabel: 'Dense + BM25',
        accent: 'mint',
        detail:
          'Combines ChromaDB cosine similarity (all-MiniLM-L6-v2, top-20) with sparse BM25 exact keyword matching so both semantic questions and exact CVE/port identifiers surface. Expands top hits by ±1 adjacent page to preserve surrounding context.',
        evidence: 'backend/app/services/retriever.py',
      },
      {
        id: 'rerank',
        step: '04',
        label: 'Compress & rerank',
        sublabel: 'FlashRank top-8',
        accent: 'mint',
        detail:
          'Deduplicates candidates, trims to a 6,000-character context budget, and reranks with FlashRank (ms-marco-MiniLM-L-12-v2) cross-encoder to pass only the top 8 chunks to Groq Llama-3.3-70B.',
        evidence: 'backend/app/services/retriever.py · llm.py',
      },
      {
        id: 'audit',
        step: '05',
        label: 'Output Auditor',
        sublabel: '>= 25% overlap',
        accent: 'amber',
        detail:
          'Checks sentence-level lexical token overlap against the raw retrieved chunks (minimum 25% threshold) and displays a visible warning banner when statements lack overlap. On full API failure, degrades gracefully to cited raw chunks.',
        evidence: 'backend/app/services/guardrails.py · frontend/src/App.tsx',
      },
    ],
    problemParagraphs: [
      'Security analysts and engineers routinely query long PDFs, exports, and scan reports containing exact identifiers such as CVE-2017-0144, port numbers, or configuration keys. Pure vector similarity search frequently ranks topically close paragraphs above the exact match.',
      'A second problem appears at generation time: when an LLM answers smoothly without citing where a fact came from, reviewers cannot tell supported findings from model priors.',
    ],
    motivation:
      'I built EVARA-RAG to explore how dual-mode retrieval (normal synthesis vs. structured security copilot) and lightweight deterministic guardrails can make document Q&A more inspectable.',
    contributionHeading: 'My contribution',
    contributionItems: [
      'Sole author of the FastAPI backend, ChromaDB + BM25 hybrid retriever, FlashRank reranker, MD5 incremental indexer, Input Shield / Output Auditor guardrails, and React/TypeScript dual-theme interface.',
      'Added inline [filename | Page N] source citation mapping and offline raw-chunk degradation when the LLM API times out or hits rate limits.',
    ],
    solutionParagraphs: [
      'EVARA switches between two explicit output modes: Normal RAG (summaries, timelines, comparative analysis) and Security Copilot (enforcing Asset → Severity → Finding → Evidence → Recommendation formatting tied strictly to retrieved chunks).',
      'To keep latency and API credit spend bounded, the retriever deduplicates and compresses chunks inside a 6,000-character budget before inference and tracks per-query token cost in the UI.',
    ],
    decisions: [
      {
        title: 'Hybrid retrieval + ±1 page expansion',
        decision: 'Pair dense all-MiniLM-L6-v2 embeddings with sparse BM25 and adjacent-page fetch.',
        tradeoff: 'Higher retrieval compute per query than single-pass vector lookup, repaid by catching exact CVE/port tokens and avoiding truncated tables.',
      },
      {
        title: 'MD5 incremental indexing',
        decision: 'Track document hashes so unchanged files are skipped on re-upload.',
        tradeoff: 'MD5 is used purely for non-cryptographic deduplication here; SHA-256 would be preferred if tamper detection were added.',
      },
      {
        title: 'Graceful offline chunk fallback',
        decision: 'On 3 failed Tenacity retries, return the ranked raw source chunks with page numbers and scores.',
        tradeoff: 'Less polished than synthesized prose during an outage, yet far better than an empty error box or guessed answer.',
      },
    ],
    securityNotes: [
      'API keys (GROQ_API_KEY) load from gitignored .env; .env.example provides safe template keys.',
      'Note on honesty: Regex-based Input Shield and lexical token-overlap checks reduce casual prompt-injection and ungrounded text risk, but cannot guarantee “zero hallucination” against paraphrased fabrication or adversarial injections.',
    ],
    verificationTitle: 'Implementation & current verification status',
    verificationRows: [
      {
        category: 'Dual-mode RAG & citations',
        scope: 'Local FastAPI + ChromaDB + React demo',
        result: 'Verified interactively with sample vulnerability scan report; inline [filename | Page N] citations shown in demo capture',
        status: 'verified',
      },
      {
        category: 'Automated test suite',
        scope: 'pytest / evaluation benchmarks',
        result: 'Not yet present in repository — adding retrieval recall@k and guardrail regression tests is the top next step',
        status: 'pending',
      },
      {
        category: 'External LLM resilience',
        scope: 'Tenacity 3× exponential backoff',
        result: 'Falls back to displaying raw ranked chunks and offline banner when Groq API is unavailable',
        status: 'simulation',
      },
    ],
    limitations: [
      'No automated unit or RAG evaluation test suite is committed to the repository yet.',
      'The 25% token-overlap Output Auditor checks lexical grounding only — a sentence can share keywords while reversing a negation or number.',
      'Regex Input Shield filters known patterns but is not a replacement for strict privilege separation or semantic prompt-injection defense.',
      'First run requires internet access to download the FlashRank ms-marco-MiniLM-L-12-v2 model weights.',
    ],
    futureWork: [
      'Build a pytest + retrieval benchmark suite (precision@k, MRR, and adversarial injection cases).',
      'Upgrade MD5 change detection to SHA-256 and add numeric/CVE exact-claim verification against cited chunks.',
      'Add optional fully local Ollama inference alongside Groq for private internal reports.',
    ],
  },

  eventgenie: {
    slug: 'eventgenie',
    archTitle: 'EventGenie failover & deterministic verification flow',
    archCaption:
      'Non-deterministic LLM ideation stays isolated from budget arithmetic and date clamping. Free-tier rate limits cascade cleanly across providers to a deterministic benchmark fallback.',
    stages: [
      {
        id: 'intake',
        step: '01',
        label: 'Validated intake',
        sublabel: 'Pydantic v2',
        accent: 'mint',
        detail:
          'Captures event type (wedding, birthday, community), city, guest count, budget, date, vibe, and preferred language (6 languages). Sanitizes control characters, XML delimiters, and field bounds before any prompt construction.',
        evidence: 'app/schemas.py · tests/test_security.py',
      },
      {
        id: 'router',
        step: '02',
        label: 'Cache & LLM router',
        sublabel: 'Groq → Gemini → Ollama',
        accent: 'amber',
        detail:
          'Checks a SHA-256 keyed SQLite response cache and sliding-window rate limiter first. Cache misses cascade through Groq, Google Gemini, local Ollama, and finally a deterministic benchmark template on HTTP 429 or outage.',
        evidence: 'app/cache.py · app/ratelimit.py · app/llm/router.py',
      },
      {
        id: 'math',
        step: '03',
        label: 'Deterministic tools',
        sublabel: 'Budget + dates',
        accent: 'mint',
        detail:
          'Receives only proposed category percentages and day offsets from the model. Pure Python reconciles exact penny rounding to 100.0% and clamps backward-scheduled task dates to valid ranges between today and the event date.',
        evidence: 'app/tools/budget.py · app/tools/scheduler.py',
      },
      {
        id: 'i18n',
        step: '04',
        label: 'Indic translation checks',
        sublabel: '6 languages (Beta)',
        accent: 'neutral',
        detail:
          'Supports English, Hindi, Kannada, Telugu, Tamil, and Marathi with full dictionary key-parity tests and Unicode script-ratio + numeric/date invariance checks on translated outputs.',
        evidence: 'app/i18n/ · app/tools/translate.py',
      },
      {
        id: 'ui',
        step: '05',
        label: 'Accessible UI output',
        sublabel: 'WCAG AA tables',
        accent: 'mint',
        detail:
          'Renders semantic data tables and explicit text status labels (TODO / DOING / DONE, Verified / Mismatch, Caution:) across desktop and 390px mobile viewports.',
        evidence: 'app/main.py · tests/test_accessibility.py · live Streamlit Cloud',
      },
    ],
    problemParagraphs: [
      'Shipping a live GenAI hackathon app on $0 free-tier APIs introduces two immediate failure modes: cloud rate limits break live demos, and LLMs routinely produce budget categories that sum to 99.4% or schedule vendor deposits after the wedding date.',
      'EventGenie keeps the user-facing experience dependable by isolating creative suggestions from arithmetic, caching repeat requests in SQLite, and guaranteeing a working fallback even if every cloud provider returns 429.',
    ],
    motivation:
      'I built EventGenie to apply the same deterministic-verification mindset from my security tooling to a live, multilingual consumer web app under real free-tier constraints.',
    contributionHeading: 'My contribution',
    contributionItems: [
      'Sole author across 57 commits: Streamlit UI, Pydantic v2 schemas, multi-provider LLMRouter, SHA-256 SQLite cache, rate limiter, deterministic budget/scheduler tools, 6-language dictionaries, CI workflow, and live deployment.',
      'Wrote 182 automated tests covering traceability, security sanitization, failover routing, i18n parity, WCAG AA contrast, and Hypothesis property tests.',
    ],
    solutionParagraphs: [
      'When a user submits a plan request, the model proposes raw percentages and task day-offsets wrapped in structured JSON. Pure Python tools reconcile exact rounding remainders and clamp milestones into valid calendar dates before Pydantic validates the final EventPlan.',
      'Repeat queries hit a local SHA-256 SQLite cache in under 10ms, protecting scarce free-tier quotas. Users can also supply a session-only API key (BYOK) held strictly in browser memory.',
    ],
    decisions: [
      {
        title: 'Never trust LLM arithmetic',
        decision: 'Move all percentage reconciliation and calendar math into pure Python verified with Hypothesis.',
        tradeoff: 'Requires a tighter JSON contract and a 2-stage repair loop, eliminating silent 100%-sum drift and impossible dates.',
      },
      {
        title: 'Cascading free-tier failover + benchmark fallback',
        decision: 'Try Groq → Gemini → Ollama → deterministic benchmark plan automatically on 429/5xx errors.',
        tradeoff: 'Fallback plans are generic rather than deeply personalized, yet keep the live app functional during quota exhaustion.',
      },
      {
        title: 'Semantic tables & explicit text status markers',
        decision: 'Render budgets and schedules in st.dataframe with text tags (TODO, DOING, DONE) instead of color-only charts.',
        tradeoff: 'Less visually flashy than decorative pie charts, significantly stronger for screen readers and keyboard navigation.',
      },
    ],
    securityNotes: [
      'Session-only BYOK keys stay in memory and are never written to disk or logs.',
      'Dedicated tests/test_security.py checks control-character stripping, length limits, prompt-injection XML delimiters, and XSS escaping.',
      'Public deployment uses Streamlit Community Cloud secrets templates (.streamlit/secrets.toml.example) with zero committed credentials.',
    ],
    verificationTitle: 'Automated testing & accessibility verification',
    verificationRows: [
      {
        category: 'Full pytest suite',
        scope: '17 test modules across pipeline, router, schemas, UI',
        result: '182 tests passing · 90% core coverage · GitHub Actions CI configured',
        status: 'verified',
      },
      {
        category: 'Hypothesis property tests',
        scope: 'budget.py & scheduler.py invariants',
        result: '200+ generated runs per tool verifying exact 100.0% sum and valid chronological dates',
        status: 'verified',
      },
      {
        category: 'i18n & translation invariance',
        scope: 'en, hi, kn, te, ta, mr',
        result: '7 key-parity tests + 19 structural invariance & Unicode script-ratio tests',
        status: 'verified',
      },
      {
        category: 'Accessibility & responsive checks',
        scope: 'Contrast matrix + AppTest + 390px manual check',
        result: 'All core UI pairings documented at WCAG 2.1 AA (>= 4.5:1); 44px button targets',
        status: 'verified',
      },
      {
        category: 'Live deployment',
        scope: 'Streamlit Community Cloud free tier',
        result: 'Public URL deployed; free-tier container may sleep when idle and take a few seconds to wake',
        status: 'simulation',
      },
    ],
    limitations: [
      'All budget figures are statistical benchmark estimates for planning guidance, not contractual vendor quotes.',
      'Indic translations (hi, kn, te, ta, mr) preserve numbers and dates reliably but regional phrasing remains Beta.',
      'Free-tier provider quotas fluctuate unpredictably; heavy traffic falls back to deterministic benchmark plans.',
      'No real vendor booking or payment execution.',
    ],
    futureWork: [
      'Add native human review for Indic translation phrasing evaluations.',
      'Export verified plans to clean printable PDF and ICS calendar files.',
      'Track historical live uptime and latency benchmarks across free-tier LLM providers.',
    ],
  },
};

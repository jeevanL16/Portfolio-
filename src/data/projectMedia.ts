export interface ProjectScreenshot {
  src: string;
  alt: string;
  caption: string;
  badge: string;
  isPlaceholder?: boolean;
}

export interface ProjectMediaSet {
  cover: ProjectScreenshot;
  gallery: ProjectScreenshot[];
  browserLabel: string;
  isPlaceholderCover?: boolean;
}

export const projectMedia: Record<string, ProjectMediaSet> = {
  pipelineguard: {
    browserLabel: 'PipelineGuard · Gatehouse Console',
    cover: {
      src: '/images/projects/pipelineguard/cover.webp',
      alt: 'PipelineGuard Gatehouse dark overview console showing synthetic repositories pipe-vuln-repo and pipe-clean-repo with PG-WF-001 finding.',
      caption: 'Overview console — synthetic fixture repositories highlighting PG-WF-001 critical workflow injection.',
      badge: 'Real capture · Synthetic fixture',
    },
    gallery: [
      {
        src: '/images/projects/pipelineguard/cover.webp',
        alt: 'PipelineGuard Gatehouse overview console showing open findings, pipeline gates, and top rules.',
        caption: 'Overview — ranked attention queue and pipeline pass/block status.',
        badge: 'Synthetic fixture',
      },
      {
        src: '/images/projects/pipelineguard/dashboard.webp',
        alt: 'PipelineGuard Findings table listing severity, risk score, pipeline source, and status filters.',
        caption: 'Findings — filterable triage table across workflow, secret, and artifact detections.',
        badge: 'Synthetic fixture',
      },
      {
        src: '/images/projects/pipelineguard/features.webp',
        alt: 'PipelineGuard Workflows rule catalog listing PG-WF-001 through PG-WF-008 mapped to CWEs and remediation steps.',
        caption: 'Workflows rule catalog — CWE-mapped rules (PG-WF-001–023) with remediation guidance.',
        badge: 'Synthetic fixture',
      },
      {
        src: '/images/projects/pipelineguard/architecture.webp',
        alt: 'PipelineGuard 6-gate architecture diagram from Sources, Parse, Detect, Score, Record, to Act.',
        caption: 'Architecture reference — Sources, Parse, Detect, Score, Record, and Act gates.',
        badge: 'Project architecture',
      },
    ],
  },
  clouddrift: {
    browserLabel: 'CloudDrift · Security Console',
    cover: {
      src: '/images/projects/clouddrift/cover.webp',
      alt: 'CloudDrift Security Overview console displaying DEMO/FIXTURE badge, observed resource relationships map, and severity counts.',
      caption: 'Security Overview — offline fixture scan showing monitored resources, drift count, and coverage.',
      badge: 'Real capture · DEMO / FIXTURE',
    },
    gallery: [
      {
        src: '/images/projects/clouddrift/cover.webp',
        alt: 'CloudDrift Security Overview with resource relationship map and finding severity breakdown.',
        caption: 'Security Overview — monitored inventory, open findings, and segment coverage.',
        badge: 'DEMO / FIXTURE',
      },
      {
        src: '/images/projects/clouddrift/dashboard.webp',
        alt: 'CloudDrift side-by-side baseline comparison showing an unexpected IPv6 SSH ingress rule.',
        caption: 'Configuration Drift — side-by-side approved baseline vs. observed diff with redacted fields.',
        badge: 'DEMO / FIXTURE',
      },
      {
        src: '/images/projects/clouddrift/features.webp',
        alt: 'CloudDrift CloudTrail Investigation screen matching AuthorizeSecurityGroupIngress event and lifecycle timeline.',
        caption: 'CloudTrail Investigation — correlated event details, matching reasons, and confidence.',
        badge: 'DEMO / FIXTURE',
      },
      {
        src: '/images/projects/clouddrift/architecture.webp',
        alt: 'CloudDrift Resource Map showing observed topology across Global IAM and eu-west-2 security group.',
        caption: 'Resource Map — observed topology linking IAM policies, security groups, and VPC context.',
        badge: 'DEMO / FIXTURE',
      },
    ],
  },
  'evara-rag': {
    browserLabel: 'EVARA-RAG · Security Copilot',
    cover: {
      src: '/images/projects/evara-rag/cover.webp',
      alt: 'EVARA-RAG Security Copilot workspace analyzing a sample vulnerability scan report with inline page citations.',
      caption: 'Security Copilot mode — analyzing a sample vulnerability report with inline [filename | Page N] citations.',
      badge: 'Real capture · Local demo',
    },
    gallery: [
      {
        src: '/images/projects/evara-rag/cover.webp',
        alt: 'EVARA-RAG Security Copilot workspace analyzing sample vulnerability scan findings.',
        caption: 'Security Copilot mode — structured asset-centric findings with inline page citations.',
        badge: 'Local demo',
      },
      {
        src: '/images/projects/evara-rag/dashboard.webp',
        alt: 'EVARA-RAG Normal Mode active document synthesis workspace showing indexed records and API credit ledger.',
        caption: 'Normal RAG mode — multi-document indexing, timeline synthesis, and token budget ledger.',
        badge: 'Local demo',
      },
      {
        src: '/images/projects/evara-rag/features.webp',
        alt: 'EVARA-RAG empty workspace showing drag-and-drop file indexer and prompt blueprint shortcuts.',
        caption: 'Document workspace — drag-and-drop uploader and reusable prompt blueprints.',
        badge: 'Local demo',
      },
    ],
  },
  eventgenie: {
    browserLabel: 'EventGenie · Screenshot Pending',
    isPlaceholderCover: true,
    cover: {
      src: '/images/projects/eventgenie/cover.webp',
      alt: 'Development placeholder for EventGenie — real screenshot not yet captured because the public repository has no PNG/WebP screenshots and the live Streamlit Cloud container timed out waking up.',
      caption: 'Development placeholder (1280×800) — replace with real EventGenie captures once available.',
      badge: 'Placeholder · Screenshot needed',
      isPlaceholder: true,
    },
    gallery: [
      {
        src: '/images/projects/eventgenie/cover.webp',
        alt: 'EventGenie placeholder listing required screenshot filenames cover.webp, dashboard.webp, and features.webp.',
        caption: 'Development placeholder — supply real captures at public/images/projects/eventgenie/.',
        badge: 'Placeholder',
        isPlaceholder: true,
      },
    ],
  },
};

export const missingProjectScreenshots = [
  {
    project: 'EventGenie',
    reason: 'No PNG/WebP screenshots exist in jeevanL16/eventgenie, and the live Streamlit Cloud free-tier app timed out waking up during automated capture.',
    files: [
      'public/images/projects/eventgenie/cover.webp (1280×800, 16:10)',
      'public/images/projects/eventgenie/dashboard.webp (1280×800, 16:10)',
      'public/images/projects/eventgenie/features.webp (1280×800, 16:10)',
      'public/images/projects/eventgenie/architecture.webp (1280×800, 16:10, optional)',
    ],
  },
  {
    project: 'EVARA-RAG (optional upgrade)',
    reason: 'Three real local captures exist and are already integrated; an optional fourth diagram image is not present in the repo.',
    files: ['public/images/projects/evara-rag/architecture.webp (1280×800, 16:10, optional)'],
  },
];

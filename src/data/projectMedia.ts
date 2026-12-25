export interface ProjectScreenshot {
  src: string;
  alt: string;
  caption: string;
  badge?: string;
}

export interface ProjectMediaSet {
  cover: ProjectScreenshot;
  gallery: ProjectScreenshot[];
  browserLabel: string;
}

export const projectMedia: Record<string, ProjectMediaSet> = {
  pipelineguard: {
    browserLabel: 'PipelineGuard — Gatehouse',
    cover: {
      src: '/images/projects/pipelineguard/cover.webp',
      alt: 'PipelineGuard overview screen displaying sample repositories pipe-vuln-repo and pipe-clean-repo with a critical workflow finding.',
      caption: 'Overview screen using sample repositories, highlighting a critical workflow finding (PG-WF-001).',
    },
    gallery: [
      {
        src: '/images/projects/pipelineguard/cover.webp',
        alt: 'PipelineGuard overview console showing open findings, pipeline status, and top rules.',
        caption: 'Overview — open findings, pass/block checks, and priority queue (sample data).',
      },
      {
        src: '/images/projects/pipelineguard/dashboard.webp',
        alt: 'PipelineGuard findings triage table with severity, risk score, source module, and filters.',
        caption: 'Findings table — filterable review across workflow, secret, and artifact checks (sample data).',
      },
      {
        src: '/images/projects/pipelineguard/incidents.webp',
        alt: 'PipelineGuard active high-severity incidents view showing critical and high alerts.',
        caption: 'Incidents view — active high-severity alerts awaiting sign-off (sample data).',
      },
      {
        src: '/images/projects/pipelineguard/features.webp',
        alt: 'PipelineGuard workflow rule catalog listing PG-WF-001 through PG-WF-008 with CWEs and fix guidance.',
        caption: 'Workflow rules — CWE-mapped rules (PG-WF-001–023) with remediation steps.',
      },
      {
        src: '/images/projects/pipelineguard/architecture.webp',
        alt: 'PipelineGuard pipeline architecture diagram showing Sources, Parse, Detect, Score, Record, and Act.',
        caption: 'Six-stage pipeline diagram from repository sources through reporting and gates.',
      },
    ],
  },
  clouddrift: {
    browserLabel: 'CloudDrift — Console',
    cover: {
      src: '/images/projects/clouddrift/cover.webp',
      alt: 'CloudDrift security overview screen with offline sample data showing resource relationships and severity breakdown.',
      caption: 'Security overview — offline sample scan showing monitored inventory, drift count, and coverage.',
    },
    gallery: [
      {
        src: '/images/projects/clouddrift/cover.webp',
        alt: 'CloudDrift security overview with resource map and severity counts.',
        caption: 'Security overview — resource inventory, open findings, and scan coverage (sample data).',
      },
      {
        src: '/images/projects/clouddrift/dashboard.webp',
        alt: 'CloudDrift side-by-side security group comparison highlighting an unexpected SSH rule.',
        caption: 'Configuration drift — side-by-side approved baseline versus observed security group rule.',
      },
      {
        src: '/images/projects/clouddrift/iam-policy-comparison.webp',
        alt: 'CloudDrift IAM policy comparison showing an added inline Allow iam:ListRoles policy.',
        caption: 'IAM policy diff — highlights the exact added inline policy lines next to the baseline.',
      },
      {
        src: '/images/projects/clouddrift/features.webp',
        alt: 'CloudDrift CloudTrail investigation screen matching an AuthorizeSecurityGroupIngress event.',
        caption: 'CloudTrail investigation — correlated management event details and confidence level.',
      },
      {
        src: '/images/projects/clouddrift/evidence-center.webp',
        alt: 'CloudDrift evidence and reports screen with JSON and Markdown export options.',
        caption: 'Evidence and reports — downloadable JSON/Markdown bundles with checksum verification.',
      },
      {
        src: '/images/projects/clouddrift/architecture.webp',
        alt: 'CloudDrift resource map showing relationships across Global IAM and an EC2 security group.',
        caption: 'Resource map — topology connecting Global IAM policies and regional security groups.',
      },
    ],
  },
  'evara-rag': {
    browserLabel: 'EVARA — Security Copilot',
    cover: {
      src: '/images/projects/evara-rag/cover.webp',
      alt: 'EVARA Security Copilot mode answering questions from a sample vulnerability scan report with inline page citations.',
      caption: 'Security Copilot mode — structured findings from a sample scan report with inline page numbers.',
    },
    gallery: [
      {
        src: '/images/projects/evara-rag/cover.webp',
        alt: 'EVARA Security Copilot workspace analyzing a sample vulnerability report.',
        caption: 'Security Copilot — asset, severity, finding, and evidence with page references.',
      },
      {
        src: '/images/projects/evara-rag/dashboard.webp',
        alt: 'EVARA normal document Q&A mode showing indexed files and token usage.',
        caption: 'Document Q&A mode — multi-file synthesis, indexed list, and token usage tracker.',
      },
      {
        src: '/images/projects/evara-rag/features.webp',
        alt: 'EVARA upload workspace showing drag-and-drop file input and starter prompts.',
        caption: 'Upload workspace — drag-and-drop indexing and quick prompt shortcuts.',
      },
    ],
  },
  eventgenie: {
    browserLabel: 'EventGenie — Live App',
    cover: {
      src: '/images/projects/eventgenie/cover.webp',
      alt: 'EventGenie landing screen displaying Plan Your Perfect Event with AI, language count, and planning buttons.',
      caption: 'Landing screen from the deployed Streamlit app supporting six languages and three event types.',
    },
    gallery: [
      {
        src: '/images/projects/eventgenie/cover.webp',
        alt: 'EventGenie landing page with Start Planning and See a sample plan buttons.',
        caption: 'Home screen — entry points to build a custom plan or open a sample event.',
      },
      {
        src: '/images/projects/eventgenie/sample-plan.webp',
        alt: 'EventGenie planner form and sample wedding budget breakdown showing Benchmark Fallback active.',
        caption: 'Planner and sample plan — budget breakdown table showing the benchmark fallback working gracefully.',
      },
      {
        src: '/images/projects/eventgenie/how-it-works.webp',
        alt: 'EventGenie event type cards and three-step How It Works overview.',
        caption: 'Event types and workflow — wedding, birthday, and community event starters.',
      },
    ],
  },
};

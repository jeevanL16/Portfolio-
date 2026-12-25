---
slug: pipelineguard
order: 2
indexLabel: "02"
title: PipelineGuard
shortTag: Team capstone · GitHub Actions · CI/CD security
category: Security
featuredTier: flagship
summary: A build can pass while a workflow still has a security issue. Our team built PipelineGuard to review workflow files, flag exposed secrets and check whether build artifacts have changed.
openingQuestion: How do you catch an unsafe GitHub Actions workflow before a green check merges it?
projectType: Collaborative capstone · Team of 3
role: Member 1 — GitHub Actions workflow security module
teamNote: Built with two teammates (hmvishwasballari-design and Saikiranr27). Secrets policy, artifact verification, backend API, RBAC, alerting, and CycloneDX SBOM release packaging are team scope; jeevanL16 also contributed Gatehouse motion and accessibility updates.
timeframe: Sep – Dec 2026
stack:
  - Python 3.11+
  - PyYAML
  - GitHub Actions
  - FastAPI
  - React 19 & TypeScript
  - Docker
  - PostgreSQL
repoUrl: https://github.com/jeevanL16/pipelineguard
repoLabel: jeevanL16/pipelineguard
liveUrl: null
homeVisual: pipelineguard
ctaLabel: Explore PipelineGuard
highlights:
  - Strict yaml.SafeLoader parser with file-size, nesting, node-count, and alias-bomb limits
  - 6 detectors covering 23 workflow rules (PG-WF-001–023) plus 2 system rules (900/901) mapped to CWEs
  - Deterministic risk scoring (0–100, grade A–F) and 64-character SHA-256 event fingerprints
  - OASIS SARIF 2.1.0 schema-validated output, JSON, and ANSI/bidi-sanitized text reporters
keyFacts:
  - label: Workflow module tests
    value: 383 passing
    note: README & résumé; PROGRESS.md Phase 6 Step 11 recorded 362/362 at 98.41% coverage
  - label: Detection surface
    value: 23 + 2 rules
    note: Injection, permissions, commands, network, persistence, supply chain
  - label: Static & fuzz gates
    value: 0 issues
    note: ruff, mypy --strict, bandit, pip-audit, ReDoS <= 0.15s, 5/5 mutations killed
  - label: Repository contributors
    value: 3 authors
    note: 169 commits (jeevanL16) · 13 and 7 commits by teammates
evidenceLinkTargets:
  architecture: true
  workflowEngine: true
  verification: true
seoTitle: PipelineGuard Case Study | Jeevan L
seoDescription: Inside Jeevan L's GitHub Actions static workflow security engine inside PipelineGuard, a 3-person CI/CD security capstone.
---

A green build check only proves that a pipeline finished without crashing. It does not check whether a step interpolates untrusted issue text into a shell block, runs `pull_request_target` on fork code, pins actions to mutable tags, or leaves secrets exposed in logs.

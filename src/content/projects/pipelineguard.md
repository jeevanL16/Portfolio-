---
slug: pipelineguard
order: 1
indexLabel: "01"
title: PipelineGuard
shortTag: Finding security issues before software is released.
category: Security
featuredTier: flagship
summary: A successful build doesn't always mean the code is safe. Our team built PipelineGuard to identify security issues in CI/CD pipelines, including risky workflow configurations, exposed secrets and unexpected changes to build files.
openingQuestion: A green checkmark only says the build finished — not that it was safe.
projectType: Team capstone · 3 contributors
role: Built the GitHub Actions workflow analysis module
teamNote: Built with two teammates (hmvishwasballari-design and Saikiranr27). Secret scanning, artifact integrity checks, the FastAPI backend, alerting, and CycloneDX SBOM packaging are team work; I built the GitHub Actions workflow analyzer and contributed frontend motion and accessibility updates.
timeframe: Sep – Dec 2026
stack:
  - Python
  - PyYAML
  - GitHub Actions
  - FastAPI
  - React & TypeScript
repoUrl: https://github.com/jeevanL16/pipelineguard
repoLabel: jeevanL16/pipelineguard
liveUrl: null
homeVisual: pipelineguard
ctaLabel: View project
highlights:
  - Parses GitHub Actions YAML safely with size, depth, node-count, and alias limits
  - Checks 23 workflow security rules across injection, permissions, commands, network, persistence, and supply chain
  - Produces repeatable 0–100 risk scores, event fingerprints, and SARIF, JSON, and plain-text reports
keyFacts:
  - label: Workflow tests
    value: 383 passing
    note: Unit, lab, CLI, and integration tests covering the workflow module (98.41% recorded at Phase 6)
  - label: Rules covered
    value: 23 + 2 guards
    note: Covers injection, permissions, commands, network, persistence, and supply chain risks
  - label: Static checks
    value: 0 issues
    note: Clean runs across ruff, mypy --strict, bandit, and pip-audit
  - label: Team size
    value: 3 contributors
    note: 169 commits from jeevanL16 alongside 2 teammates
evidenceLinkTargets:
  architecture: true
  workflowEngine: true
  verification: true
seoTitle: PipelineGuard — Jeevan L
seoDescription: How our 3-person team built PipelineGuard to catch risky GitHub Actions workflows, leaked secrets, and altered build files before release.
---

When a pull request turns green, most teams assume it is safe to merge. In reality, a workflow file can finish with zero errors while quietly passing untrusted issue text into a shell command, checking out untrusted fork code with elevated privileges, or leaving secrets accessible to third-party actions.

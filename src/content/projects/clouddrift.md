---
slug: clouddrift
order: 2
indexLabel: "02"
title: CloudDrift
shortTag: Keeping track of unexpected changes in AWS.
category: Security
featuredTier: flagship
summary: AWS permissions and security rules can change over time, making it difficult to keep track of what was originally approved. I built CloudDrift to spot these changes and help investigate when and how they happened.
openingQuestion: When a firewall or permission rule changes overnight, what actually changed?
projectType: Solo project · MIT License
role: Designed and built the entire tool
timeframe: Dec 2026
stack:
  - Python
  - Boto3
  - SQLite
  - React & TypeScript
  - Terraform
repoUrl: https://github.com/jeevanL16/CloudDrift
repoLabel: jeevanL16/CloudDrift
liveUrl: null
homeVisual: clouddrift
ctaLabel: View project
highlights:
  - Saves approved snapshots (baselines) of AWS IAM policies and EC2 security groups in SQLite
  - Scans using only 7 read-only AWS permissions so normal checks cannot modify your account
  - Pulls matching CloudTrail events and marks whether attribution is confirmed, ambiguous, or unknown
  - Exports pseudonymized JSON and Markdown reports with SHA-256 checksums
keyFacts:
  - label: Read-only AWS scan
    value: 17 Regions + IAM
    note: All 18 segments completed cleanly across 21 security groups and 40 rules (Dec 20, 2026)
  - label: Isolated lab checks
    value: 53 / 53 passed
    note: Terraform sandbox created 4 resources cleanly with zero unexpected updates (Dec 24, 2026)
  - label: Automated tests
    value: 70 Python · 7 E2E
    note: 86.36% backend coverage plus Playwright checks across desktop and mobile views
  - label: Scan permissions
    value: 7 read actions
    note: No write access required to collect inventory or investigate changes
evidenceLinkTargets:
  architecture: true
  investigation: true
  verification: true
seoTitle: CloudDrift — Jeevan L
seoDescription: How CloudDrift tracks unexpected changes in AWS IAM and EC2 security groups against approved snapshots and checks CloudTrail history.
---

In cloud environments, people often make quick console edits to debug an outage and forget to undo them. Configuration drift simply means the live AWS setting no longer matches the version a team originally reviewed and approved.

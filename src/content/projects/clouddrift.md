---
slug: clouddrift
order: 1
indexLabel: "01"
title: CloudDrift
shortTag: AWS security · Python · SQLite
category: Security
featuredTier: flagship
summary: Which AWS permissions changed since the last review? CloudDrift compares IAM policies and security group rules with an approved baseline, then brings related CloudTrail events into the investigation.
openingQuestion: If a rule changes overnight, what does a reviewer need to know in the morning?
projectType: Original solo project · MIT License
role: Sole author & architect
timeframe: Dec 2026
stack:
  - Python 3.11
  - Boto3
  - Pydantic
  - SQLite
  - YAML
  - React & TypeScript
  - Terraform (HCL)
repoUrl: https://github.com/jeevanL16/CloudDrift
repoLabel: jeevanL16/CloudDrift
liveUrl: null
homeVisual: clouddrift
ctaLabel: Read the CloudDrift case study
highlights:
  - Versioned approved baselines for global IAM and regional EC2 security groups
  - 7-action least-privilege read-only scanner policy with STS identity checks
  - CloudTrail Event History correlation with explicit confirmed, ambiguous, or unknown confidence
  - Pseudonymized JSON and Markdown exports verified by SHA-256 manifests
keyFacts:
  - label: Read-only live AWS scan
    value: 17 Regions + IAM
    note: 18/18 segments complete, 21 security groups, 40 rules (Dec 20, 2026)
  - label: Controlled lab preflight
    value: 53 / 53 checks
    note: Isolated Terraform lab, 4 adds / 0 updates / 0 deletes (Dec 24, 2026)
  - label: Local automated suite
    value: 70 Python · 7 E2E
    note: 86.36% coverage + 11 routes at 7 viewports in Playwright
  - label: Scanner policy surface
    value: 7 read actions
    note: No write permissions needed to scan, baseline, or investigate
evidenceLinkTargets:
  architecture: true
  investigation: true
  verification: true
seoTitle: CloudDrift Case Study | Jeevan L
seoDescription: How CloudDrift detects AWS IAM and EC2 security group drift against approved baselines, correlates CloudTrail events, and exports SHA-256 verified evidence.
---

A point-in-time cloud scanner tells you a rule looks wide; Terraform tells you whether managed resources match your HCL files. Neither tool cleanly answers the operational question after an out-of-band console change: **what changed since a human approved the configuration, and what evidence explains it?**

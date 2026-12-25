---
slug: evara-rag
order: 3
indexLabel: "03"
title: EVARA-RAG
shortTag: Hybrid RAG · FastAPI · AI guardrails
category: AI & RAG
featuredTier: selected
summary: Vector search alone misses exact identifiers like CVE numbers and port labels in large security reports. EVARA pairs dense ChromaDB search and BM25 with cross-encoder reranking and grounding checks.
openingQuestion: How do you keep document Q&A tied to exact source pages without losing exact security terms?
projectType: Original solo project
role: Sole author
timeframe: Jun 2026
stack:
  - Python
  - FastAPI
  - ChromaDB
  - BM25
  - FlashRank
  - Sentence-Transformers
  - Groq
  - React & TypeScript
repoUrl: https://github.com/jeevanL16/EVARA-RAG
repoLabel: jeevanL16/EVARA-RAG
liveUrl: null
homeVisual: evara
ctaLabel: Read the EVARA-RAG case study
highlights:
  - "Dual modes: general document synthesis and structured security report analysis"
  - "Hybrid dense-vector (ChromaDB) plus sparse BM25 retrieval with ±1 page context expansion"
  - "MD5-hash incremental indexing skips unchanged pages and files on re-upload"
  - "Input Shield regex filtering and Output Auditor sentence overlap checks (minimum 25%)"
keyFacts:
  - label: Chunking strategy
    value: 850 / 175
    note: 850-character semantic chunks with 175-character overlap
  - label: Reranking budget
    value: Top 8 chunks
    note: FlashRank cross-encoder after 6,000-char context compression
  - label: Grounding check
    value: ">= 25% overlap"
    note: Lexical token-overlap flag in Output Auditor, not a semantic proof
  - label: Failure degradation
    value: Raw chunks
    note: Tenacity 3× retry backoff falls back to cited source chunks offline
evidenceLinkTargets:
  architecture: true
  verification: true
seoTitle: EVARA-RAG Case Study | Jeevan L
seoDescription: Hybrid dense and BM25 retrieval with FlashRank reranking, MD5 incremental indexing, and grounding checks built for technical and security documents.
---

Dense semantic embeddings excel at paraphrased questions, yet they regularly miss exact tokens that matter most in technical audits — specific CVE IDs, port numbers, hostnames, or policy names. Sending unverified output straight to a reader adds another risk: confident claims that never appeared in the source report.

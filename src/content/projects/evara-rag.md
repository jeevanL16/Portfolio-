---
slug: evara-rag
order: 3
indexLabel: "03"
title: EVARA
shortTag: Finding answers inside thousands of document pages.
category: AI & RAG
featuredTier: selected
summary: Searching through large documents for a specific answer can take a lot of time. EVARA lets users ask questions about their documents and pulls up relevant passages with page numbers so every answer is easy to check.
openingQuestion: How do you quickly check exact details in long reports without guessing?
projectType: Solo project
role: Designed and built backend and interface
timeframe: Jun 2026
stack:
  - Python
  - FastAPI
  - ChromaDB
  - Groq
  - React & TypeScript
repoUrl: https://github.com/jeevanL16/EVARA-RAG
repoLabel: jeevanL16/EVARA-RAG
liveUrl: null
homeVisual: evara
ctaLabel: View project
highlights:
  - Combines meaning-based search and exact keyword matching so technical IDs like CVE numbers are not missed
  - Expands matching snippets with adjacent pages so tables and footnotes stay intact
  - Shows inline [filename | Page N] references next to answers and warns when overlap with source text is low
keyFacts:
  - label: Document slicing
    value: 850 / 175 chars
    note: Splits long files into overlapping passages so ideas are not cut in half
  - label: Context passed to AI
    value: Top 8 passages
    note: Reranked for relevance inside a 6,000-character limit to stay focused and fast
  - label: Answer check
    value: 25% word overlap
    note: Flags replies whose wording drifts too far from the cited passages
  - label: Offline fallback
    value: Raw passages
    note: Shows ranked source excerpts with page numbers when the AI API cannot be reached
evidenceLinkTargets:
  architecture: true
  verification: true
seoTitle: EVARA — Jeevan L
seoDescription: Document question-and-answer app combining keyword and meaning-based search with page citations and a structured security report mode.
---

Long PDF exports and scan reports are tedious to read line by line, especially when you are looking for one specific CVE number, port, or configuration key. Standard AI chat tools often give smooth summaries without showing which page a fact came from.

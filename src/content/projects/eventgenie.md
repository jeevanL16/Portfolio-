---
slug: eventgenie
order: 4
indexLabel: "04"
title: EventGenie
shortTag: GenAI failover · Hypothesis · Live web app
category: AI & RAG
featuredTier: selected
summary: A live multilingual planning app that separates creative LLM ideation from deterministic budget and schedule math, backed by multi-provider failover, SHA-256 SQLite caching, and 182 automated tests.
openingQuestion: How do you ship a reliable LLM web app on free-tier APIs without trusting the model with arithmetic?
projectType: Original solo hackathon build
role: Sole author
timeframe: Oct – Nov 2026
stack:
  - Python 3.11+
  - Streamlit
  - Pydantic v2
  - SQLite
  - Groq
  - Google Gemini
  - Ollama
  - Hypothesis
repoUrl: https://github.com/jeevanL16/eventgenie
repoLabel: jeevanL16/eventgenie
liveUrl: https://eventgenie-wmmqmbsrg82sl7nacr8az3.streamlit.app/
liveLabel: Open live Streamlit app
homeVisual: eventgenie
ctaLabel: Read the EventGenie case study
highlights:
  - Multi-provider cascade (Groq → Gemini → Ollama → deterministic benchmark fallback)
  - Exact penny-rounding budget reconciliation and clamped backward date scheduling in pure Python
  - SHA-256 keyed SQLite response cache and sliding-window rate limiting
  - Six supported languages (English, Hindi, Kannada, Telugu, Tamil, Marathi) with key-parity tests
keyFacts:
  - label: Automated tests
    value: 182 passing
    note: 90% core coverage with CI verification workflow
  - label: Property testing
    value: 200+ runs / tool
    note: Hypothesis invariants for exact 100.0% sum and valid date bounds
  - label: Localization
    value: 6 languages
    note: Indic translation pipeline marked Beta with script-ratio checks
  - label: Accessibility
    value: WCAG AA checks
    note: Contrast matrix and semantic table outputs tested automatically
evidenceLinkTargets:
  architecture: true
  verification: true
seoTitle: EventGenie Case Study | Jeevan L
seoDescription: Engineering EventGenie with multi-provider LLM failover, deterministic budget and date tools, SQLite caching, and 182 automated tests.
---

Free-tier LLM APIs rate-limit unexpectedly, and language models routinely make small rounding errors in budgets or emit task dates past the deadline. EventGenie treats the model as an untrusted proposal engine and hands every number and calendar date to deterministic, property-tested Python tools.

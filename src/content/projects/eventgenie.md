---
slug: eventgenie
order: 4
indexLabel: "04"
title: EventGenie
shortTag: Making event planning a little easier.
category: AI & RAG
featuredTier: selected
summary: EventGenie helps users plan events by organising budgets, schedules and planning details in one place. I built it to support six languages and keep practical tasks like budget math accurate even when free AI APIs hit rate limits.
openingQuestion: How do you build a helpful planning app when AI models make math mistakes?
projectType: Solo hackathon project
role: Designed, built, tested, and deployed
timeframe: Oct – Nov 2026
stack:
  - Python
  - Streamlit
  - SQLite
  - Groq & Gemini
  - Hypothesis
repoUrl: https://github.com/jeevanL16/eventgenie
repoLabel: jeevanL16/eventgenie
liveUrl: https://eventgenie-wmmqmbsrg82sl7nacr8az3.streamlit.app/
liveLabel: Open live app
homeVisual: eventgenie
ctaLabel: View project
highlights:
  - Separates creative suggestions from exact budget rounding and calendar date math in Python
  - Falls back across Groq, Gemini, local Ollama, and built-in benchmark plans when rate limits happen
  - Caches repeat queries locally in SQLite and supports English, Hindi, Kannada, Telugu, Tamil, and Marathi
keyFacts:
  - label: Automated tests
    value: 182 passing
    note: 90% core code coverage running on GitHub Actions
  - label: Property tests
    value: 200+ runs / tool
    note: Hypothesis verifies budget totals always add up to 100% and dates stay before the event
  - label: Languages
    value: 6 supported
    note: English plus Hindi, Kannada, Telugu, Tamil, and Marathi (regional phrasing marked Beta)
  - label: Accessibility
    value: WCAG AA checks
    note: Semantic tables and readable text tags tested automatically
evidenceLinkTargets:
  architecture: true
  verification: true
seoTitle: EventGenie — Jeevan L
seoDescription: Multilingual event planning web app built with Python, Streamlit, SQLite caching, multi-provider AI fallback, and 182 automated tests.
---

AI assistants are good at brainstorming themes and vendor ideas, but they often make rounding errors in budgets or schedule tasks after the event date itself. Free-tier APIs also hit rate limits right when someone tries to use the app.

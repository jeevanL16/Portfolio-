# SECURITY.md — Defensive Architecture & Threat Notes

This document summarizes the actual security controls implemented in this static Astro portfolio, what is delegated to Netlify Forms, and known limitations. No website is guaranteed attack-proof.

---

## 1. Architecture & Attack Surface

- **Pure static output (`dist/`):** No database, no SQL/NoSQL layer, no authentication sessions, no file-upload handler, no shell/command execution, and no server-side URL fetcher. Risks such as SQL injection, NoSQL injection, IDOR, broken access control, command injection, SSRF, and path traversal do not have a reachable application surface in the deployed site.
- **No exposed secrets:** Zero API keys, SMTP passwords, private tokens, or environment secrets exist in client code or `dist/`. Only an optional public build-time `SITE_URL` variable is used (documented in `.env.example`).
- **Third-party scripts:** Zero analytics, advertising trackers, or external font/script CDNs. Fonts are self-hosted WOFF2 via `@fontsource-variable`.

---

## 2. HTTP Security Headers (`dist/_headers`)

On every `npm run build`, [scripts/generate-headers.mjs](scripts/generate-headers.mjs) scans every HTML file in `dist/`, hashes all executable inline `<script>` blocks (excluding `type="application/ld+json"`), and writes `dist/_headers` with:

- **`Content-Security-Policy`:**
  - `default-src 'self'`
  - `script-src 'self' 'sha256-...'` (exact build-time SHA-256 hashes — **zero `'unsafe-inline'`** and **zero `'unsafe-eval'`**)
  - `style-src 'self' 'unsafe-inline'` (currently required for Astro inline scoped styles and dynamic `style` attributes such as `view-transition-name` and animation variables)
  - `img-src 'self' data:`
  - `font-src 'self'`
  - `media-src 'self'`
  - `connect-src 'self'`
  - `frame-src 'none'`
  - `frame-ancestors 'none'`
  - `form-action 'self'`
  - `object-src 'none'`
  - `base-uri 'self'`
- **`Strict-Transport-Security`:** `max-age=31536000; includeSubDomains`
- **`X-Content-Type-Options`:** `nosniff`
- **`X-Frame-Options`:** `DENY` (clickjacking defense alongside `frame-ancestors 'none'`)
- **`Referrer-Policy`:** `strict-origin-when-cross-origin`
- **`Permissions-Policy`:** `camera=(), microphone=(), geolocation=(), interest-cohort=(), payment=(), usb=()`
- **`Cross-Origin-Opener-Policy`:** `same-origin`
- **`Cross-Origin-Resource-Policy`:** `same-origin`

Verified locally under Playwright serving the exact generated `dist/_headers`: **0 CSP violations** across all routes, cinematic intro playback, theme switching, GlowCursor, Balatro WebGL, ClientRouter navigation, and contact form submission.

Route-specific cache policy: hashed `/_astro/*` assets use `immutable` (`max-age=31536000`); unversioned `/videos/*` serves `Content-Type: video/mp4`, `Accept-Ranges: bytes`, and `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` (intentionally not `immutable` so future video updates propagate within 24 hours).

---

## 3. OWASP-Relevant Controls

- **XSS & Content Injection:**
  - All dynamic UI feedback (contact form errors, status banner, copy-email status, gallery captions, search results) uses `textContent` or safe DOM creation (`document.createElement`), never raw `innerHTML` with user input.
  - Inline JSON-LD in `BaseLayout.astro` escapes `<` as `\u003c`.
  - Contact form rejects `<` and `>` inside single-line name and organisation fields and relies on strict SHA-256 `script-src` CSP as defense-in-depth.
- **Contact Form Abuse, Email Header Injection & CSRF:**
  - Client validates length limits (`name`: 2–80 chars Unicode-safe, `email`: ≤254 chars RFC-style check, `organization`: ≤120 chars, `message`: 10–2000 chars), strips ASCII control characters (`\0`, `\r`, `\n` on single-line inputs), enforces an exact `Set` allowlist for `reason`, caps encoded payload at `16 KB`, prevents duplicate submissions (in-flight lock + 30s identical-payload cooldown), enforces a `1.2s` minimum interaction time, includes a hidden `bot-field` honeypot, uses `credentials: 'same-origin'` + `redirect: 'follow'` guarded by a same-origin URL check and `connect-src 'self'` CSP, rejects non-`2xx`/non-HTML/home-page fallback HTML echoing `data-contact-form` or `data-netlify=`, and displays success **only** when the response contains the dedicated `/message-sent/` marker (`data-contact-success-page="true"`).
  - Fixed recipient is configured server-side in Netlify Forms notifications — visitors cannot choose arbitrary recipients or SMTP headers.
  - **What is delegated to Netlify Forms:** Server-side persistence, Akismet spam filtering, server-side rate limiting, recipient routing, reply-to email handling, and CSRF/origin enforcement are managed by Netlify's platform (client-side validation alone is never treated as a security boundary).
- **External Links & Open Redirects:**
  - External links use fixed verified URLs with `target="_blank" rel="noopener noreferrer"`.
  - No query-parameter redirect handler exists anywhere in the app.
- **Privacy & Sensitive Data:**
  - Public `dist/` contains **0 PDFs**, **0 source maps**, **0 `.env` files**, **0 phone numbers**, **0 internal markdown audits**, and **0 secrets**.
  - Screenshots were reviewed to confirm zero live credentials or private AWS account identifiers.
  - The `/resume/` web edition omits personal phone numbers and home address.
  - Below the contact form, visitors are informed their details are only used to reply and are processed via Netlify Forms when deployed.

---

## 4. Dependency Advisory Review (`npm audit`)

Running `npm audit --audit-level=low` reports 6 transitive **build-time** advisories pulled in by `astro@7.5.3` (latest) → `svgo@4.1.0` (latest):
- `css-select@6.0.0` (high, `<=6.0.0`; patched in `7.0.0`, major bump requiring `domhandler@6` / `domutils@4` / `css-what@8`)
- `css-what@7.0.0` (moderate, `2.0.0 - 8.0.0`; patched in `8.1.0`, major bump)
- `domutils@3.2.2` (high, `<=4.0.2`; patched in `4.1.2`, major bump)

- These packages run only during local/CI static HTML/SVG build time on trusted local files — they are **not** bundled into client JavaScript shipped to visitors.
- `svgo@4.1.0` declares `"css-what": "^7.0.0"` and `"css-select": "^6.0.0"`, so there are no semver-compatible patched upgrades without forcing major overrides or downgrading `astro` to `5.15.9`. Neither was forced. Upgrade `astro` when upstream `svgo` adopts patched majors.

---

## 5. Known Limitations

1. **Client validation vs. server validation:** When using pure static Netlify Forms without a custom Edge Function, custom field regex rules and the 16 KB / allowlist checks run client-side; server-side enforcement relies on Netlify Forms' built-in limits and spam filtering.
2. **`style-src 'unsafe-inline'`:** Retained because Astro emits scoped inline styles and dynamic inline `style` attributes for transitions and CSS custom properties.
3. **Historical Git exposure of `Jeevan_L_Resume.pdf`:** `Jeevan_L_Resume.pdf` (containing a personal phone number) has been **untracked** via `git rm --cached Jeevan_L_Resume.pdf` (local copy preserved) and added to `.gitignore`, and hardcoded phone literals were removed from verification scripts. However, the file still exists in past commit `6678bf1` on GitHub if the repo is public. Rewriting history was intentionally **not** run without approval. Safe remediation options: make the repo private, or rewrite history with `git filter-repo --path Jeevan_L_Resume.pdf --invert-paths` followed by a coordinated force-push (or start a fresh repo commit history).
4. **No live email test yet:** Netlify Forms storage and email delivery cannot be verified locally; deploy these changes, ensure Netlify form detection is enabled, confirm the verification email sent to `jeevanl.1604@gmail.com`, and submit one real test message.
5. **ReCAPTCHA / Turnstile:** Not enabled by default to avoid extra third-party cookies/scripts; enable only if automated spam gets past honeypot + Netlify Akismet filtering.

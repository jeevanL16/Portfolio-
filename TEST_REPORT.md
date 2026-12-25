# TEST_REPORT.md — Verification & Quality Assurance Results

Verification date: **2026-12-25**  
Environment: Windows 11 · Node.js `v24.11.1` · Astro `7.5.3` · Local Google Chrome via `playwright-core` + `axe-core`  
Command run: `npm run check; npm run build; node scripts/verify-site.mjs`

> **Reporting transparency:** All metrics below are **actual measured local lab results** from the compiled production build in `dist/`. Field CrUX metrics and hosted Lighthouse scores cannot be claimed until the site is deployed publicly to HTTPS.

---

## 1. Build, Type Check & Bundle Budget

| Check | Result |
| --- | --- |
| `astro check` (TypeScript strict + Content Collections) | **PASS** — `0 errors`, `0 warnings`, `0 hints` (22 files) |
| `astro build` (static generation) | **PASS** — `8 pages` generated in `4.13s`, `21` optimized WebP image variants |
| External JS files emitted | **0** |
| Total inline JS on `/` (excludes JSON-LD) | **5,780 bytes raw · `2.02 KB` gzipped** (Budget: `< 75 KB` — **PASS**) |
| Total CSS gzipped (`dist/`) | **`11.19 KB` gzipped** |
| Privacy scan (`dist/`) | **PASS** — `0` forbidden private files (`CONTENT_AUDIT.md`, `PROJECT_RESEARCH.md`, brief), `0` phone number matches in HTML/CSS/JS/JSON/XML/TXT/SVG assets |
| Known PDF caution | `public/Jeevan_L_Resume.pdf` retains Jeevan's supplied content (Word metadata stripped) — contains mobile number inside PDF text. **Replace before public deployment.** |

---

## 2. Route Health, Links & Console Checks

| Route | HTTP Status | H1 Count | Horizontal Overflow (`1440px`) | Broken Images |
| --- | :---: | :---: | :---: | :---: |
| `/` | `200` | `1` | `false` | `0` |
| `/projects/` | `200` | `1` | `false` | `0` |
| `/projects/clouddrift/` | `200` | `1` | `false` | `0` |
| `/projects/pipelineguard/` | `200` | `1` | `false` | `0` |
| `/projects/evara-rag/` | `200` | `1` | `false` | `0` |
| `/projects/eventgenie/` | `200` | `1` | `false` | `0` |
| `/resume/` | `200` | `1` | `false` | `0` |
| `/this-route-does-not-exist/` | `404` | `1` | `false` | `0` |

- **Discovered internal links checked:** `0` broken links (`brokenLinks: []`)
- **Runtime console / page errors:** `0` real errors (`consoleErrors: []`)

---

## 3. Responsive Viewport Matrix (9 Tested Widths)

| Viewport Width | `scrollWidth` | `innerWidth` | Overflow |
| :---: | :---: | :---: | :---: |
| `320px` | `320px` | `320px` | **None** |
| `375px` | `375px` | `375px` | **None** |
| `390px` | `390px` | `390px` | **None** |
| `430px` | `430px` | `430px` | **None** |
| `768px` | `768px` | `768px` | **None** |
| `1024px` | `1024px` | `1024px` | **None** |
| `1280px` | `1280px` | `1280px` | **None** |
| `1440px` | `1440px` | `1440px` | **None** |
| `1920px` | `1920px` | `1920px` | **None** |

---

## 4. Accessibility Audits (`axe-core` WCAG 2.0/2.1/2.2 AA)

| Page / Mode | Violations Found |
| --- | :---: |
| Desktop `/` (dark theme) | **0** |
| Desktop `/` (light theme) | **0** |
| Mobile `390px` `/` (dark theme) | **0** |
| Desktop `/projects/` | **0** |
| Desktop `/projects/clouddrift/` | **0** |
| Desktop `/projects/pipelineguard/` | **0** |
| Desktop `/projects/evara-rag/` | **0** |
| Desktop `/projects/eventgenie/` | **0** |
| Desktop `/resume/` | **0** |

### Real Defects Caught & Fixed During Refinement Passes
1. **`definition-list` (serious) on case studies:** `<p class="fact-note">` inside `<dl>` changed to `<dd class="fact-note">`.
2. **`label-content-name-mismatch` (serious) on mobile header & gallery:** Replaced conflicting `aria-label` on brand link with `<span class="sr-only"> — Home</span>`; moved screenshot badge & zoom hint overlays outside the `<button>` element and removed empty initial `<img src="">` inside `<dialog>`.
3. **CloudDrift hero SVG label overlap:** Shifted `APPROVED BASELINE · 10.0.0.0/24` clearly beneath the lower bevel stroke for crisp dark & light legibility.
4. **Hero `1440×900` bottom framing:** Tightened hero vertical padding so `Selected work` and `What changed, and how we catch it` appear cleanly unclipped at the bottom edge of `1440×900`.
5. **Active nav underline & LinkedIn wrap on `/resume/`:** Re-measured active underline indicator after `document.fonts.ready` and applied `white-space: nowrap` to contact URLs on desktop.
6. **Below-the-fold reveal & mobile project order:** Hardened `IntersectionObserver` reveal threshold, rendered centerpiece diagram on `/projects/pipelineguard/` instantly, and restructured flagship projects via CSS Grid areas so mobile displays `heading + summary → visual → highlights + action` cleanly.

---

## 5. Interactive, No-JS & Reduced-Motion Checks

| Test Case | Measured Result |
| --- | --- |
| Hero CloudDrift `Show a change` | `data-changed="true"`, observed value `0.0.0.0/0`, status `Drift detected`, button `Reset example`, `aria-pressed="true"` |
| Hero CloudDrift `Reset example` | `data-changed="false"`, observed value `10.0.0.0/24`, status `Matches baseline` |
| Theme toggle (dark ↔ light) | Switched `html[data-theme]` cleanly to `light` and persisted |
| Copy email button | Button text changed to `Copied`; polite status announced `Email copied to clipboard` |
| CloudDrift case study tabs + keyboard nav | `IAM Inline Policy` tab switched panel; `ArrowRight` moved focus to `arch-clouddrift-tab-baseline` |
| `/projects/` category filter (`Security`) | Filtered cleanly to `2 case studies · 0 archive repos` |
| Mobile `Menu` + `Escape` | Expanded `true` → `Escape` → `false`, focus returned to `Menu` button |
| JavaScript disabled (`javaScriptEnabled: false`) | Toggle hidden, `<noscript>` text comparison rendered, `H1` readable (`Jeevan L`) |
| `prefers-reduced-motion: reduce` | Matched `reduce`; all figure elements rendered immediately at `opacity: 1` |

---

## 6. Lab Core Web Vitals Probe (Local Loopback Desktop)

| Metric | Measured Lab Value | Target Threshold |
| --- | :---: | :---: |
| LCP | **`152 ms`** | `≤ 2,500 ms` |
| CLS | **`0.0004`** | `≤ 0.1` |

> **Not yet run (requires live public HTTPS URL or Lighthouse CLI):** Hosted Lighthouse Performance/Accessibility/Best Practices/SEO scores, field CrUX INP/LCP/CLS at p75, Safari/Firefox manual screen-reader passes (VoiceOver/NVDA), and signed-out checks of `public/Jeevan_L_Resume.pdf` after phone-number redaction.

---

## 7. Saved Verification Screenshots (`verification-screenshots/`)

- `desktop-home-hero.png` (`1440×900`, dark default)
- `desktop-home-hero-drift.png` (`1440×900`, changed state)
- `desktop-home-light.png` (`1440×900`, light theme)
- `desktop-home-full.png` (`1440×900`, full page)
- `mobile-390-home-hero.png` (`390×844`)
- `mobile-390-home-full.png` (`390×844`, full page)
- `mobile-320-home-hero.png` (`320×844`)
- `tablet-768-home-hero.png` (`768×900`)
- `desktop-projects.png`
- `desktop-clouddrift.png`
- `desktop-pipelineguard.png`
- `desktop-resume.png`
- `desktop-404.png`
- `verification-results.json`

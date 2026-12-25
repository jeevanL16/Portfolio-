# DESIGN_SYSTEM.md — “What Changed?” Editorial Design System

## 1. Brand Concept & Signature Motif

**Central Question:** *“What changed?”*

Every visual decision serves the engineering workflow behind cloud and CI/CD security: comparing an **approved baseline** against an **observed state**, isolating the single divergence, and tracing it to evidence.

- **Signature Motif — The Branching Trace:** A fine `1.5px` Mint (`#71E5C3`) line starts beneath **Jeevan L**, travels into the interactive CloudDrift two-sheet perspective glass illustration, branches cleanly into **Amber (`#FFC46B`)** when drift is detected, and recurs as a small branching node marker beside each project section.
- **JL Monogram & Favicon:** Derived from the exact same vertical stem + branching offset path on an Ink `#080F19` rounded square.
- **Editorial Restraint:** Generous vertical rhythm, hairline dividers instead of card walls, single solid primary CTA per group, sharp horizontal controls, and zero decorative gimmicks (no matrix rain, no fake terminal output, no OS chrome, no skill progress bars, no custom cursors, no page loaders).

---

## 2. Color System (WCAG 2.2 AA / AAA Verified)

### Dark Theme (Default — Ink Canvas)

| Token | Hex | Role | Contrast vs. `#080F19` |
| --- | --- | --- | :---: |
| `--bg` | `#080F19` | Primary page canvas (Ink) | — |
| `--bg-elevated` | `#0E1A28` | Subtle alternating band / header scroll backdrop | — |
| `--surface` | `#112031` | Raised surface (glass sheets, panels, code blocks) | — |
| `--surface-hover` | `#162A40` | Interactive surface hover state | — |
| `--border` | `#304457` | Thin decorative structural borders / hairlines | — |
| `--border-strong` | `#4A647D` | Interactive control border / hover outline | — |
| `--text` | `#F5F4ED` | Primary warm-white editorial text | **17.4 : 1** |
| `--text-muted` | `#B6C4D5` | Secondary descriptive & metadata text | **10.6 : 1** |
| `--accent` | `#71E5C3` | Signature Mint trace, primary CTA fill, active markers | **12.5 : 1** |
| `--accent-ink` | `#080F19` | Text on filled Mint primary buttons | **12.5 : 1** |
| `--accent-soft` | `rgba(113, 229, 195, 0.12)` | Subtle Mint wash for baseline status pills | — |
| `--drift` | `#FFC46B` | Amber drift / change marker (always paired with text label!) | **11.7 : 1** |
| `--drift-soft` | `rgba(255, 196, 107, 0.13)` | Subtle Amber wash for drift callout surfaces | — |
| `--glow` | `rgba(56, 114, 184, 0.22)` | Single soft radial blue glow behind CloudDrift illustration | — |
| `--focus` | `#71E5C3` | Visible `2px solid` keyboard focus ring (`3px` offset) | **12.5 : 1** |

### Light Theme (Blueprint Paper — User Toggle)

| Token | Hex | Role | Contrast vs. `#F6F5EF` |
| --- | --- | --- | :---: |
| `--bg` | `#F6F5EF` | Warm editorial paper canvas | — |
| `--bg-elevated` | `#ECECE4` | Subtle recessed band | — |
| `--surface` | `#FFFFFF` | Raised clean sheet surface | — |
| `--surface-hover` | `#F0F4F8` | Interactive hover surface | — |
| `--border` | `#C5D0DC` | Crisp blueprint hairline | — |
| `--border-strong` | `#7C8EA3` | Interactive control outline | — |
| `--text` | `#0B1726` | Deep ink primary text | **16.4 : 1** |
| `--text-muted` | `#3B4D61` | Secondary readable slate | **7.9 : 1** |
| `--accent` | `#0D735A` | Deepened forest-mint for AA+ text & fills | **5.3 : 1** |
| `--accent-ink` | `#FFFFFF` | Text on filled primary buttons | **5.7 : 1** |
| `--accent-soft` | `rgba(13, 115, 90, 0.10)` | Soft baseline wash | — |
| `--drift` | `#9A5700` | Deepened amber-ochre (always paired with text label!) | **5.1 : 1** |
| `--drift-soft` | `rgba(154, 87, 0, 0.10)` | Soft drift callout wash | — |
| `--glow` | `rgba(43, 95, 160, 0.10)` | Subtle cool blueprint wash behind illustration | — |
| `--focus` | `#0D735A` | Visible `2px solid` keyboard focus ring | **5.3 : 1** |

> **Color-Independence Rule:** Drift (`#FFC46B` / `#9A5700`) and Baseline (`#71E5C3` / `#0D735A`) statuses **always** include explicit text labels (`Matches baseline`, `Drift detected`, `Modified`, `Verified`) and geometric indicators (solid dot vs. hollow/branching mark).

---

## 3. Typography (Self-Hosted Variable Fonts)

- **Headings / Display:** `Space Grotesk Variable` (self-hosted via `@fontsource-variable/space-grotesk`, fallback `system-ui, sans-serif`)
- **Body / UI:** `Inter Variable` (self-hosted via `@fontsource-variable/inter`, fallback `system-ui, -apple-system, sans-serif`)
- **Technical Values / Figure Labels / IPs / SHAs:** `ui-monospace, "Cascadia Code", "SFMono-Regular", Menlo, Consolas, monospace`

| Role | Size | Line Height | Tracking | Weight |
| --- | --- | :---: | :---: | :---: |
| Hero Name (`H1`) | `clamp(3.25rem, 8.2vw, 7.25rem)` | `1.00` | `-0.05em` | `700` |
| Page Title (Case Study `H1`) | `clamp(2.25rem, 5vw, 3.75rem)` | `1.06` | `-0.035em` | `700` |
| Section Title (`H2`) | `clamp(1.9rem, 3.8vw, 3rem)` | `1.12` | `-0.03em` | `600` |
| Project / Subheading (`H3`) | `clamp(1.3rem, 2.2vw, 1.75rem)` | `1.25` | `-0.02em` | `600` |
| Body Lead | `clamp(1.0625rem, 1.4vw, 1.1875rem)` | `1.6` | `-0.005em` | `400` |
| Body Standard | `1rem` (`16px`) | `1.62` | `0` | `400` |
| Metadata / Mono Label | `0.8125rem` (`13px`) | `1.4` | `0.02em` | `500` |
| Measure (`max-width`) | `62ch` for body prose | — | — | — |

---

## 4. Layout Grid, Spacing & Elevation

- **Container:** `max-width: 1200px`, centered, horizontal gutters `20px` (mobile) → `32px` (tablet) → `40px` (desktop)
- **Desktop Grid:** 12 columns, `24px` gap
- **Section Spacing:** `clamp(4.5rem, 9vw, 7.5rem)` (`72px`–`120px`)
- **Header Height:** `68px` sticky (`scroll-margin-top: 84px` on all anchor targets!)
- **Border Radius:** `--radius-lg: 16px` (hero glass panel & major visuals), `--radius-md: 10px` (secondary panels/screenshots), `--radius-sm: 8px` (buttons & inputs), `--radius-pill: 999px` (status badges)
- **Touch Targets:** Minimum `44 × 44px` on all primary interactive buttons, icon toggles, mobile menu controls, and interactive diagram steps.
- **Shadows:** Restrained depth (`0 24px 64px -24px rgba(2, 8, 16, 0.72)`) reserved strictly for the offset glass sheets and modal/lightbox dialogs.

---

## 5. Motion Choreography

All curves use **`--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`** and animate only GPU-composited `transform` and `opacity` (plus `stroke-dashoffset` where appropriate for SVG trace reveals).

| Trigger | Behavior | Duration |
| --- | --- | :---: |
| First paint | Text and controls readable immediately (`opacity: 1`); CloudDrift SVG sheets settle into alignment from an `8px` offset | `480ms` once |
| **Show a change** | Upper sheet lifts `-6px` vertically and `3px` laterally; mint matching path crossfades to diverging amber branch; changed value highlights cleanly | `320ms` total |
| **Reset example** | Upper sheet returns to baseline alignment; amber branch fades back to mint trace | `220ms` |
| Project enters view | Visual figure fades & rises from `12px` below (`IntersectionObserver`, once per figure). Copy remains visible at all times. | `380ms` |
| Pointer hover / focus | Directional arrow translates `+4px` (`translateX(4px)`) and underline thickens/brightens | `160ms` |
| Active section change | Sticky nav active indicator slides/fades between visible anchors | `180ms` |
| Reduced motion | `@media (prefers-reduced-motion: reduce)` forces instant state changes, static SVG alignment, zero scroll animations, and `scroll-behavior: auto` | `0ms` |

---

## 6. Component Inventory

- `Header.astro` — Slim sticky nav (`Jeevan L`, `Projects`, `About`, `Contact`, `Résumé`, Theme toggle, Mobile disclosure menu with Escape + focus return)
- `CloudDriftDemo.astro` — Hero interactive two-sheet SVG glass comparison (`Approved` vs `Observed`, `Show a change` / `Reset example`, `aria-live="polite"`, `<noscript>` fallback)
- `ProjectShowcase.astro` — Alternating 12-column flagship editorial layout with branching node marker
- `CloudDriftVisual.astro` — Annotated before/after baseline comparison SVG for CloudDrift preview
- `PipelineGuardVisual.astro` — 3-step CI/CD flow SVG (Workflow review → Secret checks → Artifact verification) with masked fictional identifiers
- `ArchitectureDiagram.astro` — Interactive keyboard-accessible SVG system architecture explorer for case studies (CloudDrift, PipelineGuard, EVARA-RAG, EventGenie) with full text equivalent
- `ScreenshotLightbox.astro` — Accessible `<dialog>` image zoom viewer for verified fixture screenshots
- `ContactSection.astro` — Editorial **Let’s talk** section with selectable email, real clipboard copy (`Copied` only on success), GitHub, LinkedIn, Résumé, Back to top
- `Footer.astro` — Minimal hairline footer with JL monogram, navigation links, privacy note

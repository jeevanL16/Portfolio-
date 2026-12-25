# CONTENT_UPDATE_GUIDE.md — Maintaining Your Portfolio

All copy and structured facts live outside UI components so routine updates never require redesigning pages.

---

## 1. Update Personal Info, Availability, or Social Links

Edit **`src/data/profile.ts`**:
- **Availability banner:** Update `availability.text`, set `availability.windowLabel = 'Jan–Jun 2027'` once confirmed, or set `availability.enabled = false` to hide it. It automatically hides after `availability.reviewAfter` (`2027-06-30`).
- **Missing or changed links:** Set `email`, `github`, `linkedin`, or `resumePdfUrl` to `null` to hide them cleanly across the entire site.
- **Experience / Education / Honors / Certifications:** Add or edit items in the typed arrays inside `src/data/profile.ts`.
- **AWS Student Builder Group activity:** Add a concrete event line and date inside `profile.experience[1].highlights`.

---

## 2. Replace Your Résumé PDF

1. Export a **phone-free public PDF** named `Jeevan_L_Resume.pdf`.
2. Replace `public/Jeevan_L_Resume.pdf`.
3. Update matching text in `src/pages/resume.astro` if roles, CGPA, or dates changed.
4. Run `npm run build` and check `/resume/` and the hero **View résumé (PDF)** link.

---

## 3. Add a Professional Portrait (Optional)

1. Save a clean, cropped WebP or JPEG photo to `src/assets/images/portrait.webp` (recommended 640×800 or 640×640).
2. Add the `<Image>` in the `About` section of `src/pages/index.astro` above or beside the skill-evidence list, keeping meaningful `alt` text (e.g., `"Portrait of Jeevan L"`).

---

## 4. Toggle a Repository Link Private or Public

In `src/content/projects/<project>.md`:
- To hide the GitHub link (e.g., if `CloudDrift` is made private again), set:
  ```yaml
  repoUrl: null
  ```
- Every card, header button, and archive row automatically omits null links.

---

## 5. Add a New Featured Case Study

1. Create `src/content/projects/<slug>.md` matching the Zod schema in `src/content.config.ts`.
2. Add the matching `caseStudyDetails['<slug>']` object in `src/data/caseStudies.ts` (architecture stages, problem, contribution, decisions, security notes, verification matrix, limitations, future work).
3. If adding screenshots, save clean redacted WebP files under `src/assets/images/` and register them in `galleries` inside `src/pages/projects/[slug].astro`.
4. Run `npm run check && npm run build`.

---

## 6. Add an Archive Repository

Add an entry to `archiveRepos` in **`src/data/archive.ts`**. It appears automatically on `/projects/` and works with the category filter chips.

---

## 7. Refresh GitHub Public Activity Snapshot

Run:
```bash
npm run sync:github
npm run build
```
If GitHub is offline or rate-limited, `scripts/sync-github.mjs` leaves the existing verified `src/data/github.json` untouched so builds never break.

---

## 8. Regenerate OG Preview Card & PNG Favicons

After modifying `public/favicon.svg` or hero branding copy in `scripts/generate-brand-assets.mjs`, run:
```bash
node scripts/generate-brand-assets.mjs
```

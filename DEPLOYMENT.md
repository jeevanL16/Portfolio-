# DEPLOYMENT.md — Free-Tier Deployment Guide (Netlify)

This portfolio builds to static HTML, CSS, self-hosted WOFF2 fonts, SVG, and WebP images inside `dist/`. No persistent server, database, or paid API keys are required.

---

## Platform Selection

| Platform | Astro Static | Free Contact Form | Security Headers | Commercial Use | Verdict |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Netlify (Selected)** | Yes | **Built-in Netlify Forms** (zero API keys) | `dist/_headers` + `netlify.toml` | Allowed | Best all-in-one free option |
| Cloudflare Pages | Yes | Requires external service or custom Worker | `dist/_headers` | Allowed | Great alternative if pairing with Formspree |
| Vercel Hobby | Yes | Requires external service | `vercel.json` | Restricted on Hobby | Good static host, no built-in form |

> Free-plan limits (bandwidth, build minutes, and monthly form submissions — historically 100 free submissions/month on Netlify Forms) can change. Verify your current Netlify Starter plan dashboard limits and leave automatic paid upgrades/overages disabled if you want strict zero-cost operation.

---

## What Is Already Configured

- [netlify.toml](netlify.toml):
  - Build command: `npm run build` (runs `astro build && node scripts/generate-headers.mjs`)
  - Publish directory: `dist`
  - Node.js version: `22`
  - Trailing-slash 301 redirects for `/projects` and `/resume`
- [scripts/generate-headers.mjs](scripts/generate-headers.mjs): Generates `dist/_headers` on every build with:
  - SHA-256 hash-based `script-src` CSP (zero `'unsafe-inline'`, zero `'unsafe-eval'`)
  - `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`
  - Immutable `Cache-Control` for `/_astro/*`, SWR caching for `/images/*`, and revalidation for HTML
- [src/components/ContactSection.astro](src/components/ContactSection.astro): Static Netlify Form (`name="contact"`, `data-netlify="true"`, `netlify-honeypot="bot-field"`, `action="/message-sent/"`, allowlisted reason options, client validation, and progressive-enhancement AJAX submission to `/`).
- [src/pages/message-sent.astro](src/pages/message-sent.astro): Dedicated `noindex, nofollow` success page (`data-contact-success-page="true"`), excluded from `public/robots.txt` and `@astrojs/sitemap`. JavaScript visitors see the inline confirmation after the AJAX response matches `/message-sent/`; no-JS visitors land on `/message-sent/`.
- Custom 404 handling via Astro's `dist/404.html`.

---

## Before Your First Push

1. **Check tracked resume PDF:** `Jeevan_L_Resume.pdf` in the repository root is already tracked in git from an earlier commit and contains a personal phone number. It is **not** copied into `dist/` or linked publicly, but if your GitHub repo is public, replace or remove that tracked file before sharing the repo.
2. **Keep private docs out of git:** `.gitignore` already excludes `CONTENT_AUDIT.md`, `PROJECT_RESEARCH.md`, `Jeevan_Portfolio_Build*.md`, `Jeevan_Portfolio_Redesign.md`, and `Jeevan_Animations_GlowCursor.md`.
3. **Run local checks:**
   ```powershell
   npm run check
   npm run build
   ```

---

## Deploy to Netlify from GitHub (Free Tier)

1. Push your intended repository changes to GitHub (never push secrets or `.env`).
2. Sign in to [Netlify](https://app.netlify.com/) → **Add new site** → **Import an existing project** → choose GitHub and select this repository.
3. Confirm settings detected from `netlify.toml`:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Environment variables (optional):**
     - `NODE_VERSION = 22` (already set in `netlify.toml`)
     - `SITE_URL = https://your-site.netlify.app` (or your custom domain — enables canonical URLs, absolute Open Graph image URLs, and `sitemap-index.xml`)
4. Click **Deploy site**.

---

## Enable Netlify Forms & Email Notifications

1. After the first deploy, open your site in Netlify → **Forms**.
2. Confirm Netlify detected the **`contact`** form (if not automatically enabled, click **Enable form detection** and trigger a redeploy). Without form detection enabled, Netlify rejects `POST /` with `404`.
3. Go to **Forms → Notifications → Add notification → Email notification**:
   - **Event:** `New form submission`
   - **Email to notify:** `jeevanl.1604@gmail.com`
   - **Form:** `contact`
   - **Important:** Open the verification message Netlify sends to `jeevanl.1604@gmail.com` and click **Confirm** — email notifications do not start until confirmed.
4. Optional spam defense: Netlify Forms includes honeypot filtering (`bot-field`) and built-in Akismet spam filtering. If spam ever increases, enable reCAPTCHA or Cloudflare Turnstile in a future update.
5. **Send a real test message** from the live HTTPS URL and verify it arrives in both Netlify → **Forms → contact** and `jeevanl.1604@gmail.com`.

> Note: Local `npm run preview` returns HTTP `405`/`404` on `POST /` because there is no Netlify Forms backend running locally. The form preserves entered text and displays a direct `mailto:` fallback when not deployed.

---

## Post-Deployment Checklist

- [ ] Confirm `SITE_URL` is set and rebuild so `<link rel="canonical">` and `sitemap-index.xml` appear; uncomment the `Sitemap:` line in `public/robots.txt`.
- [ ] Verify HTTPS response headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`).
- [ ] Submit one real test entry through the contact form and confirm inbox delivery.
- [ ] Visit a nonexistent URL and confirm HTTP `404` with the custom 404 page.
- [ ] Share the live URL in LinkedIn Post Inspector / WhatsApp to confirm the `1200×630` `og-image.png` card renders properly.
- [ ] Run PageSpeed Insights on the live HTTPS URL for production Core Web Vitals.

---

## Alternative: Cloudflare Pages

If you later switch to Cloudflare Pages (`npm run build`, output `dist`), `dist/_headers` works automatically, **but** you will need to point the contact form `action`/`fetch` target to a free external provider such as Formspree or a Cloudflare Worker + email API (and update `connect-src` / `form-action` CSP accordingly).

## Cost Control

- Use only static Astro builds + built-in Netlify Forms.
- Do not add paid add-ons or enable automatic billing upgrades.
- Monitor Netlify dashboard usage emails each month.

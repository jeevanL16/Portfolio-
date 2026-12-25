# DEPLOYMENT.md — Free Static Hosting Guide

This portfolio builds to pure static HTML, CSS, SVG, self-hosted fonts, and WebP images inside `dist/`. No backend server, database, or paid API keys are required.

> **Before pushing or deploying publicly:**
> 1. Replace `public/Jeevan_L_Resume.pdf` with a version that removes your personal phone number.
> 2. Verify `.gitignore` keeps `CONTENT_AUDIT.md`, `PROJECT_RESEARCH.md`, and `Jeevan_Portfolio_Build*.md` out of any public Git repository.
> 3. Run `npm run check && npm run build` locally to confirm zero errors.
> 4. If you have a custom domain, set `SITE_URL=https://your-domain` in your host's environment variables so Astro generates `<link rel="canonical">` and `sitemap-index.xml`, then uncomment the `Sitemap:` line in `public/robots.txt`.

---

## Option 1: Cloudflare Pages (Recommended — Fast Global Edge, Free)

1. Push the repository (excluding gitignored private docs) to GitHub.
2. In Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Configure build settings:
   - **Framework preset:** `Astro`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variables (optional):** `NODE_VERSION = 22`, `SITE_URL = https://your-domain.com`
4. Deploy. `public/_headers` automatically applies strict security headers (`CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

---

## Option 2: Vercel (Free Hobby Tier)

1. Import the GitHub repository in Vercel.
2. Vercel auto-detects Astro:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Environment Variable (optional):** `SITE_URL = https://your-domain.vercel.app`
3. Deploy. `vercel.json` automatically configures all security headers.

---

## Option 3: Netlify (Free Starter Tier)

1. Connect the GitHub repository in Netlify → **Add new site**.
2. Build settings:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Environment variable (optional):** `NODE_VERSION = 22`, `SITE_URL = https://your-site.netlify.app`
3. Deploy. `public/_headers` applies automatically.

---

## Post-Deployment Verification Checklist

- [ ] Visit `/` and toggle **Show a change** → **Reset example** on both desktop and mobile.
- [ ] Click every project link, refresh `/projects/clouddrift/`, and press browser Back.
- [ ] Confirm `https://your-domain/this-page-missing/` serves the custom 404 page with HTTP 404.
- [ ] Verify the response headers include `Content-Security-Policy` and `X-Frame-Options: DENY`.
- [ ] Check Open Graph preview card using a social link debugger (1200×630 `og-image.png`).
- [ ] Open `/Jeevan_L_Resume.pdf` signed out and confirm no private phone number/address remains.
- [ ] Test PageSpeed Insights / Lighthouse on the live HTTPS URL to record production field & lab scores.

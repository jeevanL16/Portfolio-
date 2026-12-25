import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SHOT_DIR = path.resolve('verification-screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

async function waitForServer(url, ms = 25000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = await fetch(url);
      if (r.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

function killTree(pid) {
  spawn('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
}

async function auditVisibleElements(page, label) {
  const res = await page.evaluate(() => {
    const targets = Array.from(
      document.querySelectorAll('[data-reveal-heading], [data-reveal-project], [data-reveal-cert], [data-skill-group], [data-timeline-item]')
    ).filter((el) => !el.hidden && el.offsetParent !== null);

    const issues = [];
    for (const el of targets) {
      let cur = el;
      let badAncestor = null;
      while (cur && cur !== document.body) {
        const cs = getComputedStyle(cur);
        if (Number(cs.opacity) < 0.9 || cs.visibility !== 'visible' || cs.display === 'none') {
          badAncestor = { tag: cur.tagName, cls: cur.className, opacity: cs.opacity, visibility: cs.visibility };
          break;
        }
        cur = cur.parentElement;
      }
      const r = el.getBoundingClientRect();
      if (badAncestor || r.width === 0 || r.height === 0) {
        issues.push({
          tag: el.tagName,
          cls: String(el.className || '').slice(0, 40),
          text: (el.textContent || '').trim().slice(0, 35),
          w: Math.round(r.width),
          h: Math.round(r.height),
          badAncestor,
        });
      }
    }

    const brokenImgs = Array.from(document.querySelectorAll('img'))
      .filter((img) => {
        const r = img.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (!img.complete || img.naturalWidth === 0);
      })
      .map((img) => img.getAttribute('src'));

    return { checkedCount: targets.length, issues, brokenImgs };
  });
  return { label, ...res };
}

const report = { preview: [], dev: [], filters: [], errors: [] };

// === 1. TEST PRODUCTION PREVIEW ===
const previewProc = spawn('npx.cmd astro preview --port 4395 --host 127.0.0.1', { shell: true, stdio: 'pipe' });
const pBase = 'http://127.0.0.1:4395';
const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });

try {
  if (!(await waitForServer(pBase + '/'))) throw new Error('preview failed to start');
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') report.errors.push({ mode: 'preview', url: page.url(), text: m.text() }); });
  page.on('pageerror', (e) => report.errors.push({ mode: 'preview', url: page.url(), text: String(e) }));

  // Direct load /projects/ WITHOUT scrolling (full-page capture!)
  await page.goto(pBase + '/projects/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  await page.mouse.move(450, 350);
  await page.waitForTimeout(700);
  report.preview.push(await auditVisibleElements(page, 'direct:/projects/ (no scroll)'));
  await page.screenshot({ path: path.join(SHOT_DIR, 'bug-after-projects-direct.png'), fullPage: true });

  // Hard reload /projects/
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  report.preview.push(await auditVisibleElements(page, 'hard-reload:/projects/'));

  // Test EVERY filter category & search!
  for (const cat of ['Security', 'AI & RAG', 'Full-stack & Backend', 'All']) {
    await page.locator(`[data-filter-value="${cat}"]`).click();
    await page.waitForTimeout(350);
    const visCards = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[data-filter-list] > article'))
        .filter((el) => !el.hidden)
        .map((el) => ({ title: el.querySelector('h2')?.textContent?.trim(), opacity: getComputedStyle(el).opacity }))
    );
    const visArchive = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[data-archive-list] > li'))
        .filter((el) => !el.hidden)
        .map((el) => ({ name: el.querySelector('a')?.textContent?.trim(), opacity: getComputedStyle(el).opacity }))
    );
    report.filters.push({ filter: cat, cardCount: visCards.length, archiveCount: visArchive.length, visCards, visArchive });
  }

  for (const q of ['EventGenie', 'Cloud', 'recruiter', '']) {
    await page.locator('[data-project-search]').fill(q);
    await page.waitForTimeout(250);
    const matches = await page.evaluate(() => ({
      cards: Array.from(document.querySelectorAll('[data-filter-list] > article')).filter((e) => !e.hidden).map((e) => ({ t: e.querySelector('h2')?.textContent?.trim(), op: getComputedStyle(e).opacity })),
      archive: Array.from(document.querySelectorAll('[data-archive-list] > li')).filter((e) => !e.hidden).map((e) => ({ t: e.querySelector('a')?.textContent?.trim(), op: getComputedStyle(e).opacity })),
    }));
    report.filters.push({ search: q || '(cleared)', ...matches });
  }

  // Light mode screenshot of /projects/
  await page.locator('[data-theme-toggle]').click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(SHOT_DIR, 'bug-after-projects-light.png'), fullPage: true });
  report.preview.push(await auditVisibleElements(page, 'light:/projects/'));
  await page.locator('[data-theme-toggle]').click();
  await page.waitForTimeout(600);

  // Homepage -> /projects/ -> Back -> Forward -> Repeat
  await page.goto(pBase + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  report.preview.push(await auditVisibleElements(page, 'direct:/ (no scroll)'));
  await page.locator('a[href="/projects/"]').first().click();
  await page.waitForURL('**/projects/**');
  await page.waitForTimeout(700);
  report.preview.push(await auditVisibleElements(page, 'clientnav:/ -> /projects/'));
  await page.goBack();
  await page.waitForURL(pBase + '/');
  await page.waitForTimeout(600);
  report.preview.push(await auditVisibleElements(page, 'history-back:/'));
  await page.goForward();
  await page.waitForURL('**/projects/**');
  await page.waitForTimeout(600);
  report.preview.push(await auditVisibleElements(page, 'history-forward:/projects/'));

  // Pause motion -> scroll -> check -> Resume motion -> check
  await page.locator('[data-motion-toggle]').click();
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }));
  await page.waitForTimeout(300);
  report.preview.push(await auditVisibleElements(page, 'paused:/projects/ scrolled'));
  await page.locator('[data-motion-toggle]').click();
  await page.waitForTimeout(300);
  report.preview.push(await auditVisibleElements(page, 'resumed:/projects/ scrolled'));

  // Check ALL remaining routes (scroll top->bottom first so lazy images finish, then check)
  for (const r of ['/', '/projects/pipelineguard/', '/projects/clouddrift/', '/projects/evara-rag/', '/projects/eventgenie/', '/resume/']) {
    await page.goto(pBase + r, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += 520) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await new Promise((res) => setTimeout(res, 60));
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      await new Promise((res) => setTimeout(res, 650));
    });
    report.preview.push(await auditVisibleElements(page, `scrolled:${r}`));
  }
  await page.goto(pBase + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(SHOT_DIR, 'bug-after-home-full.png'), fullPage: true });
  await ctx.close();

  // Reduced motion
  const rCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const rp = await rCtx.newPage();
  await rp.goto(pBase + '/projects/', { waitUntil: 'networkidle' });
  await rp.waitForTimeout(500);
  report.preview.push(await auditVisibleElements(rp, 'reduced-motion:/projects/'));
  await rCtx.close();

  // No-JS
  const nCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const np = await nCtx.newPage();
  await np.goto(pBase + '/projects/', { waitUntil: 'load' });
  report.preview.push(await auditVisibleElements(np, 'no-js:/projects/'));
  await nCtx.close();

  // Mobile 390px direct load /projects/ (no scroll!)
  const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mp = await mCtx.newPage();
  await mp.goto(pBase + '/projects/', { waitUntil: 'networkidle' });
  await mp.waitForTimeout(800);
  report.preview.push(await auditVisibleElements(mp, 'mobile-390:/projects/ (no scroll)'));
  await mp.screenshot({ path: path.join(SHOT_DIR, 'bug-after-projects-mobile.png'), fullPage: true });
  await mCtx.close();

  killTree(previewProc.pid);

  // === 2. TEST DEV SERVER ===
  const devProc = spawn('npx.cmd astro dev --port 4394 --host 127.0.0.1', { shell: true, stdio: 'pipe' });
  const dBase = 'http://127.0.0.1:4394';
  try {
    if (!(await waitForServer(dBase + '/', 30000))) throw new Error('dev failed to start');
    const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
    const dp = await dCtx.newPage();
    dp.on('console', (m) => { if (m.type() === 'error') report.errors.push({ mode: 'dev', url: dp.url(), text: m.text() }); });
    await dp.goto(dBase + '/projects/', { waitUntil: 'networkidle' });
    await dp.waitForTimeout(1000);
    report.dev.push(await auditVisibleElements(dp, 'dev-direct:/projects/ (no scroll)'));
    await dCtx.close();
  } finally {
    killTree(devProc.pid);
  }

  fs.writeFileSync(path.join(SHOT_DIR, 'bug-visibility-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
  killTree(previewProc.pid);
}

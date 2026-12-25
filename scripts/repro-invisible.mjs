import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SHOT_DIR = path.resolve('verification-screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

async function waitForServer(url, ms = 15000) {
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

const serverProc = spawn('npx.cmd astro preview --port 4398 --host 127.0.0.1', { shell: true, stdio: 'pipe' });
const baseUrl = 'http://127.0.0.1:4398';

try {
  if (!(await waitForServer(baseUrl + '/'))) throw new Error('Preview failed to start');
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));

  // Case A: Direct load /projects/ + wait + NO scroll + move mouse
  await page.goto(baseUrl + '/projects/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.mouse.move(400, 400);
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(SHOT_DIR, 'bug-before-projects-direct.png'), fullPage: true });
  const direct = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('[data-reveal-heading],[data-reveal-project],[data-reveal-cert]'));
    return els.map((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName,
        cls: el.className,
        text: (el.textContent || '').trim().slice(0, 35),
        opacity: cs.opacity,
        visibility: cs.visibility,
        transform: cs.transform,
        top: Math.round(r.top),
        h: Math.round(r.height),
      };
    });
  });

  // Case B: Navigate from homepage -> /projects/ via link
  await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.locator('a[href="/projects/"]').first().click();
  await page.waitForURL('**/projects/**');
  await page.waitForTimeout(1000);
  await page.mouse.move(500, 350);
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(SHOT_DIR, 'bug-before-projects-nav.png'), fullPage: true });
  const nav = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('[data-reveal-heading],[data-reveal-project],[data-reveal-cert]'));
    return els.map((el) => ({
      cls: el.className,
      text: (el.textContent || '').trim().slice(0, 35),
      opacity: getComputedStyle(el).opacity,
      top: Math.round(el.getBoundingClientRect().top),
    }));
  });

  console.log('=== ERRORS ===', errors);
  console.log('=== DIRECT LOAD /projects/ ===\n' + JSON.stringify(direct, null, 2));
  console.log('=== NAV FROM / -> /projects/ ===\n' + JSON.stringify(nav, null, 2));
  await browser.close();
} finally {
  spawn('taskkill', ['/PID', String(serverProc.pid), '/T', '/F'], { stdio: 'ignore' });
}

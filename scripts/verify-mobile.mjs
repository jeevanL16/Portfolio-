import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { chromium, webkit } from 'playwright-core';

const DIST_DIR = path.resolve('dist');
const SHOT_DIR = path.resolve('verification-screenshots');
const VIDEO_DIR = path.join(SHOT_DIR, 'video-mobile');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

fs.mkdirSync(SHOT_DIR, { recursive: true });
fs.rmSync(VIDEO_DIR, { recursive: true, force: true });
fs.mkdirSync(VIDEO_DIR, { recursive: true });

function parseHeadersFile(filePath) {
  const rules = [];
  let current = null;
  for (const raw of fs.readFileSync(filePath, 'utf-8').split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      current = { pattern: line.trim(), headers: {} };
      rules.push(current);
    } else if (current) {
      const idx = line.indexOf(':');
      if (idx > 0) current.headers[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
  return rules;
}

function headersForPath(rules, pathname) {
  const out = {};
  for (const rule of rules) {
    if (rule.pattern === '/*') Object.assign(out, rule.headers);
    else if (rule.pattern.endsWith('/*') && pathname.startsWith(rule.pattern.slice(0, -1))) Object.assign(out, rule.headers);
    else if (rule.pattern === '/*.html' && pathname.endsWith('.html')) Object.assign(out, rule.headers);
    else if (rule.pattern === pathname) Object.assign(out, rule.headers);
  }
  return out;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const headerRules = parseHeadersFile(path.join(DIST_DIR, '_headers'));
let introAssetRequests = [];

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
  if (/intro\.mp4|intro-poster\.webp/.test(reqUrl.pathname)) introAssetRequests.push(reqUrl.pathname);
  let filePath = path.join(DIST_DIR, decodeURIComponent(reqUrl.pathname));
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, 'index.html');
  const hdrs = headersForPath(headerRules, reqUrl.pathname);
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', ...hdrs });
    res.end(fs.existsSync(path.join(DIST_DIR, '404.html')) ? fs.readFileSync(path.join(DIST_DIR, '404.html')) : '404');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const raw = fs.readFileSync(filePath);
  if ((req.headers['accept-encoding'] || '').includes('gzip') && /\.(html|css|js|svg)$/.test(ext)) {
    res.writeHead(200, { ...hdrs, 'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' });
    res.end(zlib.gzipSync(raw));
    return;
  }
  res.writeHead(200, { ...hdrs, 'Content-Type': MIME[ext] || 'application/octet-stream' });
  res.end(raw);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

async function testEngine(name, browser, opts = {}) {
  const res = {
    engine: name,
    introDisabled: {},
    heroEntrance: {},
    roleRotation: {},
    portraitMotion: {},
    wallMarquee: {},
    timelineScrub: {},
    touchRipple: {},
    mobileDrawer: {},
    themeToggle: {},
    scrollVisibility: {},
    navigationLifecycle: {},
    reducedMotion: {},
    viewports10: [],
    cspViolations: [],
    consoleErrors: [],
    recording: null,
  };

  introAssetRequests = [];
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: name === 'chromium',
    hasTouch: true,
    reducedMotion: 'no-preference',
    ...(opts.record ? { recordVideo: { dir: VIDEO_DIR, size: { width: 390, height: 844 } } } : {}),
  });
  const page = await ctx.newPage();
  page.on('console', (m) => {
    const t = m.text();
    if (/Content Security Policy|CSP/i.test(t)) res.cspViolations.push(t);
    else if (m.type() === 'error') res.consoleErrors.push(t);
  });
  page.on('pageerror', (e) => res.consoleErrors.push(String(e)));
  await page.addInitScript(() => {
    window.__cspEvents = [];
    document.addEventListener('securitypolicyviolation', (e) => {
      window.__cspEvents.push({ directive: e.effectiveDirective, blocked: e.blockedURI });
    });
  });

  await page.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(120);
  const early = await page.evaluate(() => ({
    dataIntro: document.documentElement.getAttribute('data-intro'),
    overlayExists: Boolean(document.querySelector('[data-intro-overlay]')),
    skipExists: Boolean(document.querySelector('[data-intro-skip]')),
    replayExists: Boolean(document.querySelector('[data-replay-intro]')),
    heroCharTransformEarly: getComputedStyle(document.querySelector('[data-char]')).transform,
    heroCharOpacityEarly: getComputedStyle(document.querySelector('[data-char]')).opacity,
  }));
  await page.waitForTimeout(1150);
  const settled = await page.evaluate(() => ({
    heroCharTransformSettled: getComputedStyle(document.querySelector('[data-char]')).transform,
    heroCharOpacitySettled: getComputedStyle(document.querySelector('[data-char]')).opacity,
    heroNameVisible: Number(getComputedStyle(document.querySelector('.hero-name')).opacity) === 1,
    bodyOverflow: getComputedStyle(document.body).overflowY,
    role0OpStart: getComputedStyle(document.querySelectorAll('[data-role-item]')[0]).opacity,
    role1OpStart: getComputedStyle(document.querySelectorAll('[data-role-item]')[1]).opacity,
    portraitFloatT1: getComputedStyle(document.querySelector('[data-portrait-float]')).transform,
    wallTrackT1: getComputedStyle(document.querySelector('.gm-track')).transform,
  }));
  res.introDisabled = {
    introAssetRequests: [...introAssetRequests],
    dataIntro: early.dataIntro,
    overlayExists: early.overlayExists,
    skipExists: early.skipExists,
    replayExists: early.replayExists,
  };
  res.heroEntrance = {
    earlyOp: early.heroCharOpacityEarly,
    earlyTransform: early.heroCharTransformEarly,
    settledOp: settled.heroCharOpacitySettled,
    settledTransform: settled.heroCharTransformSettled,
    changed: early.heroCharTransformEarly !== settled.heroCharTransformSettled || early.heroCharOpacityEarly !== settled.heroCharOpacitySettled,
    heroNameVisible: settled.heroNameVisible,
    bodyOverflow: settled.bodyOverflow,
  };
  if (name === 'chromium') {
    await page.screenshot({ path: path.join(SHOT_DIR, 'mob-hero-390.png') });
  }

  // Wait for portrait float & role rotator (~3.4s)
  await page.waitForTimeout(1300);
  const floatT2 = await page.evaluate(() => getComputedStyle(document.querySelector('[data-portrait-float]')).transform);
  const wallT2 = await page.evaluate(() => getComputedStyle(document.querySelector('.gm-track')).transform);
  await page.waitForTimeout(2100);
  const roleAfter = await page.evaluate(() => ({
    role0Op: getComputedStyle(document.querySelectorAll('[data-role-item]')[0]).opacity,
    role1Op: getComputedStyle(document.querySelectorAll('[data-role-item]')[1]).opacity,
  }));
  res.roleRotation = {
    role0Before: settled.role0OpStart,
    role1Before: settled.role1OpStart,
    role0After: roleAfter.role0Op,
    role1After: roleAfter.role1Op,
    rotated: roleAfter.role1Op !== settled.role1OpStart || roleAfter.role0Op !== settled.role0OpStart,
  };

  // Portrait scroll parallax (coarse/touch fallback)
  const bgAt0 = await page.evaluate(() => getComputedStyle(document.querySelector('[data-portrait-bg]')).transform);
  await page.evaluate(() => window.scrollTo({ top: 320, behavior: 'instant' }));
  await page.waitForTimeout(450);
  const bgAt320 = await page.evaluate(() => getComputedStyle(document.querySelector('[data-portrait-bg]')).transform);
  res.portraitMotion = {
    floatT1: settled.portraitFloatT1,
    floatT2,
    floatMoved: settled.portraitFloatT1 !== floatT2,
    bgAt0,
    bgAt320,
    scrollParallaxMoved: bgAt0 !== bgAt320,
  };

  // Project screenshot wall marquee movement + ensure touch doesn't freeze it
  await page.locator('#work').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const w1 = await page.evaluate(() => getComputedStyle(document.querySelector('.gm-track')).transform);
  await page.waitForTimeout(1100);
  const w2 = await page.evaluate(() => getComputedStyle(document.querySelector('.gm-track')).transform);
  await page.evaluate(() => {
    const b = document.querySelector('.projects-flow-band');
    if (b) b.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
  });
  await page.waitForTimeout(900);
  const w3 = await page.evaluate(() => ({
    transform: getComputedStyle(document.querySelector('.gm-track')).transform,
    playState: getComputedStyle(document.querySelector('.gm-track')).animationPlayState,
  }));
  res.wallMarquee = {
    movedInitially: settled.wallTrackT1 !== wallT2 || w1 !== w2,
    movedAfterScroll: w1 !== w2,
    stillRunningAfterTouch: w3.playState === 'running' && w3.transform !== w2,
    playState: w3.playState,
  };
  if (name === 'chromium') {
    await page.screenshot({ path: path.join(SHOT_DIR, 'mob-wall-390.png') });
  }

  // Step through project cards so lazy-loaded images intersect & verify
  for (const card of await page.locator('[data-reveal-project]').all()) {
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
  }

  // Experience timeline scrub measurement
  await page.evaluate(() => {
    const exp = document.getElementById('experience');
    if (exp) window.scrollTo({ top: exp.offsetTop - 700, behavior: 'instant' });
  });
  await page.waitForTimeout(450);
  const tlTop = await page.evaluate(() => getComputedStyle(document.querySelector('[data-timeline-line]')).transform);
  await page.evaluate(() => {
    const exp = document.getElementById('experience');
    if (exp) window.scrollTo({ top: exp.offsetTop + 300, behavior: 'instant' });
  });
  await page.waitForTimeout(450);
  const tlMid = await page.evaluate(() => getComputedStyle(document.querySelector('[data-timeline-line]')).transform);
  res.timelineScrub = { tlTop, tlMid, scrubbed: tlTop !== tlMid };
  if (name === 'chromium') {
    await page.screenshot({ path: path.join(SHOT_DIR, 'mob-timeline-390.png') });
  }

  // Scroll through Contact + Footer and verify every reveal target & img is visible
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await page.waitForTimeout(550);
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await page.waitForTimeout(450);
  res.scrollVisibility = await page.evaluate(() => {
    const targets = Array.from(document.querySelectorAll('[data-reveal-heading],[data-reveal-project],[data-skill-group],[data-timeline-item],[data-reveal-cert]'));
    const hidden = targets.filter((el) => Number(getComputedStyle(el).opacity) < 0.9 || getComputedStyle(el).visibility !== 'visible');
    const brokenImgs = Array.from(document.querySelectorAll('img')).filter((img) => {
      const r = img.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && (!img.complete || img.naturalWidth === 0);
    }).map((i) => i.getAttribute('src'));
    return { checked: targets.length, hiddenCount: hidden.length, brokenImgs };
  });

  // Touch ripple check on a primary button
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(250);
  res.touchRipple = await page.evaluate(() => {
    const btn = document.querySelector('.btn-primary');
    if (!btn) return { spawned: false };
    const r = btn.getBoundingClientRect();
    btn.dispatchEvent(new PointerEvent('pointerdown', {
      pointerType: 'touch',
      clientX: r.left + r.width / 2,
      clientY: r.top + r.height / 2,
      bubbles: true,
    }));
    const rip = btn.querySelector('.jl-ripple');
    return { spawned: Boolean(rip), hostClass: btn.classList.contains('jl-ripple-host') };
  });

  // Mobile drawer open/close transition
  await page.locator('[data-menu-toggle]').tap();
  await page.waitForTimeout(280);
  const drawerOpen = await page.evaluate(() => ({
    hidden: document.querySelector('[data-mobile-drawer]')?.hidden,
    hasOpenClass: document.querySelector('[data-mobile-drawer]')?.classList.contains('is-open'),
    opacity: getComputedStyle(document.querySelector('[data-mobile-drawer]')).opacity,
  }));
  if (name === 'chromium') {
    await page.screenshot({ path: path.join(SHOT_DIR, 'mob-drawer-390.png') });
  }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  const drawerClosed = await page.evaluate(() => document.querySelector('[data-mobile-drawer]')?.hidden);
  res.mobileDrawer = { open: drawerOpen, closedOnEscape: drawerClosed };

  // Theme switch
  await page.locator('[data-theme-toggle]').tap();
  await page.waitForTimeout(650);
  const lightTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  await page.locator('[data-theme-toggle]').tap();
  await page.waitForTimeout(650);
  const darkTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  res.themeToggle = { ok: lightTheme === 'light' && darkTheme === 'dark' };

  // Navigation lifecycle: / -> /projects/ -> back -> /
  await page.goto(baseUrl + '/projects/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.locator('[data-filter-value="Security"]').tap();
  await page.waitForTimeout(250);
  const secVis = await page.evaluate(() =>
    Array.from(document.querySelectorAll('[data-reveal-project]')).filter((el) => !el.hidden).every((el) => Number(getComputedStyle(el).opacity) >= 0.9)
  );
  await page.goBack();
  await page.waitForTimeout(500);
  res.navigationLifecycle = {
    securityFilterVisible: secVis,
    backHomeVisible: await page.evaluate(() => Number(getComputedStyle(document.querySelector('.hero-name')).opacity) === 1),
    cspEvents: await page.evaluate(() => window.__cspEvents || []),
  };

  // 10-viewport overflow matrix (only needed once in chromium)
  if (name === 'chromium') {
    for (const w of [320, 360, 375, 390, 412, 430, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width: w, height: w < 768 ? 844 : 900 });
      await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
      await page.waitForTimeout(250);
      const ov = await page.evaluate(() => ({
        w: window.innerWidth,
        sw: document.documentElement.scrollWidth,
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      }));
      res.viewports10.push(ov);
    }
  }

  // Close recording context first
  const vidObj = opts.record ? page.video() : null;
  await ctx.close();
  if (vidObj) {
    const raw = await vidObj.path();
    const out = path.join(SHOT_DIR, 'mobile-animations.webm');
    fs.copyFileSync(raw, out);
    res.recording = { path: 'verification-screenshots/mobile-animations.webm', sizeKB: Number((fs.statSync(out).size / 1024).toFixed(1)) };
  }

  // Reduced motion check
  const rmCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
  const rmp = await rmCtx.newPage();
  await rmp.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  res.reducedMotion = await rmp.evaluate(() => ({
    dataMotion: document.documentElement.getAttribute('data-motion'),
    heroVisible: Number(getComputedStyle(document.querySelector('.hero-name')).opacity) === 1,
    wallAnimName: getComputedStyle(document.querySelector('.gm-track')).animationName,
  }));
  await rmCtx.close();

  return res;
}

const report = {};
try {
  const cBrowser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] });
  report.chromium = await testEngine('chromium', cBrowser, { record: true });
  await cBrowser.close();

  try {
    const wkExe = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright', 'webkit-2388', 'Playwright.exe');
    const wBrowser = await webkit.launch({ headless: true, ...(fs.existsSync(wkExe) ? { executablePath: wkExe } : {}) });
    report.webkit = await testEngine('webkit', wBrowser, { record: false });
    await wBrowser.close();
  } catch (err) {
    report.webkit = { skipped: String(err) };
  }

  fs.writeFileSync(path.join(SHOT_DIR, 'mobile-verification.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  server.close();
}

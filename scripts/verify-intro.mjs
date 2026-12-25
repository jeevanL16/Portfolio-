import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const DIST_DIR = path.resolve('dist');
const SHOT_DIR = path.resolve('verification-screenshots');
const VIDEO_DIR = path.join(SHOT_DIR, 'video-intro');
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
let mp4Requests = 0;

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
  if (reqUrl.pathname === '/videos/intro.mp4') mp4Requests++;
  let filePath = path.join(DIST_DIR, decodeURIComponent(reqUrl.pathname));
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, 'index.html');
  const hdrs = headersForPath(headerRules, reqUrl.pathname);
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', ...hdrs });
    res.end(fs.existsSync(path.join(DIST_DIR, '404.html')) ? fs.readFileSync(path.join(DIST_DIR, '404.html')) : '404');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const stat = fs.statSync(filePath);
  const range = req.headers.range;
  if (ext === '.mp4' && range) {
    const [s, e] = range.replace('bytes=', '').split('-');
    const start = parseInt(s, 10);
    const end = e ? Math.min(stat.size - 1, parseInt(e, 10)) : stat.size - 1;
    res.writeHead(206, {
      ...hdrs,
      'Content-Type': 'video/mp4',
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, { ...hdrs, 'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Length': stat.size });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  executablePath: CHROME_PATH,
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-gpu-sandbox',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--use-gl=angle',
    '--use-angle=swiftshader-webgl',
    '--enable-unsafe-swiftshader',
    '--autoplay-policy=no-user-gesture-required',
  ],
});

const report = {
  cspViolations: [],
  consoleErrors: [],
  firstVisitTimeline: {},
  timedShots: [],
  skipImmediate: {},
  skipHalfwayAndEscape: {},
  returningVisit: {},
  replayIntro: {},
  directRoutes: {},
  lightMode: {},
  reducedMotion: {},
  noJs: {},
  missingVideoFallback: {},
  slowNetworkFallback: {},
  mobilePortrait: {},
  mobileSmall: {},
  mobileLandscape: {},
  rapidReplayAfterSkip: {},
  rangeRequestCheck: {},
  videoRecording: null,
};

try {
  // === 0. Check HTTP Range (206) + MIME + Cache-Control headers on /videos/intro.mp4 ===
  const rangeRes = await fetch(`${baseUrl}/videos/intro.mp4`, { headers: { Range: 'bytes=0-1023' } });
  report.rangeRequestCheck = {
    status: rangeRes.status,
    contentType: rangeRes.headers.get('content-type'),
    acceptRanges: rangeRes.headers.get('accept-ranges'),
    cacheControl: rangeRes.headers.get('cache-control'),
    contentRange: rangeRes.headers.get('content-range'),
  };
  await rangeRes.arrayBuffer();

  // === 1. FIRST VISIT FULL PLAYBACK RECORDING + TIMED SCREENSHOTS ===
  mp4Requests = 0;
  const vCtx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'no-preference',
    recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 720 } },
  });
  const p = await vCtx.newPage();
  p.on('console', (m) => {
    const t = m.text();
    if (/Content Security Policy|CSP/i.test(t)) report.cspViolations.push({ url: p.url(), text: t });
    else if (m.type() === 'error') report.consoleErrors.push({ url: p.url(), text: t });
  });
  p.on('pageerror', (e) => report.consoleErrors.push({ url: p.url(), text: String(e) }));
  await p.addInitScript(() => {
    window.__introEvents = [];
    window.addEventListener('jl-intro-complete', (e) => {
      window.__introEvents.push({ t: Math.round(performance.now()), detail: e.detail });
    });
    document.addEventListener('securitypolicyviolation', (e) => {
      window.__cspEvents = window.__cspEvents || [];
      window.__cspEvents.push({ directive: e.effectiveDirective, blocked: e.blockedURI });
    });
  });

  const t0 = Date.now();
  await p.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  const initialIntroAttr = await p.evaluate(() => document.documentElement.getAttribute('data-intro'));
  const targets = [
    { label: '0.0s', ms: 150 },
    { label: '2.0s', ms: 2000 },
    { label: '4.0s', ms: 4000 },
    { label: '4.4s', ms: 4400 },
    { label: '4.8s', ms: 4800 },
    { label: '5.1s', ms: 5100 },
    { label: '5.5s', ms: 5500 },
    { label: '6.0s', ms: 6000 },
  ];
  for (const shot of targets) {
    const wait = shot.ms - (Date.now() - t0);
    if (wait > 0) await p.waitForTimeout(wait);
    const fn = `intro-${shot.label.replace('.', '_')}.png`;
    await p.screenshot({ path: path.join(SHOT_DIR, fn) });
    const st = await p.evaluate(() => ({
      dataIntro: document.documentElement.getAttribute('data-intro'),
      overlayHidden: document.querySelector('[data-intro-overlay]')?.hidden,
      overflow: document.body.style.overflow,
      heroNameOp: getComputedStyle(document.querySelector('[data-char]')).opacity,
      videoCurrentTime: Number((document.querySelector('[data-intro-video]')?.currentTime ?? 0).toFixed(2)),
    }));
    report.timedShots.push({ label: shot.label, file: fn, ...st });
  }
  await p.waitForTimeout(600);
  report.firstVisitTimeline = {
    initialIntroAttr,
    introEvents: await p.evaluate(() => window.__introEvents || []),
    mp4RequestsOnFirstVisit: mp4Requests,
    bodyOverflowAfter: await p.evaluate(() => document.body.style.overflow),
    overlayHiddenAfter: await p.evaluate(() => document.querySelector('[data-intro-overlay]')?.hidden),
    videoSrcClearedAfter: await p.evaluate(() => !document.querySelector('[data-intro-video]')?.getAttribute('src')),
    heroVisibleAfter: await p.evaluate(() => Number(getComputedStyle(document.querySelector('.hero-name')).opacity) === 1),
    sessionKeySet: await p.evaluate(() => sessionStorage.getItem('jl-intro-seen')),
    balatroAfter: await p.locator('[data-balatro]').getAttribute('data-webgl'),
    cspEvents: await p.evaluate(() => window.__cspEvents || []),
  };

  // Scroll down & verify zero invisible projects after intro finishes
  await p.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' }));
  await p.waitForTimeout(350);
  await p.mouse.move(480, 320, { steps: 8 });
  await p.waitForTimeout(300);

  // Test Replay Intro while scrolled down (preserves scrollY & restores focus!)
  await p.locator('[data-replay-intro]').scrollIntoViewIfNeeded();
  const scrollBeforeReplay = await p.evaluate(() => Math.round(window.scrollY));
  await p.locator('[data-replay-intro]').click();
  await p.waitForTimeout(700);
  const replayVisible = await p.evaluate(() => !document.querySelector('[data-intro-overlay]')?.hidden);
  await p.locator('[data-intro-skip]').waitFor({ state: 'visible', timeout: 3000 });
  await p.locator('[data-intro-skip]').click();
  await p.waitForTimeout(550);
  report.replayIntro = {
    replayVisible,
    scrollBeforeReplay,
    scrollAfterReplay: await p.evaluate(() => Math.round(window.scrollY)),
    focusRestoredToReplay: await p.evaluate(() => document.activeElement?.hasAttribute('data-replay-intro')),
  };

  // Regression check: rapid Replay immediately during Skip fade-out must NOT get killed by stale timer
  await p.locator('[data-replay-intro]').click();
  await p.waitForTimeout(80);
  await p.locator('[data-intro-skip]').click();
  await p.waitForTimeout(50);
  await p.evaluate(() => document.querySelector('[data-replay-intro]')?.click());
  await p.waitForTimeout(700);
  const stayedOpen = await p.evaluate(() => {
    const ov = document.querySelector('[data-intro-overlay]');
    const v = document.querySelector('[data-intro-video]');
    return Boolean(ov && !ov.hidden && getComputedStyle(ov).opacity !== '0' && v && v.getAttribute('src'));
  });
  await p.locator('[data-intro-skip]').click();
  await p.waitForTimeout(450);
  report.rapidReplayAfterSkip = {
    stayedOpen,
    closedCleanly: await p.evaluate(() => document.querySelector('[data-intro-overlay]')?.hidden),
  };

  // Refresh homepage -> MUST NOT auto-play or fetch intro.mp4 again!
  mp4Requests = 0;
  await p.reload({ waitUntil: 'networkidle' });
  await p.waitForTimeout(500);
  report.returningVisit.afterReload = {
    dataIntro: await p.evaluate(() => document.documentElement.getAttribute('data-intro')),
    mp4Requests,
  };

  // Navigate to /projects/ and back to / -> MUST NOT replay!
  mp4Requests = 0;
  await p.locator('a[href="/projects/"]').first().click();
  await p.waitForURL('**/projects/**');
  await p.waitForTimeout(350);
  const projVisible = await p.evaluate(() =>
    Array.from(document.querySelectorAll('[data-reveal-project]')).every((el) => Number(getComputedStyle(el).opacity) >= 0.95)
  );
  await p.locator('.brand-link').click();
  await p.waitForURL(baseUrl + '/');
  await p.waitForTimeout(350);
  report.returningVisit.afterNavBackHome = {
    projectsAllVisible: projVisible,
    dataIntro: await p.evaluate(() => document.documentElement.getAttribute('data-intro')),
    mp4Requests,
  };

  const vidObj = p.video();
  await vCtx.close();
  if (vidObj) {
    const raw = await vidObj.path();
    const out = path.join(SHOT_DIR, 'intro-walkthrough.webm');
    fs.copyFileSync(raw, out);
    report.videoRecording = { path: 'verification-screenshots/intro-walkthrough.webm', sizeKB: Number((fs.statSync(out).size / 1024).toFixed(1)) };
  }

  // === 2. SKIP IMMEDIATELY ===
  const sCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const sp = await sCtx.newPage();
  await sp.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await sp.locator('[data-intro-skip]').waitFor({ state: 'visible', timeout: 3000 });
  await sp.locator('[data-intro-skip]').click();
  await sp.waitForTimeout(500);
  report.skipImmediate = {
    dataIntro: await sp.evaluate(() => document.documentElement.getAttribute('data-intro')),
    overlayHidden: await sp.evaluate(() => document.querySelector('[data-intro-overlay]')?.hidden),
    overflow: await sp.evaluate(() => document.body.style.overflow),
    heroVisible: await sp.evaluate(() => Number(getComputedStyle(document.querySelector('.hero-name')).opacity) === 1),
  };
  await sCtx.close();

  // === 3. ESCAPE KEY MID-PLAYBACK ===
  const eCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const ep = await eCtx.newPage();
  await ep.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await ep.waitForTimeout(1800);
  await ep.keyboard.press('Escape');
  await ep.waitForTimeout(500);
  report.skipHalfwayAndEscape = {
    dataIntro: await ep.evaluate(() => document.documentElement.getAttribute('data-intro')),
    overlayHidden: await ep.evaluate(() => document.querySelector('[data-intro-overlay]')?.hidden),
    overflow: await ep.evaluate(() => document.body.style.overflow),
  };
  await eCtx.close();

  // === 4. DIRECT ROUTES (/projects/, /#contact, /resume/) MUST NOT AUTO-PLAY ===
  for (const r of ['/projects/', '/#contact', '/resume/']) {
    mp4Requests = 0;
    const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const dp = await dCtx.newPage();
    await dp.goto(baseUrl + r, { waitUntil: 'networkidle' });
    await dp.waitForTimeout(400);
    report.directRoutes[r] = {
      dataIntro: await dp.evaluate(() => document.documentElement.getAttribute('data-intro')),
      mp4Requests,
    };
    await dCtx.close();
  }

  // === 5. LIGHT MODE FIRST VISIT ===
  const lCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await lCtx.addInitScript(() => { localStorage.setItem('jl-theme', 'light'); });
  const lp = await lCtx.newPage();
  await lp.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await lp.waitForTimeout(500);
  const lightStart = await lp.evaluate(() => document.documentElement.getAttribute('data-theme'));
  await lp.locator('[data-intro-skip]').click();
  await lp.waitForTimeout(500);
  report.lightMode = {
    themePreserved: lightStart === 'light' && (await lp.evaluate(() => document.documentElement.getAttribute('data-theme'))) === 'light',
    overlayHidden: await lp.evaluate(() => document.querySelector('[data-intro-overlay]')?.hidden),
  };
  await lCtx.close();

  // === 6. REDUCED MOTION (NO DOWNLOAD, NO OVERLAY) ===
  mp4Requests = 0;
  const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const rmp = await rmCtx.newPage();
  await rmp.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await rmp.waitForTimeout(400);
  report.reducedMotion = {
    dataIntro: await rmp.evaluate(() => document.documentElement.getAttribute('data-intro')),
    mp4Requests,
    heroVisible: await rmp.evaluate(() => Number(getComputedStyle(document.querySelector('.hero-name')).opacity) === 1),
  };
  await rmCtx.close();

  // === 7. NO-JS ===
  mp4Requests = 0;
  const njCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const njp = await njCtx.newPage();
  await njp.goto(baseUrl + '/', { waitUntil: 'load' });
  report.noJs = {
    mp4Requests,
    overlayHidden: await njp.evaluate(() => document.querySelector('[data-intro-overlay]')?.hidden),
    heroVisible: await njp.evaluate(() => Number(getComputedStyle(document.querySelector('.hero-name')).opacity) === 1),
  };
  await njCtx.close();

  // === 8. MISSING VIDEO (404) FALLBACK ===
  const mvCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const mvp = await mvCtx.newPage();
  await mvp.route('**/videos/intro.mp4', (route) => route.fulfill({ status: 404, body: 'Not found' }));
  await mvp.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await mvp.waitForTimeout(1400);
  report.missingVideoFallback = {
    dataIntro: await mvp.evaluate(() => document.documentElement.getAttribute('data-intro')),
    overlayHidden: await mvp.evaluate(() => document.querySelector('[data-intro-overlay]')?.hidden),
    overflow: await mvp.evaluate(() => document.body.style.overflow),
    heroVisible: await mvp.evaluate(() => Number(getComputedStyle(document.querySelector('.hero-name')).opacity) === 1),
  };
  await mvCtx.close();

  // === 9. SLOW NETWORK (DELAYED VIDEO > 1.8s) FAIL-SAFE ===
  const snCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const snp = await snCtx.newPage();
  await snp.route('**/videos/intro.mp4', async (route) => {
    await new Promise((r) => setTimeout(r, 4000));
    await route.abort('timedout');
  });
  await snp.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await snp.waitForTimeout(2350);
  report.slowNetworkFallback = {
    dataIntroAt2350ms: await snp.evaluate(() => document.documentElement.getAttribute('data-intro')),
    overlayHiddenAt2350ms: await snp.evaluate(() => document.querySelector('[data-intro-overlay]')?.hidden),
    heroVisibleAt2350ms: await snp.evaluate(() => Number(getComputedStyle(document.querySelector('.hero-name')).opacity) === 1),
  };
  await snCtx.close();

  // === 10. MOBILE PORTRAIT 390x844, SMALL 320x568, LANDSCAPE 844x390 ===
  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mobp = await mobCtx.newPage();
  await mobp.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await mobp.waitForTimeout(1500);
  await mobp.screenshot({ path: path.join(SHOT_DIR, 'intro-mobile-390.png') });
  const skipBox = await mobp.locator('[data-intro-skip]').boundingBox();
  report.mobilePortrait = {
    videoFit: await mobp.evaluate(() => getComputedStyle(document.querySelector('[data-intro-video]')).objectFit),
    skipAccessible: Boolean(skipBox && skipBox.height >= 44 && skipBox.x >= 0 && skipBox.x + skipBox.width <= 390),
  };
  await mobp.locator('[data-intro-skip]').tap();
  await mobp.waitForTimeout(500);
  report.mobilePortrait.closedAfterTap = await mobp.evaluate(() => document.querySelector('[data-intro-overlay]')?.hidden);
  await mobCtx.close();

  for (const [key, vp] of [['mobileSmall', { width: 320, height: 568 }], ['mobileLandscape', { width: 844, height: 390 }]]) {
    const c = await browser.newContext({ viewport: vp, isMobile: true, hasTouch: true });
    const mp = await c.newPage();
    await mp.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
    await mp.waitForTimeout(800);
    const box = await mp.locator('[data-intro-skip]').boundingBox();
    report[key] = {
      skipAccessible: Boolean(box && box.height >= 44 && box.x >= 0 && box.x + box.width <= vp.width && box.y >= 0 && box.y + box.height <= vp.height),
      videoFit: await mp.evaluate(() => getComputedStyle(document.querySelector('[data-intro-video]')).objectFit),
    };
    await c.close();
  }

  fs.writeFileSync(path.join(SHOT_DIR, 'intro-verification.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
  server.close();
}

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { chromium } from 'playwright-core';

const DIST_DIR = path.resolve('dist');
const SHOT_DIR = path.resolve('verification-screenshots');
const VIDEO_DIR = path.join(SHOT_DIR, 'video-v4');
const AXE_SOURCE = fs.readFileSync(path.resolve('node_modules/axe-core/axe.min.js'), 'utf-8');
const CHROME_PATH = fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  : 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

fs.mkdirSync(SHOT_DIR, { recursive: true });
fs.rmSync(VIDEO_DIR, { recursive: true, force: true });
fs.mkdirSync(VIDEO_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let filePath = path.join(DIST_DIR, decodeURIComponent(reqUrl.pathname));
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        const notFound = path.join(DIST_DIR, '404.html');
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(fs.existsSync(notFound) ? fs.readFileSync(notFound) : 'Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

function walkFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

const report = {
  timestamp: new Date().toISOString(),
  privacyAudit: {},
  bundle: {},
  heroEntrance: {},
  rolesObserved: [],
  portraitInteraction: {},
  glowCursor: {},
  galleryWall: {},
  motionToggle: {},
  themeToggle: {},
  clientRouterLoops: [],
  mobileChecks: {},
  reducedMotionCheck: {},
  noJsCheck: {},
  webglFallbackCheck: {},
  axeAudits: {},
  viewports: [],
  consoleErrors: [],
  brokenLinks: [],
  videoRecording: null,
};

// Privacy & bundle check
const allFiles = walkFiles(DIST_DIR);
report.privacyAudit = {
  pdfsInDist: allFiles.filter((f) => f.toLowerCase().endsWith('.pdf')).map((f) => path.relative(DIST_DIR, f)),
  phoneHits: allFiles
    .filter((f) => /\.html$/i.test(f))
    .filter((f) => {
      const txt = fs.readFileSync(f, 'utf-8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '');
      const check = process.env.PRIVATE_PHONE_CHECK ? new RegExp(process.env.PRIVATE_PHONE_CHECK) : /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/;
      return check.test(txt);
    })
    .map((f) => path.relative(DIST_DIR, f)),
  internalDocs: allFiles
    .map((f) => path.relative(DIST_DIR, f))
    .filter((r) => ['CONTENT_AUDIT', 'PROJECT_RESEARCH', 'Jeevan_Portfolio_', 'Jeevan_Animations_'].some((k) => r.includes(k))),
};

let jsGz = 0;
let cssGz = 0;
for (const f of allFiles) {
  const buf = fs.readFileSync(f);
  if (f.endsWith('.js')) jsGz += zlib.gzipSync(buf).length;
  else if (f.endsWith('.css')) cssGz += zlib.gzipSync(buf).length;
}
report.bundle = {
  jsFiles: allFiles.filter((f) => f.endsWith('.js')).length,
  totalJsGzipKB: Number((jsGz / 1024).toFixed(2)),
  totalCssGzipKB: Number((cssGz / 1024).toFixed(2)),
};

const { server, baseUrl } = await startServer();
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
  ],
});

try {
  // === 1. DESKTOP RECORDED WALKTHROUGH (~24-28s) ===
  const vCtx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
    recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 800 } },
  });
  const p = await vCtx.newPage();
  p.on('console', (m) => { if (m.type() === 'error') report.consoleErrors.push({ url: p.url(), text: m.text() }); });
  p.on('pageerror', (e) => report.consoleErrors.push({ url: p.url(), text: String(e) }));

  // Fresh load choreography captures
  await p.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(220);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v4-hero-t220.png') });
  const t220Op = await p.evaluate(() => ({
    nameChar: getComputedStyle(document.querySelector('[data-char]')).opacity,
    actionBtn: getComputedStyle(document.querySelector('[data-hero-action]')).opacity,
  }));
  await p.waitForTimeout(1250);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v4-hero-settled.png') });
  report.heroEntrance = {
    t220Op,
    settledHeaderHeight: await p.locator('.site-nav').evaluate((el) => Math.round(el.getBoundingClientRect().height)),
    glowCanvasCount: await p.locator('.glow-cursor__canvas').count(),
    glowOverlayPointerEvents: await p.locator('.glow-cursor-overlay').evaluate((el) => getComputedStyle(el).pointerEvents),
    balatroState: await p.locator('[data-balatro]').getAttribute('data-webgl'),
  };

  // Capture initial role + TWO role changes (~6.5s total)
  const getActiveRole = () => p.evaluate(() => {
    const items = Array.from(document.querySelectorAll('[data-role-item]'));
    return items.find((el) => Number(getComputedStyle(el).opacity) > 0.5)?.textContent?.trim() ?? null;
  });
  report.rolesObserved.push(await getActiveRole());
  await p.waitForTimeout(2900);
  report.rolesObserved.push(await getActiveRole());
  await p.waitForTimeout(3200);
  report.rolesObserved.push(await getActiveRole());

  // Sweep GlowCursor across dark hero + capture trail & click burst!
  await p.mouse.move(180, 260, { steps: 10 });
  await p.mouse.move(380, 175, { steps: 14 });
  await p.mouse.move(580, 240, { steps: 12 });
  await p.mouse.move(740, 320, { steps: 10 });
  await p.waitForTimeout(120);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v4-glow-trail.png') });

  // Click burst over empty hero region (avoid links/buttons)
  await p.mouse.click(680, 420);
  await p.waitForTimeout(110);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v4-glow-burst.png') });
  const burstInfo = await p.evaluate(() => {
    const c = document.querySelector('.glow-cursor__canvas');
    if (!c) return { ok: false };
    return { ok: true, w: c.width, h: c.height, blend: getComputedStyle(c).mixBlendMode };
  });
  await p.waitForTimeout(1800);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v4-glow-faded.png') });
  report.glowCursor = { burstInfo, singleCanvas: (await p.locator('.glow-cursor__canvas').count()) === 1 };

  // Pointer interaction over portrait (tilt <= 5deg, rim shift <= 8px, bg parallax)
  const pBox = await p.locator('[data-portrait-stage]').boundingBox();
  const tilt0 = await p.locator('[data-portrait-tilt]').evaluate((el) => getComputedStyle(el).transform);
  const rim0 = await p.locator('[data-portrait-back]').evaluate((el) => getComputedStyle(el).transform);
  const bg0 = await p.locator('[data-portrait-bg]').evaluate((el) => getComputedStyle(el).transform);
  if (pBox) {
    await p.mouse.move(pBox.x + pBox.width * 0.9, pBox.y + pBox.height * 0.15, { steps: 14 });
    await p.waitForTimeout(550);
  }
  const tilt1 = await p.locator('[data-portrait-tilt]').evaluate((el) => getComputedStyle(el).transform);
  const rim1 = await p.locator('[data-portrait-back]').evaluate((el) => getComputedStyle(el).transform);
  const bg1 = await p.locator('[data-portrait-bg]').evaluate((el) => getComputedStyle(el).transform);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v4-hero-portrait-tilt.png') });
  report.portraitInteraction = {
    tiltChanged: tilt0 !== tilt1,
    rimChanged: rim0 !== rim1,
    bgChanged: bg0 !== bg1,
    tiltMatrix: tilt1,
    rimMatrix: rim1,
  };

  // Scroll to Selected projects angled wall
  await p.evaluate(() => window.scrollTo({ top: document.getElementById('work').offsetTop - 20, behavior: 'instant' }));
  await p.mouse.move(10, 10); // Move away from band so it runs
  await p.waitForTimeout(400);
  const wallT0 = await p.evaluate(() =>
    Array.from(document.querySelectorAll('.gm-track')).map((t) => getComputedStyle(t).transform)
  );
  await p.waitForTimeout(1000);
  const wallT1 = await p.evaluate(() =>
    Array.from(document.querySelectorAll('.gm-track')).map((t) => getComputedStyle(t).transform)
  );
  await p.screenshot({ path: path.join(SHOT_DIR, 'v4-desktop-work-dark.png') });

  // Verify hover pause on wall
  const bandBox = await p.locator('.projects-flow-band').boundingBox();
  if (bandBox) {
    await p.mouse.move(bandBox.x + bandBox.width * 0.72, bandBox.y + bandBox.height * 0.5, { steps: 8 });
    await p.waitForTimeout(180);
  }
  const hoverState = await p.locator('.gm-track').first().evaluate((el) => getComputedStyle(el).animationPlayState);
  const wallLinksInsideTracks = await p.locator('.gm-track a, .gm-track button').count();
  const groupCountPerRow = await p.locator('.gm-row').first().locator('.gm-group').count();
  report.galleryWall = {
    row0Moved: wallT0[0] !== wallT1[0],
    row1Moved: wallT0[1] !== wallT1[1],
    row2Moved: wallT0[2] !== wallT1[2],
    row0Delta: `${wallT0[0]} -> ${wallT1[0]}`,
    row1Delta: `${wallT0[1]} -> ${wallT1[1]}`,
    hoverPlayState: hoverState,
    focusableLinksInTracks: wallLinksInsideTracks,
    groupCountPerRow,
    thumbCount: await p.locator('.gm-tile img').count(),
  };

  // Pause motion / Resume motion toggle test
  await p.locator('[data-motion-toggle]').click();
  await p.waitForTimeout(250);
  const pausedState = {
    dataMotion: await p.evaluate(() => document.documentElement.getAttribute('data-motion')),
    glowCanvasCount: await p.locator('.glow-cursor__canvas').count(),
    wallPlayState: await p.locator('.gm-track').first().evaluate((el) => getComputedStyle(el).animationPlayState),
    btnLabel: await p.locator('[data-motion-label]').textContent(),
  };
  await p.locator('[data-motion-toggle]').click();
  await p.waitForTimeout(350);
  const resumedState = {
    dataMotion: await p.evaluate(() => document.documentElement.getAttribute('data-motion')),
    glowCanvasCount: await p.locator('.glow-cursor__canvas').count(),
    btnLabel: await p.locator('[data-motion-label]').textContent(),
  };
  report.motionToggle = { pausedState, resumedState };

  // Smooth scroll back to hero + inspect scrolled nav pill
  await p.locator('#experience').scrollIntoViewIfNeeded();
  await p.waitForTimeout(600);
  const tlScale = await p.locator('[data-timeline-line]').evaluate((el) => getComputedStyle(el).transform);
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await p.waitForTimeout(700);
  report.timelineScaleScrolled = tlScale;

  // Toggle theme twice (dark -> light -> dark) with circular reveal
  await p.locator('[data-theme-toggle]').click();
  await p.waitForTimeout(650);
  const tLight = await p.evaluate(() => document.documentElement.getAttribute('data-theme'));
  await p.screenshot({ path: path.join(SHOT_DIR, 'v4-desktop-hero-light.png') });
  await p.evaluate(() => window.scrollTo({ top: document.getElementById('work').offsetTop - 20, behavior: 'instant' }));
  await p.waitForTimeout(350);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v4-desktop-work-light.png') });
  await p.locator('[data-theme-toggle]').click();
  await p.waitForTimeout(650);
  const tDarkBack = await p.evaluate(() => document.documentElement.getAttribute('data-theme'));
  report.themeToggle = {
    afterFirstClick: tLight,
    afterSecondClick: tDarkBack,
    glowCanvasAfterToggles: await p.locator('.glow-cursor__canvas').count(),
  };

  // Open a case study and return 3 times (confirm single active cursor canvas!)
  for (let i = 1; i <= 3; i++) {
    await p.locator('a[href="/projects/clouddrift/"]').first().click();
    await p.waitForURL('**/projects/clouddrift/**');
    await p.waitForTimeout(350);
    const inProject = await p.locator('.glow-cursor__canvas').count();
    await p.locator('.brand-link').click();
    await p.waitForURL(baseUrl + '/');
    await p.waitForTimeout(450);
    const backHome = await p.locator('.glow-cursor__canvas').count();
    report.clientRouterLoops.push({ round: i, inProjectCanvasCount: inProject, backHomeCanvasCount: backHome });
  }

  // Final scroll through home for axe-core dark audit
  await p.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 520) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 350));
  });
  await p.addScriptTag({ content: AXE_SOURCE });
  const darkAxe = await p.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
  report.axeAudits['desktop-dark:/'] = darkAxe.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, target: v.nodes[0]?.target }));

  // Check light mode axe
  await p.locator('[data-theme-toggle]').click();
  await p.waitForTimeout(650);
  const lightAxe = await p.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
  report.axeAudits['desktop-light:/'] = lightAxe.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, target: v.nodes[0]?.target }));
  await p.locator('[data-theme-toggle]').click();
  await p.waitForTimeout(600);

  // Check case study interactions on /projects/clouddrift/
  await p.goto(baseUrl + '/projects/clouddrift/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(300);
  await p.locator('[data-demo-toggle]').click();
  report.cloudDriftDemo = await p.locator('[data-observed-value]').textContent();

  // Viewport matrix (320, 390, 768, 1024, 1440)
  for (const w of [320, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width: w, height: w < 600 ? 844 : 900 });
    await p.goto(baseUrl + '/', { waitUntil: 'networkidle' });
    await p.waitForTimeout(900);
    const ov = await p.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    }));
    report.viewports.push({ width: w, ...ov });
    if (w === 320) await p.screenshot({ path: path.join(SHOT_DIR, 'v4-mobile-320-hero.png') });
    if (w === 390) {
      await p.screenshot({ path: path.join(SHOT_DIR, 'v4-mobile-390-hero.png') });
      await p.evaluate(() => window.scrollTo({ top: document.getElementById('work').offsetTop - 96, behavior: 'instant' }));
      await p.waitForTimeout(350);
      await p.screenshot({ path: path.join(SHOT_DIR, 'v4-mobile-390-work.png') });
      const visibleRows = await p.evaluate(() =>
        Array.from(document.querySelectorAll('.gm-row')).filter((r) => getComputedStyle(r).display !== 'none').length
      );
      report.mobileChecks.galleryRowsAt390 = visibleRows;
    }
  }

  const videoObj = p.video();
  await vCtx.close();
  if (videoObj) {
    const raw = await videoObj.path();
    const out = path.join(SHOT_DIR, 'v4-animations-glowcursor.webm');
    fs.copyFileSync(raw, out);
    report.videoRecording = {
      path: 'verification-screenshots/v4-animations-glowcursor.webm',
      sizeKB: Number((fs.statSync(out).size / 1024).toFixed(1)),
    };
  }

  // === 2. TOUCH-ONLY MOBILE CONTEXT (confirm NO GlowCursor canvas!) ===
  const tCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const tp = await tCtx.newPage();
  await tp.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await tp.waitForTimeout(1000);
  report.mobileChecks.glowCanvasOnTouchDevice = await tp.locator('.glow-cursor__canvas').count();
  await tp.locator('[data-home-zoom]').first().tap();
  await tp.waitForTimeout(200);
  report.mobileChecks.touchLightboxOpened = await tp.locator('[data-home-lightbox]').evaluate((d) => d.open);
  await tp.locator('[data-home-lb-close]').tap();
  await tp.locator('[data-menu-toggle]').tap();
  const menuOpen = await tp.locator('[data-menu-toggle]').getAttribute('aria-expanded');
  await tp.keyboard.press('Escape');
  report.mobileChecks.menuOpenClose = {
    open: menuOpen,
    afterEsc: await tp.locator('[data-menu-toggle]').getAttribute('aria-expanded'),
  };
  await tp.addScriptTag({ content: AXE_SOURCE });
  const mAxe = await tp.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
  report.axeAudits['mobile-390:/'] = mAxe.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, target: v.nodes[0]?.target }));
  await tCtx.close();

  // === 3. REDUCED MOTION ===
  const rCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const rp = await rCtx.newPage();
  await rp.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await rp.waitForTimeout(450);
  report.reducedMotionCheck = await rp.evaluate(() => ({
    dataMotion: document.documentElement.getAttribute('data-motion'),
    glowCanvasCount: document.querySelectorAll('.glow-cursor__canvas').length,
    heroVisible: Number(getComputedStyle(document.querySelector('[data-hero-intro]')).opacity) === 1,
    wallAnimName: getComputedStyle(document.querySelector('.gm-track')).animationName,
  }));
  await rCtx.close();

  // === 4. NO-JS ===
  const nCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
  const np = await nCtx.newPage();
  await np.goto(baseUrl + '/', { waitUntil: 'load' });
  report.noJsCheck = await np.evaluate(() => ({
    nameVisible: Number(getComputedStyle(document.querySelector('.hero-name')).opacity) === 1,
    introVisible: Number(getComputedStyle(document.querySelector('[data-hero-intro]')).opacity) === 1,
    firstProjectVisible: Number(getComputedStyle(document.querySelector('[data-reveal-project]')).opacity) === 1,
  }));
  await nCtx.close();

  // === 5. WEBGL-UNAVAILABLE FALLBACK ===
  const wCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await wCtx.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, attrs) {
      if (type === 'webgl2' || type === 'webgl') return null;
      return orig.call(this, type, attrs);
    };
  });
  const wp = await wCtx.newPage();
  const webglErrors = [];
  wp.on('pageerror', (e) => webglErrors.push(String(e)));
  wp.on('console', (m) => { if (m.type() === 'error') webglErrors.push(m.text()); });
  await wp.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await wp.waitForTimeout(800);
  report.webglFallbackCheck = {
    glowCanvasCount: await wp.locator('.glow-cursor__canvas').count(),
    balatroWebglState: await wp.locator('[data-balatro]').getAttribute('data-webgl'),
    heroVisible: await wp.locator('.hero-name').isVisible(),
    errors: webglErrors,
  };
  await wCtx.close();

  fs.writeFileSync(path.join(SHOT_DIR, 'v4-verification.json'), JSON.stringify(report, null, 2), 'utf-8');
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
  server.close();
}

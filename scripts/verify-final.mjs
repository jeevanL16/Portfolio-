import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { chromium } from 'playwright-core';

const DIST_DIR = path.resolve('dist');
const SHOT_DIR = path.resolve('verification-screenshots');
const VIDEO_DIR = path.join(SHOT_DIR, 'video-v5');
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
  timelineScaleScrolled: null,
  themeToggle: {},
  clientRouterLoops: [],
  caseStudyChecks: {},
  projectsSearch: {},
  routesAudit: {},
  mobileChecks: {},
  reducedMotionCheck: {},
  noJsCheck: {},
  webglFallbackCheck: {},
  axeAudits: {},
  viewports: [],
  consoleErrors: [],
  brokenImages: [],
  brokenInternalLinks: [],
  videoRecording: null,
};

// 1. Privacy & bundle audit across dist/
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
  publicHtmlBannedPhrases: allFiles
    .filter((f) => f.endsWith('.html'))
    .flatMap((f) => {
      const txt = fs.readFileSync(f, 'utf-8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '');
      const bad = ['Member 1', 'Real UI', 'Synthetic preview', 'Development placeholder', 'Source of truth', 'Passionate tech', 'Results-driven', 'Hover to illuminate'];
      return bad.filter((b) => txt.toLowerCase().includes(b.toLowerCase())).map((b) => `${path.relative(DIST_DIR, f)}:${b}`);
    }),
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

const ROUTES = [
  '/',
  '/projects/',
  '/projects/pipelineguard/',
  '/projects/clouddrift/',
  '/projects/evara-rag/',
  '/projects/eventgenie/',
  '/resume/',
  '/non-existent-route-check/',
];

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

async function checkImagesAndLinks(page, routeLabel) {
  // Ensure lazy images below the fold load
  await page.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 600) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 250));
  });
  const res = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img')).map((img) => ({
      src: img.getAttribute('src') || '',
      complete: img.complete,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      loading: img.getAttribute('loading'),
    }));
    const internalLinks = Array.from(document.querySelectorAll('a[href]'))
      .map((a) => a.getAttribute('href') || '')
      .filter((h) => h.startsWith('/') && !h.startsWith('//'));
    return { imgs, internalLinks: [...new Set(internalLinks)] };
  });

  const broken = res.imgs.filter((i) => !i.complete || i.naturalWidth === 0);
  if (broken.length) report.brokenImages.push({ route: routeLabel, broken });

  const stuckLinks = [];
  for (const href of res.internalLinks) {
    const clean = href.split('#')[0];
    if (!clean) continue;
    let target = path.join(DIST_DIR, decodeURIComponent(clean));
    if (fs.existsSync(target) && fs.statSync(target).isDirectory()) target = path.join(target, 'index.html');
    if (!fs.existsSync(target)) stuckLinks.push(href);
  }
  if (stuckLinks.length) report.brokenInternalLinks.push({ route: routeLabel, stuckLinks });

  report.routesAudit[routeLabel] = {
    imgCount: res.imgs.length,
    brokenImgCount: broken.length,
    internalLinkCount: res.internalLinks.length,
    brokenLinkCount: stuckLinks.length,
  };
}

try {
  // === 1. DESKTOP RECORDED WALKTHROUGH ===
  const vCtx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
    recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 800 } },
  });
  const p = await vCtx.newPage();
  p.on('console', (m) => { if (m.type() === 'error') report.consoleErrors.push({ url: p.url(), text: m.text() }); });
  p.on('pageerror', (e) => report.consoleErrors.push({ url: p.url(), text: String(e) }));

  // Fresh hero choreography
  await p.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(240);
  const t240Op = await p.evaluate(() => ({
    nameChar: getComputedStyle(document.querySelector('[data-char]')).opacity,
    actionBtn: getComputedStyle(document.querySelector('[data-hero-action]')).opacity,
  }));
  await p.waitForTimeout(1300);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v5-desktop-home-hero.png') });
  report.heroEntrance = {
    t240Op,
    settledHeaderHeight: await p.locator('.site-nav').evaluate((el) => Math.round(el.getBoundingClientRect().height)),
    glowCanvasCount: await p.locator('.glow-cursor__canvas').count(),
    balatroState: await p.locator('[data-balatro]').getAttribute('data-webgl'),
    heroButtonCount: await p.locator('[data-hero-action]').count(),
    heroButtonsSingleRow: await p.evaluate(() => {
      const tops = Array.from(document.querySelectorAll('[data-hero-action]')).map((el) => Math.round(el.getBoundingClientRect().top));
      return tops.every((t) => Math.abs(t - tops[0]) <= 2);
    }),
  };

  // Observe rotating roles
  const getActiveRole = () => p.evaluate(() => {
    const items = Array.from(document.querySelectorAll('[data-role-item]'));
    return items.find((el) => Number(getComputedStyle(el).opacity) > 0.5)?.textContent?.trim() ?? null;
  });
  report.rolesObserved.push(await getActiveRole());
  await p.waitForTimeout(3000);
  report.rolesObserved.push(await getActiveRole());
  await p.waitForTimeout(3100);
  report.rolesObserved.push(await getActiveRole());

  // Sweep GlowCursor & click burst
  await p.mouse.move(160, 260, { steps: 10 });
  await p.mouse.move(380, 175, { steps: 12 });
  await p.mouse.move(580, 240, { steps: 10 });
  await p.mouse.click(680, 420);
  await p.waitForTimeout(100);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v5-glow-burst.png') });
  report.glowCursor = {
    singleCanvas: (await p.locator('.glow-cursor__canvas').count()) === 1,
    blendMode: await p.locator('.glow-cursor__canvas').evaluate((c) => getComputedStyle(c).mixBlendMode),
  };

  // Portrait tilt interaction
  const pBox = await p.locator('[data-portrait-stage]').boundingBox();
  const tilt0 = await p.locator('[data-portrait-tilt]').evaluate((el) => getComputedStyle(el).transform);
  const rim0 = await p.locator('[data-portrait-back]').evaluate((el) => getComputedStyle(el).transform);
  const bg0 = await p.locator('[data-portrait-bg]').evaluate((el) => getComputedStyle(el).transform);
  if (pBox) {
    await p.mouse.move(pBox.x + pBox.width * 0.9, pBox.y + pBox.height * 0.16, { steps: 14 });
    await p.waitForTimeout(550);
  }
  const tilt1 = await p.locator('[data-portrait-tilt]').evaluate((el) => getComputedStyle(el).transform);
  const rim1 = await p.locator('[data-portrait-back]').evaluate((el) => getComputedStyle(el).transform);
  const bg1 = await p.locator('[data-portrait-bg]').evaluate((el) => getComputedStyle(el).transform);
  report.portraitInteraction = {
    tiltChanged: tilt0 !== tilt1,
    rimChanged: rim0 !== rim1,
    bgChanged: bg0 !== bg1,
  };

  // Scroll to Selected Projects wall & verify drift + hover pause
  await p.evaluate(() => window.scrollTo({ top: document.getElementById('work').offsetTop - 20, behavior: 'instant' }));
  await p.mouse.move(10, 10);
  await p.waitForTimeout(450);
  const wallT0 = await p.evaluate(() => Array.from(document.querySelectorAll('.gm-track')).map((t) => getComputedStyle(t).transform));
  await p.waitForTimeout(950);
  const wallT1 = await p.evaluate(() => Array.from(document.querySelectorAll('.gm-track')).map((t) => getComputedStyle(t).transform));
  await p.screenshot({ path: path.join(SHOT_DIR, 'v5-desktop-home-work.png') });

  const bandBox = await p.locator('.projects-flow-band').boundingBox();
  if (bandBox) {
    await p.mouse.move(bandBox.x + bandBox.width * 0.72, bandBox.y + bandBox.height * 0.5, { steps: 8 });
    await p.waitForTimeout(180);
  }
  report.galleryWall = {
    row0Moved: wallT0[0] !== wallT1[0],
    row1Moved: wallT0[1] !== wallT1[1],
    row2Moved: wallT0[2] !== wallT1[2],
    hoverPlayState: await p.locator('.gm-track').first().evaluate((el) => getComputedStyle(el).animationPlayState),
    focusableLinksInTracks: await p.locator('.gm-track a, .gm-track button').count(),
    thumbCount: await p.locator('.gm-tile img').count(),
  };

  // Scroll to showcase cards (capture PipelineGuard + CloudDrift + EventGenie visible)
  await p.evaluate(() => window.scrollTo({ top: document.querySelector('.showcase-container').offsetTop - 30, behavior: 'instant' }));
  await p.waitForTimeout(600);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v5-desktop-projects-cards.png') });

  // Capture EventGenie card specifically on homepage
  const egCard = p.locator('.project-card').nth(3);
  await egCard.scrollIntoViewIfNeeded();
  await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v5-desktop-home-eventgenie-card.png') });

  // About & 8-group skills
  await p.locator('#about').scrollIntoViewIfNeeded();
  await p.waitForTimeout(650);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v5-desktop-about-skills.png') });

  // Experience & certs + expand one cert
  await p.locator('#experience').scrollIntoViewIfNeeded();
  await p.waitForTimeout(650);
  report.timelineScaleScrolled = await p.locator('[data-timeline-line]').evaluate((el) => getComputedStyle(el).transform);
  await p.locator('.cert-summary').first().click();
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v5-desktop-experience.png') });

  // Motion toggle test
  await p.locator('[data-motion-toggle]').click();
  await p.waitForTimeout(220);
  const pausedMotion = await p.evaluate(() => ({
    dataMotion: document.documentElement.getAttribute('data-motion'),
    glowCanvasCount: document.querySelectorAll('.glow-cursor__canvas').length,
    wallPlayState: getComputedStyle(document.querySelector('.gm-track')).animationPlayState,
  }));
  await p.locator('[data-motion-toggle]').click();
  await p.waitForTimeout(300);
  const resumedMotion = await p.evaluate(() => ({
    dataMotion: document.documentElement.getAttribute('data-motion'),
    glowCanvasCount: document.querySelectorAll('.glow-cursor__canvas').length,
  }));
  report.motionToggle = { pausedMotion, resumedMotion };

  // Scroll all the way down to trigger all reveals, capture full homepage dark, then jump to top via footer link
  await p.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 520) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 80));
    }
    await new Promise((r) => setTimeout(r, 250));
  });
  await p.screenshot({ path: path.join(SHOT_DIR, 'v5-desktop-home-full.png'), fullPage: true });

  // Footer Back to top check (wait for smooth scroll across ~5000px)
  await p.locator('.footer-top').click();
  await p.waitForTimeout(1500);
  report.backToTopScrollY = await p.evaluate(() => window.scrollY);

  // Dark axe check
  await p.addScriptTag({ content: AXE_SOURCE });
  const darkAxe = await p.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
  report.axeAudits['desktop-dark:/'] = darkAxe.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, target: v.nodes[0]?.target }));

  // Check images/links on homepage
  await checkImagesAndLinks(p, '/');

  // Toggle to LIGHT theme & verify circular transition + axe
  await p.locator('[data-theme-toggle]').click();
  await p.waitForTimeout(700);
  const tLight = await p.evaluate(() => document.documentElement.getAttribute('data-theme'));
  await p.screenshot({ path: path.join(SHOT_DIR, 'v5-desktop-home-light.png') });
  await p.evaluate(() => window.scrollTo({ top: document.getElementById('work').offsetTop - 20, behavior: 'instant' }));
  await p.waitForTimeout(350);
  await p.screenshot({ path: path.join(SHOT_DIR, 'v5-desktop-work-light.png') });
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await p.waitForTimeout(200);
  const lightAxe = await p.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
  report.axeAudits['desktop-light:/'] = lightAxe.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, target: v.nodes[0]?.target }));

  // Toggle back to DARK
  await p.locator('[data-theme-toggle]').click();
  await p.waitForTimeout(700);
  report.themeToggle = {
    afterFirstClick: tLight,
    afterSecondClick: await p.evaluate(() => document.documentElement.getAttribute('data-theme')),
    glowCanvasAfterToggles: await p.locator('.glow-cursor__canvas').count(),
  };

  // 3× ClientRouter round-trips
  for (let i = 1; i <= 3; i++) {
    await p.locator('a[href="/projects/clouddrift/"]').first().click();
    await p.waitForURL('**/projects/clouddrift/**');
    await p.waitForTimeout(300);
    const inProject = await p.locator('.glow-cursor__canvas').count();
    await p.locator('.brand-link').click();
    await p.waitForURL(baseUrl + '/');
    await p.waitForTimeout(380);
    const backHome = await p.locator('.glow-cursor__canvas').count();
    report.clientRouterLoops.push({ round: i, inProjectCanvasCount: inProject, backHomeCanvasCount: backHome });
  }

  // === Case studies walkthrough + screenshots + gallery zoom + reading progress ===
  for (const slug of ['pipelineguard', 'clouddrift', 'evara-rag', 'eventgenie']) {
    await p.goto(baseUrl + `/projects/${slug}/`, { waitUntil: 'networkidle' });
    await p.waitForTimeout(450);
    await checkImagesAndLinks(p, `/projects/${slug}/`);
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await p.waitForTimeout(250);
    if (slug === 'pipelineguard') {
      report.caseStudyChecks.heroShotAspect = await p.evaluate(() => {
        const r = document.querySelector('.hero-shot').getBoundingClientRect();
        return { width: Math.round(r.width), height: Math.round(r.height), ratio: Number((r.width / r.height).toFixed(3)) };
      });
    }
    await p.screenshot({ path: path.join(SHOT_DIR, `v5-desktop-${slug}.png`), fullPage: false });
    await p.screenshot({ path: path.join(SHOT_DIR, `v5-desktop-${slug}-full.png`), fullPage: true });
    await p.addScriptTag({ content: AXE_SOURCE });
    const cAxe = await p.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
    report.axeAudits[`desktop:/projects/${slug}/`] = cAxe.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, target: v.nodes[0]?.target }));
  }

  // Detailed CloudDrift interactive checks: reading progress + drift demo + gallery + zoom + Escape
  await p.goto(baseUrl + '/projects/clouddrift/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(350);
  await p.evaluate(() => window.scrollTo({ top: document.body.scrollHeight * 0.55, behavior: 'instant' }));
  await p.waitForTimeout(200);
  const rpTransform = await p.locator('[data-read-progress]').evaluate((el) => getComputedStyle(el).transform);
  await p.locator('[data-gallery="gal-clouddrift"]').scrollIntoViewIfNeeded();
  await p.waitForTimeout(250);
  const counterBefore = await p.locator('[data-gallery-counter]').textContent();
  await p.locator('[data-gallery-thumb="2"]').click();
  await p.waitForTimeout(200);
  const counterAfterThumb = await p.locator('[data-gallery-counter]').textContent();
  await p.locator('[data-gallery="gal-clouddrift"]').focus();
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(200);
  const counterAfterArrow = await p.locator('[data-gallery-counter]').textContent();
  await p.locator('[data-gallery="gal-clouddrift"] [data-lightbox-open]').first().click();
  await p.waitForTimeout(220);
  const dialogOpen = await p.locator('[data-lightbox-dialog]').evaluate((d) => d.open);
  await p.locator('[data-fs-zoom]').click();
  await p.waitForTimeout(260);
  const zoomed = await p.locator('[data-lightbox-media]').evaluate((el) => el.classList.contains('is-zoomed'));
  await p.screenshot({ path: path.join(SHOT_DIR, 'v5-desktop-gallery-zoomed.png') });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  const dialogAfterEsc = await p.locator('[data-lightbox-dialog]').evaluate((d) => d.open);

  await p.locator('[data-demo-toggle]').scrollIntoViewIfNeeded();
  await p.locator('[data-demo-toggle]').click();
  const observedAfterToggle = await p.locator('[data-observed-value]').textContent();

  report.caseStudyChecks = {
    ...report.caseStudyChecks,
    readingProgressTransformAt55pct: rpTransform,
    galleryCounterBefore: counterBefore?.trim(),
    galleryCounterAfterThumb: counterAfterThumb?.trim(),
    galleryCounterAfterArrow: counterAfterArrow?.trim(),
    fullscreenOpened: dialogOpen,
    fullscreenZoomed: zoomed,
    fullscreenClosedOnEsc: !dialogAfterEsc,
    cloudDriftDemoAfterToggle: observedAfterToggle?.trim(),
  };

  // === /projects/ Searchable Archive ===
  await p.goto(baseUrl + '/projects/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(400);
  await checkImagesAndLinks(p, '/projects/');
  await p.screenshot({ path: path.join(SHOT_DIR, 'v5-desktop-projects.png'), fullPage: true });
  await p.addScriptTag({ content: AXE_SOURCE });
  const prAxe = await p.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
  report.axeAudits['desktop:/projects/'] = prAxe.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, target: v.nodes[0]?.target }));

  await p.locator('[data-project-search]').fill('EventGenie');
  await p.waitForTimeout(150);
  const countEventGenie = await p.locator('[data-filter-count]').textContent();
  await p.locator('[data-project-search]').fill('');
  await p.locator('[data-filter-value="Security"]').click();
  await p.waitForTimeout(150);
  const countSecurity = await p.locator('[data-filter-count]').textContent();
  report.projectsSearch = { countEventGenie: countEventGenie?.trim(), countSecurity: countSecurity?.trim() };

  // === /resume/ ===
  await p.goto(baseUrl + '/resume/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(350);
  await checkImagesAndLinks(p, '/resume/');
  await p.screenshot({ path: path.join(SHOT_DIR, 'v5-desktop-resume.png'), fullPage: true });
  await p.addScriptTag({ content: AXE_SOURCE });
  const rAxe = await p.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
  report.axeAudits['desktop:/resume/'] = rAxe.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, target: v.nodes[0]?.target }));

  // === 404 check ===
  const nfRes = await p.goto(baseUrl + '/non-existent-route-check/', { waitUntil: 'networkidle' });
  report.routesAudit['/404'] = { status: nfRes?.status(), hasBackHome: await p.locator('a[href="/"]').count() > 0 };

  // === 9-Viewport Overflow Matrix ===
  for (const w of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
    const h = w < 600 ? 844 : w < 1100 ? 960 : 900;
    await p.setViewportSize({ width: w, height: h });
    await p.goto(baseUrl + '/', { waitUntil: 'networkidle' });
    await p.waitForTimeout(750);
    const ov = await p.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    }));
    report.viewports.push({ width: w, ...ov });
    if (w === 320) await p.screenshot({ path: path.join(SHOT_DIR, 'v5-mobile-320-hero.png') });
    if (w === 390) {
      await p.screenshot({ path: path.join(SHOT_DIR, 'v5-mobile-390-hero.png') });
      await p.evaluate(() => window.scrollTo({ top: document.getElementById('work').offsetTop - 96, behavior: 'instant' }));
      await p.waitForTimeout(300);
      await p.screenshot({ path: path.join(SHOT_DIR, 'v5-mobile-390-work.png') });
      await p.evaluate(async () => {
        for (let y = 0; y <= document.body.scrollHeight; y += 520) {
          window.scrollTo({ top: y, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 60));
        }
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
      await p.screenshot({ path: path.join(SHOT_DIR, 'v5-mobile-390-full.png'), fullPage: true });
    }
    if (w === 768) await p.screenshot({ path: path.join(SHOT_DIR, 'v5-tablet-768-hero.png') });
    if (w === 1920) await p.screenshot({ path: path.join(SHOT_DIR, 'v5-desktop-1920-hero.png') });
  }

  const videoObj = p.video();
  await vCtx.close();
  if (videoObj) {
    const raw = await videoObj.path();
    const out = path.join(SHOT_DIR, 'v5-final-portfolio.webm');
    fs.copyFileSync(raw, out);
    report.videoRecording = {
      path: 'verification-screenshots/v5-final-portfolio.webm',
      sizeKB: Number((fs.statSync(out).size / 1024).toFixed(1)),
    };
  }

  // === 2. TOUCH-ONLY MOBILE CONTEXT ===
  const tCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const tp = await tCtx.newPage();
  await tp.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await tp.waitForTimeout(800);
  report.mobileChecks.glowCanvasOnTouchDevice = await tp.locator('.glow-cursor__canvas').count();
  report.mobileChecks.galleryRowsAt390 = await tp.evaluate(() =>
    Array.from(document.querySelectorAll('.gm-row')).filter((r) => getComputedStyle(r).display !== 'none').length
  );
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

  // === 5. WEBGL FALLBACK ===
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
  await wp.waitForTimeout(700);
  report.webglFallbackCheck = {
    glowCanvasCount: await wp.locator('.glow-cursor__canvas').count(),
    balatroWebglState: await wp.locator('[data-balatro]').getAttribute('data-webgl'),
    heroVisible: await wp.locator('.hero-name').isVisible(),
    errors: webglErrors,
  };
  await wCtx.close();

  fs.writeFileSync(path.join(SHOT_DIR, 'v5-verification.json'), JSON.stringify(report, null, 2), 'utf-8');
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
  server.close();
}

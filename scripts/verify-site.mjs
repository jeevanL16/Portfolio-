import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { chromium } from 'playwright-core';

const DIST_DIR = path.resolve('dist');
const SHOT_DIR = path.resolve('verification-screenshots');
const VIDEO_DIR = path.join(SHOT_DIR, 'video');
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
  '.pdf': 'application/pdf',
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
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

const report = {
  timestamp: new Date().toISOString(),
  privacyAudit: {},
  bundleBudget: {},
  defaultTheme: null,
  animations: {},
  videoRecording: null,
  routes: {},
  viewports: [],
  interactions: {},
  noJsCloudDriftCheck: {},
  reducedMotionCheck: {},
  axeAudits: {},
  vitals: {},
  consoleErrors: [],
  brokenLinks: [],
};

// 1. Privacy & Bundle audit across ALL dist files
const allDistFiles = walkFiles(DIST_DIR);
const forbiddenNames = ['CONTENT_AUDIT.md', 'PROJECT_RESEARCH.md', 'Jeevan_Portfolio_Build', 'Jeevan_Portfolio_Redesign'];
const pdfsInDist = allDistFiles.filter((f) => f.toLowerCase().endsWith('.pdf')).map((f) => path.relative(DIST_DIR, f));
const leakedNames = allDistFiles
  .map((f) => path.relative(DIST_DIR, f))
  .filter((rel) => forbiddenNames.some((n) => rel.includes(n)));

const phonePattern = process.env.PRIVATE_PHONE_CHECK ? new RegExp(process.env.PRIVATE_PHONE_CHECK) : /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/;
const textFiles = allDistFiles.filter((f) => /\.html$/i.test(f));
const phoneLeaks = textFiles
  .filter((f) => {
    const txt = fs.readFileSync(f, 'utf-8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '');
    return phonePattern.test(txt);
  })
  .map((f) => path.relative(DIST_DIR, f));

report.privacyAudit = {
  forbiddenFilesInDist: leakedNames,
  pdfsInDist,
  phoneNumberInTextAssets: phoneLeaks,
};

let totalJsGzip = 0;
let totalCssGzip = 0;
for (const f of allDistFiles) {
  const buf = fs.readFileSync(f);
  if (f.endsWith('.js')) totalJsGzip += zlib.gzipSync(buf).length;
  else if (f.endsWith('.css')) totalCssGzip += zlib.gzipSync(buf).length;
}
report.bundleBudget = {
  externalJsFiles: allDistFiles.filter((f) => f.endsWith('.js')).length,
  totalJsGzipKB: Number((totalJsGzip / 1024).toFixed(2)),
  totalCssGzipKB: Number((totalCssGzip / 1024).toFixed(2)),
  projectImagesInDist: allDistFiles
    .map((f) => path.relative(DIST_DIR, f).replace(/\\/g, '/'))
    .filter((rel) => rel.startsWith('images/projects/')),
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

async function waitImagesReady(page) {
  await page.evaluate(async () => {
    await document.fonts?.ready;
    const pending = Array.from(document.querySelectorAll('img')).map(async (img) => {
      img.loading = 'eager';
      if (!img.complete) {
        await new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
          setTimeout(resolve, 4000);
        });
      }
      if (img.decode) {
        try { await img.decode(); } catch {}
      }
    });
    await Promise.all(pending);
  });
}

async function scrollRevealAll(page) {
  await page.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 460) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 650));
    window.scrollTo({ top: 0, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 200));
  });
}

try {
  // 2. LIVE ANIMATION VERIFICATION + .webm VIDEO RECORDING (Desktop 1280x720)
  const videoCtx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
    recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 720 } },
  });
  const vPage = await videoCtx.newPage();
  vPage.on('console', (msg) => {
    if (msg.type() === 'error') report.consoleErrors.push({ url: vPage.url(), text: msg.text() });
  });
  vPage.on('pageerror', (err) => {
    report.consoleErrors.push({ url: vPage.url(), text: String(err) });
  });

  await vPage.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await vPage.waitForTimeout(260);
  await vPage.screenshot({ path: path.join(SHOT_DIR, 'v3-anim-frame-1-entrance.png') });

  const reducedMotionDefault = await vPage.evaluate(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const roleBefore = await vPage.evaluate(() => {
    return Array.from(document.querySelectorAll('[data-role-item]')).map((el) => ({
      text: el.textContent?.trim(),
      opacity: Number(getComputedStyle(el).opacity),
      transform: getComputedStyle(el).transform,
    }));
  });

  await vPage.waitForTimeout(1050);
  await vPage.screenshot({ path: path.join(SHOT_DIR, 'v3-anim-frame-2-settled.png') });

  // Wait for role rotation (~2.7s interval)
  await vPage.waitForTimeout(2350);
  const roleAfter = await vPage.evaluate(() => {
    return Array.from(document.querySelectorAll('[data-role-item]')).map((el) => ({
      text: el.textContent?.trim(),
      opacity: Number(getComputedStyle(el).opacity),
      transform: getComputedStyle(el).transform,
    }));
  });
  await vPage.screenshot({ path: path.join(SHOT_DIR, 'v3-anim-frame-3-role-rotated.png') });

  // Measure portrait 3D mouse tilt & hover sweep
  const portraitBox = await vPage.locator('[data-portrait-stage]').boundingBox();
  const tiltBefore = await vPage.locator('[data-portrait-tilt]').evaluate((el) => getComputedStyle(el).transform);
  const backBefore = await vPage.locator('[data-portrait-back]').evaluate((el) => getComputedStyle(el).transform);

  if (portraitBox) {
    await vPage.mouse.move(portraitBox.x + portraitBox.width * 0.2, portraitBox.y + portraitBox.height * 0.25, { steps: 12 });
    await vPage.waitForTimeout(350);
    await vPage.mouse.move(portraitBox.x + portraitBox.width * 0.85, portraitBox.y + portraitBox.height * 0.22, { steps: 14 });
    await vPage.waitForTimeout(450);
  }
  const tiltDuring = await vPage.locator('[data-portrait-tilt]').evaluate((el) => getComputedStyle(el).transform);
  const backDuring = await vPage.locator('[data-portrait-back]').evaluate((el) => getComputedStyle(el).transform);
  const sheenOpacity = await vPage.locator('[data-portrait-sheen]').evaluate((el) => Number(getComputedStyle(el).opacity));
  await vPage.screenshot({ path: path.join(SHOT_DIR, 'v3-desktop-home-hero-tilt.png') });

  // Move mouse away and verify smooth reset
  await vPage.mouse.move(640, 680, { steps: 8 });
  await vPage.waitForTimeout(250);

  // Scroll down to Work (instant jump so boundingBox is settled), check GridMotion flow, trigger reveal, test hover 3D tilt
  await vPage.evaluate(() => {
    const el = document.getElementById('work');
    if (el) window.scrollTo({ top: el.offsetTop - 20, behavior: 'instant' });
  });
  await vPage.waitForTimeout(600);
  const gmRowBefore = await vPage.locator('.grid-motion__row').first().evaluate((el) => getComputedStyle(el).transform);
  await vPage.waitForTimeout(650);
  const gmRowAfter = await vPage.locator('.grid-motion__row').first().evaluate((el) => getComputedStyle(el).transform);
  const gmTileCount = await vPage.locator('.grid-motion__tile').count();
  const firstFrame = vPage.locator('[data-tilt-card]').first();
  await firstFrame.scrollIntoViewIfNeeded();
  await vPage.waitForTimeout(250);
  const fBox = await firstFrame.boundingBox();
  const frameTiltBefore = await firstFrame.evaluate((el) => getComputedStyle(el).transform);
  if (fBox) {
    await vPage.mouse.move(fBox.x + fBox.width * 0.25, fBox.y + fBox.height * 0.3, { steps: 6 });
    await vPage.waitForTimeout(150);
    await vPage.mouse.move(fBox.x + fBox.width * 0.82, fBox.y + fBox.height * 0.28, { steps: 10 });
    await vPage.waitForTimeout(400);
  }
  const frameTiltDuring = await firstFrame.evaluate((el) => getComputedStyle(el).transform);
  const firstProjectOpacity = await vPage.locator('[data-reveal-project]').first().evaluate((el) => Number(getComputedStyle(el).opacity));

  // Scroll further to Experience timeline & measure scroll-drawn line scaleY
  await vPage.locator('#about').scrollIntoViewIfNeeded();
  await vPage.waitForTimeout(700);
  const tlScaleStart = await vPage.locator('[data-timeline-line]').evaluate((el) => getComputedStyle(el).transform);
  await vPage.locator('#experience').scrollIntoViewIfNeeded();
  await vPage.waitForTimeout(800);
  await vPage.evaluate(() => window.scrollBy({ top: 380, behavior: 'smooth' }));
  await vPage.waitForTimeout(750);
  const tlScaleMid = await vPage.locator('[data-timeline-line]').evaluate((el) => getComputedStyle(el).transform);

  // Toggle theme dark -> light -> dark
  await vPage.locator('.nav-desktop [data-theme-toggle]').click();
  await vPage.waitForTimeout(450);
  const themeLightCheck = await vPage.evaluate(() => document.documentElement.getAttribute('data-theme'));
  await vPage.locator('.nav-desktop [data-theme-toggle]').click();
  await vPage.waitForTimeout(400);

  // Navigate via Astro ClientRouter to CloudDrift case study & interact
  await vPage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await vPage.locator('a[href="/projects/clouddrift/"]').first().click();
  await vPage.waitForURL('**/projects/clouddrift/**');
  await vPage.waitForTimeout(600);
  await vPage.locator('[data-demo-toggle]').scrollIntoViewIfNeeded();
  await vPage.waitForTimeout(350);
  await vPage.locator('[data-demo-toggle]').click();
  await vPage.waitForTimeout(550);
  const demoAfterNav = {
    observed: await vPage.locator('[data-observed-value]').textContent(),
    status: await vPage.locator('[data-demo-status-label]').textContent(),
  };
  await vPage.locator('#cd-scen-iam-tab').click();
  await vPage.waitForTimeout(350);

  // Return home via brand link (verify ClientRouter re-initializes animations!)
  await vPage.locator('.brand-link').click();
  await vPage.waitForURL(baseUrl + '/');
  await vPage.waitForTimeout(650);
  const homeAfterReturn = await vPage.evaluate(() => ({
    heroOpacity: Number(getComputedStyle(document.querySelector('[data-hero-intro]')).opacity),
    activeRoles: document.querySelectorAll('[data-role-item]').length,
  }));

  const balatroInfo = await vPage.evaluate(() => {
    const root = document.querySelector('[data-balatro]');
    const canvas = document.querySelector('[data-balatro-canvas]');
    return {
      mounted: Boolean(root && canvas),
      webglState: root?.getAttribute('data-webgl') ?? 'unavailable',
      canvasWidth: canvas?.width ?? 0,
      canvasHeight: canvas?.height ?? 0,
    };
  });

  const videoObj = vPage.video();
  await videoCtx.close();
  if (videoObj) {
    const rawPath = await videoObj.path();
    const targetPath = path.join(SHOT_DIR, 'v3-portfolio-animations.webm');
    fs.copyFileSync(rawPath, targetPath);
    const stat = fs.statSync(targetPath);
    report.videoRecording = {
      path: 'verification-screenshots/v3-portfolio-animations.webm',
      sizeKB: Number((stat.size / 1024).toFixed(1)),
    };
  }

  const activeBefore = roleBefore.find((r) => r.opacity > 0.5)?.text;
  const activeAfter = roleAfter.find((r) => r.opacity > 0.5)?.text;

  report.animations = {
    balatro: balatroInfo,
    gridMotion: {
      tileCount: gmTileCount,
      flowChanged: gmRowBefore !== gmRowAfter,
      rowBefore: gmRowBefore,
      rowAfter: gmRowAfter,
    },
    reducedMotionDefault,
    roleRotationChanged: activeBefore !== activeAfter,
    roleBeforeActive: activeBefore,
    roleAfterActive: activeAfter,
    portraitTiltChanged: tiltBefore !== tiltDuring,
    portraitTiltBefore: tiltBefore,
    portraitTiltDuring: tiltDuring,
    portraitBackParallaxChanged: backBefore !== backDuring,
    portraitSheenOpacityOnHover: sheenOpacity,
    projectFrameTiltChanged: frameTiltBefore !== frameTiltDuring,
    firstProjectRevealedOpacity: firstProjectOpacity,
    timelineLineBeforeScroll: tlScaleStart,
    timelineLineScrolled: tlScaleMid,
    timelineLineChanged: tlScaleStart !== tlScaleMid,
    themeToggleInVideo: themeLightCheck,
    clientRouterCloudDriftDemo: demoAfterNav,
    clientRouterHomeReturn: homeAfterReturn,
  };

  // 3. FULL ROUTE, SCREENSHOT, AXE-CORE & OVERFLOW AUDIT (1440x900)
  const routesToCheck = [
    '/',
    '/projects/',
    '/projects/pipelineguard/',
    '/projects/clouddrift/',
    '/projects/evara-rag/',
    '/projects/eventgenie/',
    '/resume/',
  ];

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') report.consoleErrors.push({ url: page.url(), text: msg.text() });
  });
  page.on('pageerror', (err) => {
    report.consoleErrors.push({ url: page.url(), text: String(err) });
  });

  const internalHrefs = new Set();

  for (const route of routesToCheck) {
    const res = await page.goto(baseUrl + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(route === '/' ? 1150 : 350);
    await waitImagesReady(page);

    if (route === '/') {
      report.defaultTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      await page.screenshot({ path: path.join(SHOT_DIR, 'v3-desktop-home-hero.png') });
      await page.locator('#work').scrollIntoViewIfNeeded();
      await page.waitForTimeout(900);
      await page.screenshot({ path: path.join(SHOT_DIR, 'v3-desktop-home-work.png') });
    }

    await scrollRevealAll(page);
    await page.waitForTimeout(300);

    const metrics = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img')).map((img) => ({
        src: img.getAttribute('src'),
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
      }));
      const hrefs = Array.from(document.querySelectorAll('a[href]'))
        .map((a) => a.getAttribute('href') || '')
        .filter((h) => h.startsWith('/') && !h.startsWith('//'));
      const stuckHidden = Array.from(document.querySelectorAll('[data-reveal-project], [data-reveal-heading], [data-reveal-cert], [data-timeline-item]')).filter(
        (el) => Number(getComputedStyle(el).opacity) < 0.9
      ).length;
      return {
        title: document.title,
        h1Count: document.querySelectorAll('h1').length,
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        brokenImgs: imgs.filter((i) => !i.complete || i.naturalWidth === 0),
        imgCount: imgs.length,
        stuckHiddenElements: stuckHidden,
        hrefs,
      };
    });

    metrics.hrefs.forEach((h) => internalHrefs.add(h.split('#')[0]));
    report.routes[route] = {
      status: res?.status(),
      title: metrics.title,
      h1Count: metrics.h1Count,
      overflowX: metrics.overflowX,
      imgCount: metrics.imgCount,
      brokenImgs: metrics.brokenImgs,
      stuckHiddenElements: metrics.stuckHiddenElements,
    };

    await page.addScriptTag({ content: AXE_SOURCE });
    const axe = await page.evaluate(async () =>
      window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      })
    );
    report.axeAudits[`desktop:${route}`] = {
      violations: axe.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.length,
        sampleTarget: v.nodes[0]?.target,
      })),
    };

    if (route === '/') {
      await page.screenshot({ path: path.join(SHOT_DIR, 'v3-desktop-home-full.png'), fullPage: true });
    } else if (route === '/projects/pipelineguard/') {
      await page.screenshot({ path: path.join(SHOT_DIR, 'v3-desktop-pipelineguard.png'), fullPage: true });
    } else if (route === '/projects/clouddrift/') {
      await page.screenshot({ path: path.join(SHOT_DIR, 'v3-desktop-clouddrift.png'), fullPage: true });
    } else if (route === '/projects/evara-rag/') {
      await page.screenshot({ path: path.join(SHOT_DIR, 'v3-desktop-evara.png'), fullPage: true });
    } else if (route === '/projects/eventgenie/') {
      await page.screenshot({ path: path.join(SHOT_DIR, 'v3-desktop-eventgenie.png'), fullPage: true });
    } else if (route === '/projects/') {
      await page.screenshot({ path: path.join(SHOT_DIR, 'v3-desktop-projects.png'), fullPage: true });
    } else if (route === '/resume/') {
      await page.screenshot({ path: path.join(SHOT_DIR, 'v3-desktop-resume.png'), fullPage: true });
    }
  }

  for (const href of internalHrefs) {
    if (!href) continue;
    const checkRes = await fetch(baseUrl + href);
    if (checkRes.status !== 200) report.brokenLinks.push({ href, status: checkRes.status });
  }

  // 404 check
  const notFoundRes = await page.goto(baseUrl + '/this-route-does-not-exist/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
  report.routes['/404'] = { status: notFoundRes?.status(), title: await page.title() };
  await page.screenshot({ path: path.join(SHOT_DIR, 'v3-desktop-404.png') });

  // Light theme toggle, persistence, axe audit, screenshot
  await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1050);
  await waitImagesReady(page);
  report.vitals.desktop = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let lcp = 0;
        let cls = 0;
        try {
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            if (entries.length) lcp = entries[entries.length - 1].startTime;
          }).observe({ type: 'largest-contentful-paint', buffered: true });
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
              if (!e.hadRecentInput) cls += e.value;
            }
          }).observe({ type: 'layout-shift', buffered: true });
        } catch {}
        setTimeout(() => resolve({ lcpMs: Math.round(lcp), cls: Number(cls.toFixed(4)) }), 250);
      })
  );

  await page.locator('.nav-desktop [data-theme-toggle]').click();
  await page.waitForTimeout(450);
  const lightAfterClick = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1050);
  await scrollRevealAll(page);
  await page.waitForTimeout(400);
  const lightAfterReload = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  await page.addScriptTag({ content: AXE_SOURCE });
  const lightAxe = await page.evaluate(async () =>
    window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
  );
  report.axeAudits['desktop-light:/'] = {
    violations: lightAxe.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, sampleTarget: v.nodes[0]?.target })),
  };
  await page.screenshot({ path: path.join(SHOT_DIR, 'v3-desktop-home-light.png') });
  await page.locator('.nav-desktop [data-theme-toggle]').click();
  report.interactions.themeToggle = { lightAfterClick, lightAfterReload };

  // Homepage fullscreen lightbox + Copy email
  await page.locator('[data-home-zoom]').first().click();
  await page.waitForTimeout(200);
  const homeLbOpen = await page.locator('[data-home-lightbox]').evaluate((d) => d.open);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const homeLbClosed = await page.locator('[data-home-lightbox]').evaluate((d) => !d.open);

  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.locator('[data-copy-email]').click();
  await page.waitForTimeout(150);
  report.interactions.copyEmail = {
    buttonLabel: await page.locator('[data-copy-label]').textContent(),
    statusText: await page.locator('[data-copy-status]').textContent(),
  };
  report.interactions.homeLightbox = { open: homeLbOpen, closed: homeLbClosed };

  // CloudDrift direct page interactions
  await page.goto(baseUrl + '/projects/clouddrift/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await page.locator('[data-demo-toggle]').click();
  await page.waitForTimeout(250);
  const driftChanged = {
    observed: await page.locator('[data-observed-value]').textContent(),
    status: await page.locator('[data-demo-status-label]').textContent(),
    btn: await page.locator('[data-demo-toggle]').textContent(),
  };
  await page.locator('[data-demo-toggle]').click();
  await page.waitForTimeout(200);
  const driftReset = {
    observed: await page.locator('[data-observed-value]').textContent(),
    status: await page.locator('[data-demo-status-label]').textContent(),
  };
  await page.locator('#cd-scen-iam-tab').click();
  const iamVisible = await page.locator('#cd-scen-iam-panel').isVisible();
  await page.locator('#arch-clouddrift-tab-scan').focus();
  await page.keyboard.press('ArrowRight');
  const archFocused = await page.evaluate(() => document.activeElement?.id);
  await page.locator('[data-lightbox-open]').first().click();
  await page.waitForTimeout(150);
  const lightboxOpen = await page.locator('[data-lightbox-dialog]').evaluate((d) => d.open);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const lightboxClosed = await page.locator('[data-lightbox-dialog]').evaluate((d) => !d.open);

  report.interactions.cloudDriftCaseStudy = {
    driftChanged,
    driftReset,
    iamVisible,
    archFocused,
    lightboxOpen,
    lightboxClosed,
  };

  // Projects filter
  await page.goto(baseUrl + '/projects/', { waitUntil: 'networkidle' });
  await page.locator('[data-filter-value="Security"]').click();
  report.interactions.projectsFilter = {
    securityCases: await page.locator('[data-filter-list] > article:visible').count(),
    countText: await page.locator('[data-filter-count]').textContent(),
  };

  // Viewport matrix (320, 390, 768, 1024, 1440)
  for (const w of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width: w, height: w < 600 ? 844 : 900 });
    await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1100);
    await waitImagesReady(page);
    await scrollRevealAll(page);
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      hasOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    }));
    report.viewports.push({ width: w, ...overflow });

    if (w === 320) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'v3-mobile-320-hero.png') });
    }
    if (w === 390) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'v3-mobile-390-hero.png') });
      await page.screenshot({ path: path.join(SHOT_DIR, 'v3-mobile-390-full.png'), fullPage: true });
      await page.addScriptTag({ content: AXE_SOURCE });
      const mobileAxe = await page.evaluate(async () =>
        window.axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
        })
      );
      report.axeAudits['mobile-390:/'] = {
        violations: mobileAxe.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, sampleTarget: v.nodes[0]?.target })),
      };
      await page.locator('[data-menu-toggle]').click();
      const before = await page.locator('[data-menu-toggle]').getAttribute('aria-expanded');
      await page.keyboard.press('Escape');
      const after = await page.locator('[data-menu-toggle]').getAttribute('aria-expanded');
      const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-menu-toggle') !== null);
      report.interactions.mobileMenu = { before, after, focused };
    }
  }
  await ctx.close();

  // Mobile touch context check (separate fresh context with hasTouch: true)
  const touchCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const tPage = await touchCtx.newPage();
  await tPage.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await tPage.waitForTimeout(1050);
  await tPage.locator('[data-home-zoom]').first().tap();
  await tPage.waitForTimeout(200);
  const touchLbOpen = await tPage.locator('[data-home-lightbox]').evaluate((d) => d.open);
  await tPage.locator('[data-home-lb-close]').tap();
  const touchLbClosed = await tPage.locator('[data-home-lightbox]').evaluate((d) => !d.open);
  report.interactions.mobileTouchLightbox = { touchLbOpen, touchLbClosed };
  await touchCtx.close();

  // No-JS CloudDrift check
  const noJsCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
  const noJsPage = await noJsCtx.newPage();
  await noJsPage.goto(baseUrl + '/projects/clouddrift/', { waitUntil: 'load' });
  report.noJsCloudDriftCheck = await noJsPage.evaluate(() => ({
    toggleHidden: getComputedStyle(document.querySelector('[data-demo-toggle]')).display === 'none',
    noscriptVisible: Boolean(document.querySelector('.noscript-comparison')),
  }));
  await noJsCtx.close();

  // Reduced motion check
  const rmCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const rmPage = await rmCtx.newPage();
  await rmPage.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await rmPage.waitForTimeout(400);
  report.reducedMotionCheck = await rmPage.evaluate(() => ({
    matchesReduce: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    heroVisibleImmediately: Number(getComputedStyle(document.querySelector('[data-hero-intro]')).opacity) === 1,
    projectsVisibleImmediately: Number(getComputedStyle(document.querySelector('[data-reveal-project]')).opacity) === 1,
  }));
  await rmCtx.close();

  report.consoleErrors = report.consoleErrors.filter(
    (e) => !(e.url.includes('this-route-does-not-exist') && e.text.includes('404'))
  );

  fs.writeFileSync(path.join(SHOT_DIR, 'v3-verification.json'), JSON.stringify(report, null, 2), 'utf-8');
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
  server.close();
}

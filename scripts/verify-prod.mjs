import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { chromium } from 'playwright-core';

const DIST_DIR = path.resolve('dist');
const SHOT_DIR = path.resolve('verification-screenshots');
const AXE_SOURCE = fs.readFileSync(path.resolve('node_modules/axe-core/axe.min.js'), 'utf-8');
const CHROME_PATH = fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  : 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

fs.mkdirSync(SHOT_DIR, { recursive: true });

// Parse dist/_headers so local test server sends the exact production headers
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
      if (idx > 0) {
        current.headers[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      }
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

const headerRules = parseHeadersFile(path.join(DIST_DIR, '_headers'));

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

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      if (req.method === 'POST') {
        // Real static server rejects POST cleanly (tests unmocked failure path)
        res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', ...headersForPath(headerRules, reqUrl.pathname) });
        res.end('Method Not Allowed');
        return;
      }
      let filePath = path.join(DIST_DIR, decodeURIComponent(reqUrl.pathname));
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      const hdrs = headersForPath(headerRules, reqUrl.pathname);
      if (!fs.existsSync(filePath)) {
        const notFound = path.join(DIST_DIR, '404.html');
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', ...hdrs });
        res.end(fs.existsSync(notFound) ? fs.readFileSync(notFound) : 'Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', ...hdrs });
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

const allDist = walkFiles(DIST_DIR);
const report = {
  timestamp: new Date().toISOString(),
  privacyAndDistAudit: {
    pdfs: allDist.filter((f) => f.toLowerCase().endsWith('.pdf')).map((f) => path.relative(DIST_DIR, f)),
    sourceMaps: allDist.filter((f) => f.toLowerCase().endsWith('.map')).map((f) => path.relative(DIST_DIR, f)),
    envFiles: allDist.filter((f) => path.basename(f).startsWith('.env')).map((f) => path.relative(DIST_DIR, f)),
    phoneHits: allDist
      .filter((f) => /\.html$/i.test(f))
      .filter((f) => {
        const txt = fs.readFileSync(f, 'utf-8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '');
        const check = process.env.PRIVATE_PHONE_CHECK ? new RegExp(process.env.PRIVATE_PHONE_CHECK) : /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/;
        return check.test(txt);
      })
      .map((f) => path.relative(DIST_DIR, f)),
    secretHits: allDist
      .filter((f) => /\.(html|css|js|json|xml|txt)$/i.test(f))
      .filter((f) => /AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|BEGIN (RSA|PRIVATE) KEY/.test(fs.readFileSync(f, 'utf-8')))
      .map((f) => path.relative(DIST_DIR, f)),
    internalDocs: allDist
      .map((f) => path.relative(DIST_DIR, f))
      .filter((r) => ['CONTENT_AUDIT', 'PROJECT_RESEARCH', 'Jeevan_Portfolio_', 'Jeevan_Animations_'].some((k) => r.includes(k))),
  },
  cspHeaderPresent: Boolean(headersForPath(headerRules, '/')['Content-Security-Policy']),
  cspScriptUnsafeInline: (headersForPath(headerRules, '/')['Content-Security-Policy'] || '').includes("script-src") && /script-src[^;]*'unsafe-inline'/.test(headersForPath(headerRules, '/')['Content-Security-Policy'] || ''),
  cspScriptUnsafeEval: /'unsafe-eval'/.test(headersForPath(headerRules, '/')['Content-Security-Policy'] || ''),
  cspViolations: [],
  consoleErrors: [],
  contactFormTests: {},
  viewports10: [],
  mobileJsAudit: {},
  desktopHydrationAudit: {},
  axeAudits: {},
  seoCheck: {},
  noJsFormCheck: {},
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
  // === 1. DESKTOP CSP + FULL ROUTE + CONTACT FORM TESTS ===
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();

  page.on('console', (m) => {
    const t = m.text();
    if (/Content Security Policy|CSP/i.test(t)) report.cspViolations.push({ url: page.url(), text: t });
    else if (m.type() === 'error') report.consoleErrors.push({ url: page.url(), text: t });
  });
  page.on('pageerror', (e) => report.consoleErrors.push({ url: page.url(), text: String(e) }));

  await page.addInitScript(() => {
    try { sessionStorage.setItem('jl-intro-seen', '1'); } catch {}
    document.addEventListener('securitypolicyviolation', (e) => {
      window.__cspEvents = window.__cspEvents || [];
      window.__cspEvents.push({ directive: e.effectiveDirective, blocked: e.blockedURI, source: e.sourceFile });
    });
  });

  // Visit ALL routes & test ClientRouter + theme + GlowCursor + Balatro under strict hashed CSP!
  for (const r of ['/', '/projects/', '/projects/pipelineguard/', '/projects/clouddrift/', '/projects/evara-rag/', '/projects/eventgenie/', '/resume/', '/message-sent/']) {
    await page.goto(baseUrl + r, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const ev = await page.evaluate(() => window.__cspEvents || []);
    if (ev.length) report.cspViolations.push({ route: r, events: ev });
  }
  await page.goto(baseUrl + '/message-sent/', { waitUntil: 'networkidle' });
  report.contactFormTests.messageSentPage = await page.evaluate(() => ({
    hasMarker: Boolean(document.querySelector('[data-contact-success-page="true"]')),
    robotsMeta: document.querySelector('meta[name="robots"]')?.getAttribute('content'),
    heading: document.querySelector('h1')?.textContent?.trim(),
  }));

  // Return to home & inspect desktop hydration + SEO + Balatro + GlowCursor + theme toggle
  await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await page.mouse.move(400, 300, { steps: 6 });
  await page.waitForTimeout(1200);
  report.desktopHydrationAudit = {
    glowCanvasCount: await page.locator('.glow-cursor__canvas').count(),
    balatroState: await page.locator('[data-balatro]').getAttribute('data-webgl'),
    heroPortraitFetchPriority: await page.locator('.portrait-photo').getAttribute('fetchpriority'),
  };
  report.seoCheck = await page.evaluate(() => ({
    title: document.title,
    hasDesc: Boolean(document.querySelector('meta[name="description"]')?.content),
    ogImage: document.querySelector('meta[property="og:image"]')?.content,
    ogSiteName: document.querySelector('meta[property="og:site_name"]')?.content,
    twitterCard: document.querySelector('meta[name="twitter:card"]')?.content,
    hasJsonLd: Boolean(document.querySelector('script[type="application/ld+json"]')),
  }));

  // Theme switch under CSP
  await page.locator('[data-theme-toggle]').click();
  await page.waitForTimeout(650);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await page.waitForTimeout(550);
  await page.screenshot({ path: path.join(SHOT_DIR, 'v6-contact-light.png') });

  // Switch back to dark for main contact tests
  await page.locator('[data-theme-toggle]').click();
  await page.waitForTimeout(650);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(SHOT_DIR, 'v6-contact-desktop.png') });

  // Netlify attributes & allowlist check
  report.contactFormTests.netlifyAttributes = await page.evaluate(() => {
    const f = document.querySelector('[data-contact-form]');
    const opts = Array.from(f.querySelectorAll('#cf-reason option')).map((o) => o.value).filter(Boolean);
    return {
      name: f.getAttribute('name'),
      dataNetlify: f.getAttribute('data-netlify'),
      honeypot: f.getAttribute('netlify-honeypot'),
      hasFormNameInput: Boolean(f.querySelector('input[name="form-name"][value="contact"]')),
      hasHoneypotInput: Boolean(f.querySelector('input[name="bot-field"]')),
      optionCount: opts.length,
      options: opts,
    };
  });

  // Test copy email
  await page.locator('[data-copy-email]').click();
  await page.waitForTimeout(150);
  report.contactFormTests.copyStatus = (await page.locator('[data-copy-status]').textContent())?.trim();

  // Wait > 1.3s since page load for time-based bot guard
  await page.waitForTimeout(1300);

  // Test empty submit -> shows errors & focuses cf-name
  await page.locator('[data-submit-btn]').click();
  await page.waitForTimeout(150);
  report.contactFormTests.emptySubmit = {
    focusedId: await page.evaluate(() => document.activeElement?.id),
    nameErr: (await page.locator('[data-error-for="name"]').textContent())?.trim(),
    emailErr: (await page.locator('[data-error-for="email"]').textContent())?.trim(),
    reasonErr: (await page.locator('[data-error-for="reason"]').textContent())?.trim(),
    msgErr: (await page.locator('[data-error-for="message"]').textContent())?.trim(),
    nameInvalidAttr: await page.locator('#cf-name').getAttribute('aria-invalid'),
  };

  // Test XSS + invalid email + short message validation
  await page.fill('#cf-name', '<script>window.__xss=1</script>');
  await page.fill('#cf-email', 'not-an-email');
  await page.fill('#cf-message', 'Hi');
  await page.locator('[data-submit-btn]').click();
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(SHOT_DIR, 'v6-contact-validation.png') });
  report.contactFormTests.invalidAndXss = {
    xssRan: await page.evaluate(() => window.__xss === 1),
    nameErr: (await page.locator('[data-error-for="name"]').textContent())?.trim(),
    emailErr: (await page.locator('[data-error-for="email"]').textContent())?.trim(),
    msgErr: (await page.locator('[data-error-for="message"]').textContent())?.trim(),
  };

  // Test honeypot blocks POST silently
  let postHits = 0;
  await page.route(baseUrl + '/', async (route) => {
    if (route.request().method() === 'POST') {
      postHits++;
      await route.fulfill({ status: 500, body: 'Server error' });
    } else {
      await route.continue();
    }
  });
  await page.fill('#cf-name', 'Renée Müller-Köhler');
  await page.fill('#cf-email', 'renee@example.org');
  await page.fill('#cf-org', 'Example Labs');
  await page.selectOption('#cf-reason', 'Internship opportunity');
  await page.fill('#cf-message', 'Hello Jeevan, I saw your CloudDrift case study and would like to discuss a summer internship.');
  const charCountVal = (await page.locator('[data-char-count]').textContent())?.trim();
  await page.evaluate(() => { document.querySelector('input[name="bot-field"]').value = 'spam-bot'; });
  await page.locator('[data-submit-btn]').click();
  await page.waitForTimeout(200);
  const honeypotBlocked = postHits === 0;
  await page.evaluate(() => { document.querySelector('input[name="bot-field"]').value = ''; });

  // Test 500 error preserves fields & shows mailto fallback (no fake success!)
  await page.locator('[data-submit-btn]').click();
  await page.waitForTimeout(300);
  report.contactFormTests.serverError500 = {
    postHits,
    alertVisible: !(await page.locator('[data-form-alert]').evaluate((el) => el.hidden)),
    successHidden: await page.locator('[data-form-success]').evaluate((el) => el.hidden),
    namePreserved: await page.inputValue('#cf-name'),
    mailtoHref: await page.locator('[data-alert-mailto]').getAttribute('href'),
    charCount: charCountVal,
    honeypotBlocked,
  };

  // Test mocked network abort preserves fields
  await page.unroute(baseUrl + '/');
  await page.route(baseUrl + '/', async (route) => {
    if (route.request().method() === 'POST') await route.abort('failed');
    else await route.continue();
  });
  await page.locator('[data-submit-btn]').click();
  await page.waitForTimeout(300);
  report.contactFormTests.networkAbort = {
    alertText: (await page.locator('[data-alert-text]').textContent())?.trim(),
    msgStillPresent: (await page.inputValue('#cf-message')).length > 20,
  };

  // Test 404 response (simulating Netlify deploy WITHOUT form detection) is rejected
  await page.unroute(baseUrl + '/');
  await page.route(baseUrl + '/', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 404, contentType: 'text/html; charset=utf-8', body: '<!doctype html><html><body>Not found</body></html>' });
    } else {
      await route.continue();
    }
  });
  await page.locator('[data-submit-btn]').click();
  await page.waitForTimeout(300);
  report.contactFormTests.serverError404 = {
    alertVisible: !(await page.locator('[data-form-alert]').evaluate((el) => el.hidden)),
    successHidden: await page.locator('[data-form-success]').evaluate((el) => el.hidden),
  };

  // Test generic 200 OK fallback HTML (echoing portfolio form) is rejected, NOT treated as success
  await page.unroute(baseUrl + '/');
  await page.route(baseUrl + '/', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: '<!doctype html><html><body><form data-contact-form data-netlify="true"></form></body></html>',
      });
    } else {
      await route.continue();
    }
  });
  await page.locator('[data-submit-btn]').click();
  await page.waitForTimeout(300);
  report.contactFormTests.genericFallback200Rejected = {
    alertVisible: !(await page.locator('[data-form-alert]').evaluate((el) => el.hidden)),
    successHidden: await page.locator('[data-form-success]').evaluate((el) => el.hidden),
  };

  // Test mocked confirmed 200 returning the real /message-sent/html page (verify exact encoded body & success animation)
  const sentHtml = fs.readFileSync(path.join(DIST_DIR, 'message-sent', 'index.html'), 'utf-8');
  let capturedBody = '';
  let capturedCT = '';
  await page.unroute(baseUrl + '/');
  await page.route(baseUrl + '/', async (route) => {
    if (route.request().method() === 'POST') {
      capturedBody = route.request().postData() || '';
      capturedCT = route.request().headers()['content-type'] || '';
      await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: sentHtml });
    } else {
      await route.continue();
    }
  });
  await page.locator('[data-submit-btn]').click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(SHOT_DIR, 'v6-contact-success.png') });
  const parsedBody = Object.fromEntries(new URLSearchParams(capturedBody).entries());
  report.contactFormTests.confirmedSuccess200 = {
    successVisible: !(await page.locator('[data-form-success]').evaluate((el) => el.hidden)),
    formHidden: await page.locator('[data-contact-form]').evaluate((el) => el.hidden),
    successMessage: (await page.locator('.success-text').textContent())?.replace(/\s+/g, ' ').trim(),
    contentType: capturedCT,
    parsedBody,
  };

  // Test 303 redirect to /message-sent/ also succeeds, and test submitting from /projects/ and /projects/pipelineguard/
  await page.unroute(baseUrl + '/');
  await page.route(baseUrl + '/', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 303, headers: { Location: '/message-sent/' } });
    } else {
      await route.continue();
    }
  });
  const routeMatrix = {};
  for (const r of ['/projects/', '/projects/pipelineguard/']) {
    await page.goto(baseUrl + r, { waitUntil: 'networkidle' });
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1300);
    await page.fill('#cf-name', 'Test Sender');
    await page.fill('#cf-email', 'sender@example.org');
    await page.selectOption('#cf-reason', 'General enquiry');
    await page.fill('#cf-message', 'Testing contact form submission from ' + r);
    await page.locator('[data-submit-btn]').click();
    await page.waitForTimeout(450);
    routeMatrix[r] = {
      successVisible: !(await page.locator('[data-form-success]').evaluate((el) => el.hidden)),
      action: await page.locator('[data-contact-form]').getAttribute('action'),
    };
  }
  report.contactFormTests.otherRoutes303 = routeMatrix;

  // Return to homepage & re-populate for duplicate cooldown check
  await page.goto(baseUrl + '/#contact', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1300);
  await page.unroute(baseUrl + '/');
  await page.route(baseUrl + '/', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: sentHtml });
    } else {
      await route.continue();
    }
  });
  await page.fill('#cf-name', 'Renée Müller-Köhler');
  await page.fill('#cf-email', 'renee@example.org');
  await page.fill('#cf-org', 'Example Labs');
  await page.selectOption('#cf-reason', 'Internship opportunity');
  await page.fill('#cf-message', 'Hello Jeevan, I saw your CloudDrift case study and would like to discuss a summer internship.');
  await page.locator('[data-submit-btn]').click();
  await page.waitForTimeout(350);

  // Reset form & verify duplicate cooldown triggers when re-submitting identical payload
  await page.locator('[data-form-reset]').click();
  await page.fill('#cf-name', 'Renée Müller-Köhler');
  await page.fill('#cf-email', 'renee@example.org');
  await page.fill('#cf-org', 'Example Labs');
  await page.selectOption('#cf-reason', 'Internship opportunity');
  await page.fill('#cf-message', 'Hello Jeevan, I saw your CloudDrift case study and would like to discuss a summer internship.');
  await page.locator('[data-submit-btn]').click();
  await page.waitForTimeout(200);
  report.contactFormTests.duplicatePrevented = {
    alertVisible: !(await page.locator('[data-form-alert]').evaluate((el) => el.hidden)),
    alertText: (await page.locator('[data-alert-text]').textContent())?.trim(),
  };

  // Check CSP events across entire desktop session
  const endCsp = await page.evaluate(() => window.__cspEvents || []);
  if (endCsp.length) report.cspViolations.push({ route: 'contact-tests', events: endCsp });

  // === 2. 10-VIEWPORT RESPONSIVE MATRIX (320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920) ===
  for (const w of [320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
    const h = w < 600 ? 844 : 900;
    await page.setViewportSize({ width: w, height: h });
    await page.goto(baseUrl + '/#contact', { waitUntil: 'networkidle' });
    await page.waitForTimeout(450);
    const ov = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    }));
    report.viewports10.push({ width: w, ...ov });
    if (w === 390) {
      await page.locator('#contact').scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(SHOT_DIR, 'v6-contact-mobile.png') });
    }
  }
  await ctx.close();

  // === 2b. DEDICATED AXE-CORE WCAG 2.2 AA CONTEXT (bypassCSP strictly for axe injection only) ===
  const aCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, bypassCSP: true });
  const ap = await aCtx.newPage();
  await ap.goto(baseUrl + '/#contact', { waitUntil: 'networkidle' });
  await ap.locator('#contact').scrollIntoViewIfNeeded();
  await ap.waitForTimeout(550);
  await ap.addScriptTag({ content: AXE_SOURCE });
  const darkAx = await ap.evaluate(() => window.axe.run(document.getElementById('contact'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
  report.axeAudits['desktop-dark:#contact'] = darkAx.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, target: v.nodes[0]?.target }));
  await ap.locator('[data-submit-btn]').click();
  await ap.waitForTimeout(1300);
  await ap.locator('[data-submit-btn]').click();
  await ap.waitForTimeout(200);
  const valAx = await ap.evaluate(() => window.axe.run(document.getElementById('contact'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
  report.axeAudits['desktop-dark:#contact-validation'] = valAx.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, target: v.nodes[0]?.target }));
  await ap.locator('[data-theme-toggle]').click();
  await ap.waitForTimeout(650);
  const lightAx = await ap.evaluate(() => window.axe.run(document.getElementById('contact'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
  report.axeAudits['desktop-light:#contact'] = lightAx.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, target: v.nodes[0]?.target }));
  await ap.setViewportSize({ width: 390, height: 844 });
  await ap.goto(baseUrl + '/#contact', { waitUntil: 'networkidle' });
  await ap.locator('#contact').scrollIntoViewIfNeeded();
  await ap.waitForTimeout(600);
  await ap.addScriptTag({ content: AXE_SOURCE });
  const mobAx = await ap.evaluate(() => window.axe.run(document.getElementById('contact'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
  report.axeAudits['mobile-390:#contact'] = mobAx.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, target: v.nodes[0]?.target }));
  await aCtx.close();

  // === 3. TOUCH-ONLY MOBILE JS PAYLOAD CHECK (verify React/GlowCursor NOT downloaded!) ===
  const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mp = await mCtx.newPage();
  const requestedJs = [];
  mp.on('request', (req) => { if (req.url().endsWith('.js')) requestedJs.push(path.basename(req.url())); });
  await mp.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await mp.waitForTimeout(600);
  report.mobileJsAudit = {
    jsFilesRequested: requestedJs,
    reactClientSkipped: !requestedJs.some((f) => f.startsWith('client.')),
    glowCursorSkipped: !requestedJs.some((f) => f.startsWith('GlowCursor')),
    glowCanvasCount: await mp.locator('.glow-cursor__canvas').count(),
  };
  await mCtx.close();

  // === 4. NO-JS CONTACT FORM FALLBACK ===
  const nCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
  const np = await nCtx.newPage();
  await np.goto(baseUrl + '/#contact', { waitUntil: 'load' });
  report.noJsFormCheck = await np.evaluate(() => {
    const f = document.querySelector('[data-contact-form]');
    return {
      formVisible: Boolean(f && !f.hidden),
      hasAction: f?.getAttribute('action'),
      hasMethod: f?.getAttribute('method'),
      hasNativeSubmit: Boolean(f?.querySelector('button[type="submit"]')),
    };
  });
  await nCtx.close();

  fs.writeFileSync(path.join(SHOT_DIR, 'v6-prod-verification.json'), JSON.stringify(report, null, 2), 'utf-8');
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
  server.close();
}

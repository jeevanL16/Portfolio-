import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const CHROME_PATH = fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  : 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const portraitB64 = fs
  .readFileSync(path.resolve('src/assets/images/jeevan-portrait.webp'))
  .toString('base64');

const ogHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px;
    height: 630px;
    background: #07080D;
    color: #F4F3EE;
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    display: flex;
    align-items: center;
    padding: 58px 80px;
    position: relative;
    overflow: hidden;
  }
  .glow-a {
    position: absolute;
    width: 520px;
    height: 520px;
    border-radius: 50%;
    top: -160px;
    right: -80px;
    background: radial-gradient(circle, rgba(85, 147, 255, 0.28) 0%, transparent 70%);
  }
  .glow-b {
    position: absolute;
    width: 460px;
    height: 460px;
    border-radius: 50%;
    bottom: -180px;
    left: -100px;
    background: radial-gradient(circle, rgba(139, 123, 255, 0.24) 0%, transparent 70%);
  }
  .grid {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: 1.25fr 0.75fr;
    gap: 56px;
    width: 100%;
    align-items: center;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 8px 18px;
    border-radius: 999px;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.16);
    font-size: 18px;
    color: #F4F3EE;
    margin-bottom: 24px;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #42D392;
  }
  .eyebrow {
    font-size: 26px;
    color: #A6AEC2;
    font-weight: 500;
    margin-bottom: 6px;
  }
  h1 {
    font-size: 98px;
    font-weight: 700;
    letter-spacing: -0.045em;
    line-height: 0.98;
    color: #F4F3EE;
  }
  .role {
    margin-top: 14px;
    font-size: 30px;
    font-weight: 600;
    background: linear-gradient(95deg, #5593FF 0%, #8B7BFF 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  .intro {
    margin-top: 24px;
    font-size: 23px;
    line-height: 1.48;
    color: #A6AEC2;
    max-width: 560px;
  }
  .portrait-wrap {
    position: relative;
    width: 320px;
    margin-left: auto;
  }
  .back-plane {
    position: absolute;
    inset: 14px -14px -14px 14px;
    border-radius: 22px;
    background: linear-gradient(145deg, rgba(85,147,255,0.22), rgba(139,123,255,0.18));
    border: 1px solid rgba(116,167,255,0.35);
  }
  .card {
    position: relative;
    z-index: 1;
    border-radius: 22px;
    overflow: hidden;
    border: 1px solid rgba(255,255,255,0.16);
    box-shadow: 0 36px 80px -24px rgba(0,0,0,0.85);
  }
  img {
    width: 320px;
    height: 400px;
    object-fit: cover;
    object-position: 50% 10%;
    display: block;
  }
</style>
</head>
<body>
  <div class="glow-a"></div>
  <div class="glow-b"></div>
  <div class="grid">
    <div>
      <div class="badge"><span class="dot"></span>Open to internship opportunities</div>
      <p class="eyebrow">Hey, I’m</p>
      <h1>Jeevan L</h1>
      <p class="role">// Full Stack · Cloud Security · AI Apps</p>
      <p class="intro">I build software with security in mind. Currently pursuing my MCA at Chanakya University, Bengaluru.</p>
    </div>
    <div class="portrait-wrap">
      <div class="back-plane"></div>
      <div class="card">
        <img src="data:image/webp;base64,${portraitB64}" alt="Jeevan L" />
      </div>
    </div>
  </div>
</body>
</html>`;

const faviconSvg = fs.readFileSync(path.resolve('public/favicon.svg'), 'utf-8');

const browser = await chromium.launch({
  executablePath: CHROME_PATH,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu-sandbox'],
});

try {
  const ogPage = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await ogPage.setContent(ogHtml, { waitUntil: 'load' });
  await ogPage.screenshot({ path: path.resolve('public/og-image.png'), type: 'png' });
  await ogPage.close();

  for (const [size, outName] of [[32, 'favicon.png'], [180, 'apple-touch-icon.png']]) {
    const p = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await p.setContent(
      `<!doctype html><body style="margin:0;padding:0;background:transparent;overflow:hidden;">${faviconSvg.replace('width="64" height="64"', `width="${size}" height="${size}"`)}</body>`,
      { waitUntil: 'load' }
    );
    await p.screenshot({ path: path.resolve('public', outName), type: 'png', omitBackground: true });
    await p.close();
  }

  console.log('Generated obsidian V3 og-image.png, favicon.png, and apple-touch-icon.png.');
} finally {
  await browser.close();
}

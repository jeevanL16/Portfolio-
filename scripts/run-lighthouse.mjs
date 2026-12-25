import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';

const DIST_DIR = path.resolve('dist');
const SHOT_DIR = path.resolve('verification-screenshots');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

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

function runCommand(cmd, outFile) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, { shell: true, stdio: 'pipe', env: { ...process.env, CHROME_PATH } });
    let errBuf = '';
    child.stderr?.on('data', (c) => { errBuf += c.toString(); });
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('Lighthouse timed out'));
    }, 90000);
    child.on('exit', (code) => {
      clearTimeout(timer);
      if (code === 0) return resolve();
      if (outFile && fs.existsSync(outFile)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(outFile, 'utf-8'));
          if (parsed?.categories?.performance?.score !== null && parsed?.categories?.performance?.score !== undefined) {
            return resolve();
          }
        } catch {}
      }
      reject(new Error(`Exit code ${code}: ${errBuf.slice(-300)}`));
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

function median(nums) {
  const sorted = nums.filter((n) => typeof n === 'number' && !Number.isNaN(n)).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2));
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
const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
  let filePath = path.join(DIST_DIR, decodeURIComponent(reqUrl.pathname));
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, 'index.html');
  const hdrs = headersForPath(headerRules, reqUrl.pathname);
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', ...hdrs });
    res.end(fs.existsSync(path.join(DIST_DIR, '404.html')) ? fs.readFileSync(path.join(DIST_DIR, '404.html')) : '404');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  if (ext === '.mp4' && req.headers.range) {
    const stat = fs.statSync(filePath);
    const [s, e] = req.headers.range.replace('bytes=', '').split('-');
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
  const raw = fs.readFileSync(filePath);
  const acceptsGzip = (req.headers['accept-encoding'] || '').includes('gzip');
  const compressible = /^\.(html|css|js|json|svg|txt|xml)$/.test(ext);
  if (acceptsGzip && compressible) {
    const gz = zlib.gzipSync(raw);
    res.writeHead(200, { 'Content-Type': contentType, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding', ...hdrs });
    res.end(gz);
  } else {
    res.writeHead(200, { 'Content-Type': contentType, ...hdrs });
    res.end(raw);
  }
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

try {
  const output = { url, runs: { mobile: [], desktop: [] }, median: {} };
  for (const mode of ['mobile', 'desktop']) {
    const flag = mode === 'desktop' ? '--preset=desktop' : '--form-factor=mobile';
    for (let i = 1; i <= 3; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      const out = path.join(SHOT_DIR, `lh-${mode}-run${i}.json`);
      let ok = false;
      for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
        try {
          await runCommand(
            `npx.cmd lighthouse "${url}" --output=json --output-path="${out}" --only-categories=performance,accessibility,best-practices,seo ${flag} --max-wait-for-load=30000 --chrome-flags="--headless=old --no-sandbox --disable-dev-shm-usage"`,
            out
          );
          const check = JSON.parse(fs.readFileSync(out, 'utf-8'));
          if (typeof check?.categories?.performance?.score === 'number') ok = true;
          else await new Promise((r) => setTimeout(r, 2000));
        } catch (err) {
          if (attempt === 3) throw err;
          await new Promise((r) => setTimeout(r, 2000));
        }
      }
      const d = JSON.parse(fs.readFileSync(out, 'utf-8'));
      const run = {
        run: i,
        performance: Math.round((d.categories.performance.score || 0) * 100),
        accessibility: Math.round((d.categories.accessibility.score || 0) * 100),
        bestPractices: Math.round((d.categories['best-practices'].score || 0) * 100),
        seo: Math.round((d.categories.seo.score || 0) * 100),
        fcpMs: Math.round(d.audits['first-contentful-paint']?.numericValue ?? NaN),
        lcpMs: Math.round(d.audits['largest-contentful-paint']?.numericValue ?? NaN),
        tbtMs: Math.round(d.audits['total-blocking-time']?.numericValue ?? NaN),
        cls: Number((d.audits['cumulative-layout-shift']?.numericValue ?? NaN).toFixed(4)),
        siMs: Math.round(d.audits['speed-index']?.numericValue ?? NaN),
        bench: Math.round(d.environment?.benchmarkIndex ?? NaN),
      };
      output.runs[mode].push(run);
      console.log(`${mode} run ${i}:`, JSON.stringify(run));
    }
    const r = output.runs[mode];
    output.median[mode] = {
      performance: median(r.map((x) => x.performance)),
      accessibility: median(r.map((x) => x.accessibility)),
      bestPractices: median(r.map((x) => x.bestPractices)),
      seo: median(r.map((x) => x.seo)),
      fcpMs: median(r.map((x) => x.fcpMs)),
      lcpMs: median(r.map((x) => x.lcpMs)),
      tbtMs: median(r.map((x) => x.tbtMs)),
      cls: median(r.map((x) => x.cls)),
      siMs: median(r.map((x) => x.siMs)),
    };
  }
  fs.writeFileSync(path.join(SHOT_DIR, 'lh-3x-median.json'), JSON.stringify(output, null, 2));
  console.log('\n=== MEDIAN ===\n' + JSON.stringify(output.median, null, 2));
} finally {
  server.close();
}

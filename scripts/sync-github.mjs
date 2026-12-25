/**
 * Optional build-time GitHub data sync script.
 * Fetches public repository stats for jeevanL16 with graceful fallback:
 * if GitHub is unreachable or rate-limited, keeps the existing verified snapshot.
 * Never requires or exposes tokens in frontend code.
 *
 * Usage: node scripts/sync-github.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const USERNAME = 'jeevanL16';
const OUT_FILE = path.resolve('src/data/github.json');
const HEADERS = {
  'User-Agent': 'jeevan-portfolio-build-sync',
  Accept: 'application/vnd.github+json',
};

async function ghJson(url) {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

try {
  const [user, repos, events] = await Promise.all([
    ghJson(`https://api.github.com/users/${USERNAME}`),
    ghJson(`https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=pushed`),
    ghJson(`https://api.github.com/users/${USERNAME}/events/public?per_page=100`),
  ]);

  const langTotals = {};
  const featuredNames = ['CloudDrift', 'pipelineguard', 'EVARA-RAG', 'eventgenie'];
  const featured = [];

  for (const r of repos) {
    if (r.name === USERNAME) continue;
    try {
      const langs = await ghJson(r.languages_url);
      for (const [k, v] of Object.entries(langs)) {
        langTotals[k] = (langTotals[k] || 0) + Number(v);
      }
    } catch {
      // Skip language breakdown on partial rate limit
    }
    if (featuredNames.includes(r.name)) {
      featured.push({
        name: r.name,
        htmlUrl: r.html_url,
        language: r.language,
        stars: r.stargazers_count,
        forks: r.forks_count,
        pushedAt: r.pushed_at,
        license: r.license?.spdx_id ?? null,
      });
    }
  }

  featured.sort((a, b) => featuredNames.indexOf(a.name) - featuredNames.indexOf(b.name));
  const totalBytes = Object.values(langTotals).reduce((a, b) => a + b, 0) || 1;
  const languages = Object.entries(langTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, bytes]) => ({
      name,
      bytes,
      share: Math.round((bytes / totalBytes) * 1000) / 10,
    }));

  const eventCounts = {};
  for (const e of events) {
    eventCounts[e.type] = (eventCounts[e.type] || 0) + 1;
  }

  const snapshot = {
    username: user.login,
    profileUrl: user.html_url,
    fetchedAt: new Date().toISOString().slice(0, 10),
    publicRepos: user.public_repos,
    originalRepos: repos.filter((r) => !r.fork).length,
    forkedRepos: repos.filter((r) => r.fork).length,
    totalStars: repos.reduce((acc, r) => acc + (r.stargazers_count || 0), 0),
    accountCreated: user.created_at?.slice(0, 10),
    recentEventsWindowCount: events.length,
    eventCounts,
    languages,
    featured,
    recentPushes: repos
      .filter((r) => r.name !== USERNAME)
      .slice(0, 4)
      .map((r) => ({
        name: r.name,
        htmlUrl: r.html_url,
        language: r.language,
        pushedAt: r.pushed_at?.slice(0, 10),
      })),
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(snapshot, null, 2) + '\n', 'utf-8');
  console.log(`Updated ${OUT_FILE} (${snapshot.publicRepos} public repos).`);
} catch (err) {
  console.warn(`GitHub sync skipped (${err.message}). Keeping existing snapshot.`);
}

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');

function syncRootEntry() {
  const distRobots = path.join(DIST_DIR, 'robots.txt');
  const distIndex = path.join(DIST_DIR, 'index.html');

  if (!fs.existsSync(distRobots) || !fs.existsSync(distIndex)) {
    throw new Error('dist/robots.txt or dist/index.html missing. Run astro build first.');
  }

  fs.copyFileSync(distRobots, path.join(ROOT, 'robots.txt'));

  // Rewrite root-relative links in root index.html so double-clicking index.html via file://
  // opens the corresponding built pages inside ./dist/ without breaking dist/index.html itself.
  let html = fs.readFileSync(distIndex, 'utf-8');
  html = html.replace(/href="\/(#[^"]*)"/g, 'href="$1"');
  html = html.replace(/href="\/"/g, 'href="./index.html"');
  html = html.replace(/href="\/(sitemap\.xml|robots\.txt|favicon\.svg|og-default\.svg)"/g, 'href="./dist/$1"');
  html = html.replace(/href="\/go\/([a-z0-9-]+)"/g, 'href="./dist/go/$1/index.html"');
  html = html.replace(/href="\/([^"#?]+)\/(#[^"]*)?"/g, (_m, p1, hash = '') => `href="./dist/${p1}/index.html${hash}"`);

  fs.writeFileSync(path.join(ROOT, 'index.html'), html, 'utf-8');
  console.log('[sync-root-entry] Synced root robots.txt and standalone index.html.');
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('sync-root-entry.ts')
) {
  syncRootEntry();
}

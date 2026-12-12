import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

function walkHtml(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const res: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) res.push(...walkHtml(p));
    else if (e.name.endsWith('.html')) res.push(p);
  }
  return res;
}

function relToRoute(rel: string): string {
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

export function validateInternalLinks(): void {
  const files = walkHtml(DIST_DIR);
  const broken: string[] = [];
  const incomingCount = new Map<string, number>();

  const redirectRoutes = new Set<string>();
  const redirectsPath = path.join(DIST_DIR, '_redirects');
  if (fs.existsSync(redirectsPath)) {
    for (const line of fs.readFileSync(redirectsPath, 'utf-8').split(/\r?\n/)) {
      const m = line.trim().match(/^(\/go\/[^\s*]+)\s+https?:\/\/\S+\s+302$/);
      if (m) redirectRoutes.add(m[1]);
    }
  }

  for (const file of files) {
    const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');
    if (rel !== '404.html' && rel !== 'go.html' && !rel.startsWith('go/')) {
      incomingCount.set(relToRoute(rel), 0);
    }
  }

  let totalLinks = 0;

  for (const file of files) {
    const html = fs.readFileSync(file, 'utf-8');
    const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');
    const sourceRoute = relToRoute(rel);

    const hrefs = [...html.matchAll(/href=["'](\/[^"'#?]*)(?:[#?][^"']*)?["']/g)].map((m) => m[1]);
    for (const target of hrefs) {
      totalLinks++;
      if (target === '/') {
        if (sourceRoute !== '/') incomingCount.set('/', (incomingCount.get('/') || 0) + 1);
        continue;
      }

      if (redirectRoutes.has(target)) {
        continue;
      }

      const clean = target.replace(/^\/+|\/+$/g, '');
      const dirHtml = path.join(DIST_DIR, clean, 'index.html');
      const rawFile = path.join(DIST_DIR, clean);

      if (!fs.existsSync(dirHtml) && !fs.existsSync(rawFile)) {
        broken.push(`${rel} -> ${target}`);
      } else {
        const normalizedRoute = target.endsWith('/') || /\.[a-z0-9]+$/i.test(target) ? target : `${target}/`;
        if (normalizedRoute !== sourceRoute && incomingCount.has(normalizedRoute)) {
          incomingCount.set(normalizedRoute, (incomingCount.get(normalizedRoute) || 0) + 1);
        }
      }
    }
  }

  if (broken.length > 0) {
    throw new Error(`Broken internal links (${broken.length}):\n${broken.slice(0, 10).join('\n')}`);
  }

  const orphans = [...incomingCount.entries()]
    .filter(([route, count]) => route !== '/' && count === 0)
    .map(([route]) => route);

  if (orphans.length > 0) {
    throw new Error(`Orphan pages detected (${orphans.length}): ${orphans.join(', ')}`);
  }

  console.log(
    `[validate-internal-links] PASS: Checked ${totalLinks} internal links across ${files.length} pages (0 broken links, 0 orphan pages).`
  );
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('validate-internal-links.ts')
) {
  validateInternalLinks();
}

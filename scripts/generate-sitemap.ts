import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = (process.env.SITE_URL || 'https://jichangxhz.xyz').replace(/\/+$/, '');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const MAX_URLS = 50000;
const MAX_BYTES = 50 * 1024 * 1024;
const DEFAULT_LASTMOD = '2026-12-12';

function walkHtmlFiles(dir: string, baseDir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkHtmlFiles(fullPath, baseDir));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      const rel = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      if (rel === '404.html' || rel.startsWith('404/')) continue;
      if (rel === 'go.html' || rel.startsWith('go/')) continue;
      const html = fs.readFileSync(fullPath, 'utf-8');
      if (/<meta\s+name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) {
        continue;
      }
      results.push(rel);
    }
  }
  return results;
}

function toUrlPath(relHtml: string): string {
  if (relHtml === 'index.html') return '/';
  if (relHtml.endsWith('/index.html')) {
    return `/${relHtml.slice(0, -'index.html'.length)}`;
  }
  return `/${relHtml}`;
}

function extractRealLastmod(html: string): string {
  const modifiedMeta = html.match(/property=["']article:modified_time["']\s+content=["'](\d{4}-\d{2}-\d{2})/i);
  if (modifiedMeta) return modifiedMeta[1];

  const timeDates = [...html.matchAll(/<time\s+datetime=["'](\d{4}-\d{2}-\d{2})["']/gi)].map((m) => m[1]);
  if (timeDates.length > 0) {
    return timeDates.sort().at(-1) || DEFAULT_LASTMOD;
  }

  return DEFAULT_LASTMOD;
}

export function generateSitemap(): string {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error(`dist directory not found at ${DIST_DIR}. Run astro build first.`);
  }

  const htmlFiles = walkHtmlFiles(DIST_DIR, DIST_DIR).sort();
  if (htmlFiles.length > MAX_URLS) {
    throw new Error(
      `Sitemap URL count (${htmlFiles.length}) exceeds single-file limit of ${MAX_URLS}. Stopping without splitting.`
    );
  }

  const seen = new Set<string>();
  const urlNodes: string[] = [];

  for (const file of htmlFiles) {
    const fullPath = path.join(DIST_DIR, file);
    const html = fs.readFileSync(fullPath, 'utf-8');
    const urlPath = toUrlPath(file);
    const loc = `${SITE_URL}${urlPath}`;
    if (seen.has(loc)) continue;
    seen.add(loc);

    const lastmod = extractRealLastmod(html);
    const priority =
      urlPath === '/' ? '1.0' : urlPath.split('/').filter(Boolean).length === 1 ? '0.9' : '0.8';
    urlNodes.push(
      [
        '  <url>',
        `    <loc>${loc}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        `    <priority>${priority}</priority>`,
        '  </url>',
      ].join('\n')
    );
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlNodes,
    '</urlset>',
    '',
  ].join('\n');

  const byteSize = Buffer.byteLength(xml, 'utf-8');
  if (byteSize > MAX_BYTES) {
    throw new Error(
      `Sitemap size (${byteSize} bytes) exceeds 50MB single-file limit. Stopping without splitting.`
    );
  }

  const outPath = path.join(DIST_DIR, 'sitemap.xml');
  fs.writeFileSync(outPath, xml, 'utf-8');
  console.log(`[generate-sitemap] Wrote ${seen.size} unique URLs (${byteSize} bytes) with real lastmod to ${outPath}`);
  return outPath;
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('generate-sitemap.ts')
) {
  generateSitemap();
}

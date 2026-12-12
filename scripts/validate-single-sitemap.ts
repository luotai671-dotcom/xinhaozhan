import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = (process.env.SITE_URL || 'https://jichangxhz.xyz').replace(/\/+$/, '');
const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, 'dist');
const SITEMAP_PATH = path.join(DIST_DIR, 'sitemap.xml');
const ROBOTS_PATH = path.join(DIST_DIR, 'robots.txt');
const SECTIONS_PATH = path.join(ROOT, 'src', 'data', 'homepage-sections.json');

const FORBIDDEN_SITEMAP_NAMES = [
  'sitemap-index.xml',
  'sitemap_index.xml',
  'sitemap-0.xml',
  'sitemap-1.xml',
  'post-sitemap.xml',
  'page-sitemap.xml',
  'category-sitemap.xml',
  'brand-sitemap.xml',
  'ai-sitemap.xml',
  'software-sitemap.xml',
];

function findAllXmlSitemaps(dir: string, baseDir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findAllXmlSitemaps(full, baseDir));
    } else if (entry.isFile() && entry.name.endsWith('.xml') && entry.name.includes('sitemap')) {
      results.push(path.relative(baseDir, full).replace(/\\/g, '/'));
    }
  }
  return results;
}

function urlToDistHtmlPath(loc: string): string {
  const urlPath = loc.slice(SITE_URL.length);
  if (urlPath === '/' || urlPath === '') {
    return path.join(DIST_DIR, 'index.html');
  }
  const clean = urlPath.replace(/^\/+|\/+$/g, '');
  return path.join(DIST_DIR, clean, 'index.html');
}

export interface SingleSitemapReport {
  sitemapExists: boolean;
  sitemapFileCount: number;
  hasSubmapsOrIndex: boolean;
  totalUrls: number;
  byteSize: number;
  duplicateUrls: string[];
  wrongDomainUrls: string[];
  has404Urls: boolean;
  canonicalMismatches: string[];
  robotsValid: boolean;
  missingArticles: string[];
}

export function validateSingleSitemap(): SingleSitemapReport {
  if (!fs.existsSync(SITEMAP_PATH)) {
    throw new Error(`Unique sitemap not found at ${SITEMAP_PATH}`);
  }

  const allSitemaps = findAllXmlSitemaps(DIST_DIR, DIST_DIR);
  if (allSitemaps.length !== 1 || allSitemaps[0] !== 'sitemap.xml') {
    throw new Error(`Expected only sitemap.xml in dist/, found: ${allSitemaps.join(', ')}`);
  }

  for (const forbidden of FORBIDDEN_SITEMAP_NAMES) {
    if (fs.existsSync(path.join(DIST_DIR, forbidden))) {
      throw new Error(`Forbidden sub-sitemap detected: ${forbidden}`);
    }
  }

  const xml = fs.readFileSync(SITEMAP_PATH, 'utf-8');
  const byteSize = Buffer.byteLength(xml, 'utf-8');
  if (byteSize > 50 * 1024 * 1024) {
    throw new Error(`sitemap.xml exceeds 50MB limit (${byteSize} bytes)`);
  }

  if (xml.includes('<sitemapindex')) {
    throw new Error('Forbidden <sitemapindex> detected in sitemap.xml');
  }

  if (!xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')) {
    throw new Error('Missing valid <urlset> root element in sitemap.xml');
  }

  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  if (locs.length === 0 || locs.length > 50000) {
    throw new Error(`Invalid URL count in sitemap.xml: ${locs.length}`);
  }

  const seen = new Set<string>();
  const duplicateUrls: string[] = [];
  const wrongDomainUrls: string[] = [];
  const canonicalMismatches: string[] = [];
  let has404Urls = false;

  for (const loc of locs) {
    if (seen.has(loc)) duplicateUrls.push(loc);
    seen.add(loc);

    if (!loc.startsWith(`${SITE_URL}/`)) {
      wrongDomainUrls.push(loc);
    }

    if (loc.includes('/404')) {
      has404Urls = true;
    }

    const htmlPath = urlToDistHtmlPath(loc);
    if (!fs.existsSync(htmlPath)) {
      throw new Error(`Sitemap URL does not map to built HTML file: ${loc} -> ${htmlPath}`);
    }

    const html = fs.readFileSync(htmlPath, 'utf-8');
    const canonicalMatch = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i);
    if (!canonicalMatch || canonicalMatch[1] !== loc) {
      canonicalMismatches.push(`${loc} (found canonical: ${canonicalMatch?.[1] || 'none'})`);
    }
  }

  if (duplicateUrls.length > 0) {
    throw new Error(`Duplicate URLs in sitemap.xml: ${duplicateUrls.join(', ')}`);
  }
  if (wrongDomainUrls.length > 0) {
    throw new Error(`Wrong domain URLs in sitemap.xml: ${wrongDomainUrls.join(', ')}`);
  }
  if (has404Urls) {
    throw new Error('404 URL must not appear in sitemap.xml');
  }
  if (canonicalMismatches.length > 0) {
    throw new Error(`Canonical mismatches: ${canonicalMismatches.join('; ')}`);
  }

  if (!fs.existsSync(ROBOTS_PATH)) {
    throw new Error(`robots.txt not found at ${ROBOTS_PATH}`);
  }
  const robots = fs.readFileSync(ROBOTS_PATH, 'utf-8');
  const sitemapLines = robots
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^sitemap:/i.test(l));

  const disallowLines = robots
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^disallow:/i.test(l));

  if (disallowLines.some((l) => l === 'Disallow: /' || l.includes('/airport-') || l.includes('/articles/'))) {
    throw new Error(`robots.txt contains blocking Disallow rule: ${disallowLines.join(' | ')}`);
  }

  if (/\/go(\/|\.html)/i.test(xml)) {
    throw new Error('sitemap.xml must not contain any /go/ or /go.html URLs');
  }

  const robotsValid =
    sitemapLines.length === 1 && sitemapLines[0] === `Sitemap: ${SITE_URL}/sitemap.xml`;
  if (disallowLines.some((l) => /\/go(\/|\.html|\s|$)/i.test(l))) {
    throw new Error(`robots.txt must not Disallow /go or /go.html: ${disallowLines.join(' | ')}`);
  }
  if (!robotsValid) {
    throw new Error(`robots.txt must reference only ${SITE_URL}/sitemap.xml. Found: ${sitemapLines.join(' | ')}`);
  }

  const sections = JSON.parse(fs.readFileSync(SECTIONS_PATH, 'utf-8'));
  const missingArticles: string[] = [];
  for (const sec of sections) {
    for (const art of sec.articles) {
      const expectedLoc = `${SITE_URL}${art.url}`;
      if (!seen.has(expectedLoc)) {
        missingArticles.push(expectedLoc);
      }
    }
  }

  if (missingArticles.length > 0) {
    throw new Error(`Published articles missing from sitemap.xml: ${missingArticles.join(', ')}`);
  }

  // Also ensure AI tools hub, 63 AI tools, 6 OS hubs, and 29 OS tutorials are in sitemap.xml
  const aiTools = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'src', 'data', 'ai-tools.json'), 'utf-8')
  );
  const swTutorials = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'src', 'data', 'software-tutorials.json'), 'utf-8')
  );
  if (!seen.has(`${SITE_URL}/ai-tools/`)) {
    throw new Error('Missing /ai-tools/ in sitemap.xml');
  }
  for (const t of aiTools) {
    if (!seen.has(`${SITE_URL}${t.articleUrl}`)) {
      throw new Error(`Missing AI tool URL in sitemap.xml: ${t.articleUrl}`);
    }
  }
  for (const p of ['windows', 'macos', 'linux', 'ios', 'android', 'ipados']) {
    if (!seen.has(`${SITE_URL}/software/${p}/`)) {
      throw new Error(`Missing OS hub in sitemap.xml: /software/${p}/`);
    }
  }
  for (const s of swTutorials) {
    const u = `${SITE_URL}/software/${s.platform}/${s.slug}/`;
    if (!seen.has(u)) {
      throw new Error(`Missing software tutorial in sitemap.xml: ${u}`);
    }
  }

  const report: SingleSitemapReport = {
    sitemapExists: true,
    sitemapFileCount: allSitemaps.length,
    hasSubmapsOrIndex: false,
    totalUrls: locs.length,
    byteSize,
    duplicateUrls,
    wrongDomainUrls,
    has404Urls,
    canonicalMismatches,
    robotsValid,
    missingArticles,
  };

  console.log(
    `[validate-single-sitemap] PASS: 1 sitemap.xml (${locs.length} URLs, ${byteSize} bytes), 0 sub-sitemaps, 0 duplicates, 100% canonical match, robots.txt valid, 0 missing articles.`
  );
  return report;
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('validate-single-sitemap.ts')
) {
  validateSingleSitemap();
}

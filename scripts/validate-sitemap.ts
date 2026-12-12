import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = (process.env.SITE_URL || 'https://jichangxhz.xyz').replace(/\/+$/, '');
const SITEMAP_PATH = path.resolve(process.cwd(), 'dist', 'sitemap.xml');

export function validateSitemap(): void {
  if (!fs.existsSync(SITEMAP_PATH)) {
    throw new Error(`Sitemap not found at ${SITEMAP_PATH}`);
  }

  const content = fs.readFileSync(SITEMAP_PATH, 'utf-8');
  if (!content.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')) {
    throw new Error('Invalid sitemap.xml root <urlset> element.');
  }

  const locMatches = [...content.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  if (locMatches.length < 20) {
    throw new Error(`Expected at least 20 URLs in sitemap.xml, found ${locMatches.length}`);
  }

  for (const loc of locMatches) {
    if (!loc.startsWith(SITE_URL)) {
      throw new Error(`Sitemap URL does not use configured SITE_URL (${SITE_URL}): ${loc}`);
    }
    if (loc.includes('/404')) {
      throw new Error(`404 page should not be included in sitemap.xml: ${loc}`);
    }
  }

  if (!locMatches.includes(`${SITE_URL}/`)) {
    throw new Error(`Homepage ${SITE_URL}/ is missing from sitemap.xml`);
  }

  console.log(`[validate-sitemap] Verified ${locMatches.length} valid URLs under ${SITE_URL}`);
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('validate-sitemap.ts')) {
  validateSitemap();
}

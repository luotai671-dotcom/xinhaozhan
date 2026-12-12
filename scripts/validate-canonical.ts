import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = (process.env.SITE_URL || 'https://jichangxhz.xyz').replace(/\/+$/, '');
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

function relToExpectedUrl(rel: string): string {
  if (rel === 'index.html') return `${SITE_URL}/`;
  if (rel.endsWith('/index.html')) return `${SITE_URL}/${rel.slice(0, -'index.html'.length)}`;
  return `${SITE_URL}/${rel}`;
}

export function validateCanonical(): void {
  const files = walkHtml(DIST_DIR);
  const errors: string[] = [];

  for (const file of files) {
    const html = fs.readFileSync(file, 'utf-8');
    const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');

    if (rel === '404.html' || rel.startsWith('404/') || rel === 'go.html' || rel.startsWith('go/')) {
      if (!/<meta\s+name=["']robots["'][^>]*noindex/i.test(html)) {
        errors.push(`${rel}: ${rel} page missing noindex`);
      }
      continue;
    }

    const expected = relToExpectedUrl(rel);
    const match = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i);
    if (!match) {
      errors.push(`${rel}: missing canonical tag`);
    } else if (match[1] !== expected) {
      errors.push(`${rel}: canonical mismatch (expected ${expected}, got ${match[1]})`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`validate-canonical failed:\n${errors.join('\n')}`);
  }

  console.log(`[validate-canonical] PASS: Verified canonical tags on all ${files.length} HTML pages.`);
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('validate-canonical.ts')
) {
  validateCanonical();
}

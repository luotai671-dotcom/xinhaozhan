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

export function validateSeo(): void {
  const files = walkHtml(DIST_DIR);
  if (files.length === 0) throw new Error('No HTML files found in dist/. Run npm run build first.');

  const errors: string[] = [];
  const forbiddenDomainRegex = /(http:\/\/localhost|http:\/\/127\.0\.0\.1|\.pages\.dev)/i;

  for (const file of files) {
    const html = fs.readFileSync(file, 'utf-8');
    const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');

    if (rel === 'go.html' || rel.startsWith('go/')) {
      if (!/<meta\s+name=["']robots["']\s+content=["']noindex,\s*nofollow,\s*noarchive,\s*nosnippet["']/i.test(html)) {
        errors.push(`${rel}: missing strict noindex, nofollow, noarchive, nosnippet meta robots`);
      }
      continue;
    }

    if (!/<title>.+<\/title>/i.test(html)) errors.push(`${rel}: missing <title>`);
    if (!/<meta\s+name=["']description["']\s+content=["'][^"']+["']/i.test(html)) {
      errors.push(`${rel}: missing meta description`);
    }
    if (!/property=["']og:title["']/i.test(html) || !/property=["']og:description["']/i.test(html)) {
      errors.push(`${rel}: missing Open Graph tags`);
    }
    if (!/application\/ld\+json/i.test(html)) {
      errors.push(`${rel}: missing JSON-LD`);
    }
    if (!/<h1[\s>]/i.test(html)) {
      errors.push(`${rel}: missing <h1>`);
    }
    if (forbiddenDomainRegex.test(html)) {
      errors.push(`${rel}: contains forbidden localhost/127.0.0.1/pages.dev URL`);
    }

    // Check any <img> tags have non-empty alt
    const imgs = [...html.matchAll(/<img\b[^>]*>/gi)];
    for (const img of imgs) {
      if (!/\balt=["'][^"']+["']/i.test(img[0])) {
        errors.push(`${rel}: <img> missing alt attribute`);
      }
    }

    // AI tool detail pages must include SoftwareApplication JSON-LD
    if (
      rel.startsWith('ai-tools/') &&
      rel !== 'ai-tools/index.html' &&
      !rel.startsWith('ai-tools/category/')
    ) {
      if (!html.includes('"@type":"SoftwareApplication"')) {
        errors.push(`${rel}: AI tool detail page missing SoftwareApplication JSON-LD`);
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`validate-seo failed:\n${errors.join('\n')}`);
  }

  console.log(`[validate-seo] PASS: Verified Title, Meta, OG, JSON-LD, H1, Alt, and clean domain across ${files.length} HTML pages.`);
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('validate-seo.ts')
) {
  validateSeo();
}

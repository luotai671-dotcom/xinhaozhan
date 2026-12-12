import fs from 'node:fs';
import path from 'node:path';
import { countChineseChars, extractBody } from './validate-content.ts';

const ROOT = process.cwd();
const SERVICES_PATH = path.join(ROOT, 'src', 'data', 'services.json');
const REVIEWS_DIR = path.join(ROOT, 'src', 'content', 'brand-reviews');

export function checkReviewWordCount(): void {
  const services = JSON.parse(fs.readFileSync(SERVICES_PATH, 'utf-8'));
  if (services.length !== 23) {
    throw new Error(`Expected 23 brands, found ${services.length}`);
  }

  let minChars = Infinity;
  let maxChars = 0;

  for (const brand of services) {
    const filePath = path.join(REVIEWS_DIR, `${brand.slug}.mdx`);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing brand review MDX: ${filePath}`);
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    const body = extractBody(raw);
    const chars = countChineseChars(body);
    if (chars < 2000) {
      throw new Error(`Brand review ${brand.slug} has only ${chars} Chinese chars (min 2000 required)`);
    }
    if (!body.includes('资料型评测') || !body.includes('待测试')) {
      throw new Error(`Brand review ${brand.slug} must explicitly mark 资料型评测 and 待测试`);
    }
    minChars = Math.min(minChars, chars);
    maxChars = Math.max(maxChars, chars);
  }

  console.log(
    `[check-review-word-count] PASS: Verified 23 brand reviews (min: ${minChars}, max: ${maxChars} Chinese chars, all >= 2000).`
  );
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('check-review-word-count.ts')
) {
  checkReviewWordCount();
}

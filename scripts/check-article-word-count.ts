import fs from 'node:fs';
import path from 'node:path';
import { countChineseChars, extractBody } from './validate-content.ts';

const ROOT = process.cwd();
const SECTIONS_PATH = path.join(ROOT, 'src', 'data', 'homepage-sections.json');
const CONTENT_DIR = path.join(ROOT, 'src', 'content');

export function checkArticleWordCount(): void {
  const sections = JSON.parse(fs.readFileSync(SECTIONS_PATH, 'utf-8'));
  let count = 0;
  let minChars = Infinity;
  let maxChars = 0;

  for (const sec of sections) {
    for (const art of sec.articles) {
      const filePath = path.join(CONTENT_DIR, art.collection, `${art.slug}.mdx`);
      if (!fs.existsSync(filePath)) {
        throw new Error(`Missing topic article: ${filePath}`);
      }
      const raw = fs.readFileSync(filePath, 'utf-8');
      const chars = countChineseChars(extractBody(raw));
      if (chars < 1500) {
        throw new Error(`Topic article ${art.slug} has only ${chars} Chinese chars (min 1500 required)`);
      }
      count++;
      minChars = Math.min(minChars, chars);
      maxChars = Math.max(maxChars, chars);
    }
  }

  console.log(
    `[check-article-word-count] PASS: Verified ${count} Q1-Q20 topic articles (min: ${minChars}, max: ${maxChars} Chinese chars, all >= 1500).`
  );
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('check-article-word-count.ts')
) {
  checkArticleWordCount();
}

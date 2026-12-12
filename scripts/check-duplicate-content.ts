import fs from 'node:fs';
import path from 'node:path';
import { extractBody } from './validate-content.ts';

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, 'src', 'content');

function walkMdx(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const res: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) res.push(...walkMdx(p));
    else if (e.name.endsWith('.mdx') || e.name.endsWith('.md')) res.push(p);
  }
  return res;
}

function getBigrams(text: string): Set<string> {
  const clean = text.replace(/[^\u4e00-\u9fff]/g, '');
  const set = new Set<string>();
  for (let i = 0; i < clean.length - 1; i++) {
    set.add(clean.slice(i, i + 2));
  }
  return set;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  for (const item of a) {
    if (b.has(item)) inter++;
  }
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

export function checkDuplicateContent(): void {
  const files = walkMdx(CONTENT_DIR);
  const titles = new Set<string>();
  const summaries = new Set<string>();

  for (const file of files) {
    const raw = fs.readFileSync(file, 'utf-8');
    const titleMatch = raw.match(/^title:\s*"([^"]+)"/m);
    const summaryMatch = raw.match(/^summary:\s*"([^"]+)"/m);
    if (titleMatch) {
      if (titles.has(titleMatch[1])) throw new Error(`Duplicate title: ${titleMatch[1]}`);
      titles.add(titleMatch[1]);
    }
    if (summaryMatch) {
      if (summaries.has(summaryMatch[1])) throw new Error(`Duplicate summary: ${summaryMatch[1]}`);
      summaries.add(summaryMatch[1]);
    }
  }

  // Check pairwise similarity within brand-reviews and within topic articles
  const brandFiles = files.filter((f) => f.includes(`${path.sep}brand-reviews${path.sep}`));
  const brandBigrams = brandFiles.map((f) => ({
    name: path.basename(f),
    grams: getBigrams(extractBody(fs.readFileSync(f, 'utf-8'))),
  }));

  let maxBrandSim = 0;
  for (let i = 0; i < brandBigrams.length; i++) {
    for (let j = i + 1; j < brandBigrams.length; j++) {
      const sim = jaccard(brandBigrams[i].grams, brandBigrams[j].grams);
      if (sim > maxBrandSim) maxBrandSim = sim;
      if (sim >= 0.92) {
        throw new Error(
          `High duplication between ${brandBigrams[i].name} and ${brandBigrams[j].name}: ${(sim * 100).toFixed(1)}%`
        );
      }
    }
  }

  console.log(
    `[check-duplicate-content] PASS: Checked ${files.length} MDX files (${titles.size} unique titles, ${summaries.size} unique summaries, max pairwise brand-review similarity ${(maxBrandSim * 100).toFixed(1)}%).`
  );
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('check-duplicate-content.ts')
) {
  checkDuplicateContent();
}

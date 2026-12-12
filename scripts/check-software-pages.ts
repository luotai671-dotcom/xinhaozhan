import fs from 'node:fs';
import path from 'node:path';
import { countChineseChars, extractBody } from './validate-content.ts';

const ROOT = process.cwd();
const SOFTWARE_PATH = path.join(ROOT, 'src', 'data', 'software-tutorials.json');

export function checkSoftwarePages(): void {
  const tutorials = JSON.parse(fs.readFileSync(SOFTWARE_PATH, 'utf-8'));
  if (!Array.isArray(tutorials) || tutorials.length !== 29) {
    throw new Error(`Expected 29 software tutorials, found ${tutorials?.length}`);
  }

  const seenUrls = new Set<string>();
  for (const s of tutorials) {
    const url = `/software/${s.platform}/${s.slug}/`;
    if (seenUrls.has(url)) throw new Error(`Duplicate software URL: ${url}`);
    seenUrls.add(url);

    const mdxPath = path.join(ROOT, 'src', 'content', 'software', s.platform, `${s.slug}.mdx`);
    if (!fs.existsSync(mdxPath)) throw new Error(`Missing software tutorial MDX: ${mdxPath}`);
    const raw = fs.readFileSync(mdxPath, 'utf-8');
    const chars = countChineseChars(extractBody(raw));
    if (chars < 2000) {
      throw new Error(`Software tutorial ${s.platform}/${s.slug} has ${chars} chars (< 2000)`);
    }
  }

  console.log(`[check-software-pages] PASS: Verified ${tutorials.length} multi-platform software tutorials (all >= 2000 Chinese chars).`);
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('check-software-pages.ts')
) {
  checkSoftwarePages();
}

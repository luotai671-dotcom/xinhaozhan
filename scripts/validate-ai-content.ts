import fs from 'node:fs';
import path from 'node:path';
import { countChineseChars, extractBody } from './validate-content.ts';

const ROOT = process.cwd();

export function validateAiContent(): void {
  const aiTools = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'src', 'data', 'ai-tools.json'), 'utf-8')
  );
  const softwareTutorials = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'src', 'data', 'software-tutorials.json'), 'utf-8')
  );

  const seenUrls = new Set<string>();
  let minAiChars = Infinity;
  let minOsChars = Infinity;

  for (const t of aiTools) {
    if (seenUrls.has(t.articleUrl)) throw new Error(`Duplicate AI tool URL: ${t.articleUrl}`);
    seenUrls.add(t.articleUrl);

    const filePath = path.join(ROOT, 'src', 'content', 'ai-tools', `${t.slug}.mdx`);
    if (!fs.existsSync(filePath)) throw new Error(`Missing AI tool MDX: ${filePath}`);
    const chars = countChineseChars(extractBody(fs.readFileSync(filePath, 'utf-8')));
    if (chars < 2000) throw new Error(`AI tool ${t.slug} has only ${chars} chars (< 2000)`);
    minAiChars = Math.min(minAiChars, chars);
  }

  for (const s of softwareTutorials) {
    const url = `/software/${s.platform}/${s.slug}/`;
    if (seenUrls.has(url)) throw new Error(`Duplicate software URL: ${url}`);
    seenUrls.add(url);

    const filePath = path.join(ROOT, 'src', 'content', 'software', s.platform, `${s.slug}.mdx`);
    if (!fs.existsSync(filePath)) throw new Error(`Missing software MDX: ${filePath}`);
    const chars = countChineseChars(extractBody(fs.readFileSync(filePath, 'utf-8')));
    if (chars < 2000) throw new Error(`Software tutorial ${s.platform}/${s.slug} has only ${chars} chars (< 2000)`);
    minOsChars = Math.min(minOsChars, chars);
  }

  console.log(
    `[validate-ai-content] PASS: Verified ${aiTools.length} AI tools (min ${minAiChars} chars) + ${softwareTutorials.length} OS tutorials (min ${minOsChars} chars), all >= 2000 Chinese chars.`
  );
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('validate-ai-content.ts')
) {
  validateAiContent();
}

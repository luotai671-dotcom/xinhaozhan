import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const AI_TOOLS_PATH = path.join(ROOT, 'src', 'data', 'ai-tools.json');

export function checkAiTools(): void {
  const aiTools = JSON.parse(fs.readFileSync(AI_TOOLS_PATH, 'utf-8'));
  if (!Array.isArray(aiTools) || aiTools.length < 60) {
    throw new Error(`Expected >= 60 AI tools in ai-tools.json, found ${aiTools?.length}`);
  }

  const seenSlugs = new Set<string>();
  for (const t of aiTools) {
    if (!t.slug || !t.toolName || !t.officialUrl || !t.priceInfo || !t.lastVerifiedAt || !t.articleUrl) {
      throw new Error(`AI tool ${t.toolName || t.slug} is missing required fields`);
    }
    if (seenSlugs.has(t.slug)) throw new Error(`Duplicate AI tool slug: ${t.slug}`);
    seenSlugs.add(t.slug);

    const mdxPath = path.join(ROOT, 'src', 'content', 'ai-tools', `${t.slug}.mdx`);
    if (!fs.existsSync(mdxPath)) throw new Error(`Missing AI tool MDX: ${mdxPath}`);
    const raw = fs.readFileSync(mdxPath, 'utf-8');
    if (!raw.includes(t.officialUrl)) {
      throw new Error(`AI tool ${t.slug}.mdx missing official reference URL ${t.officialUrl}`);
    }
  }

  console.log(`[check-ai-tools] PASS: Verified ${aiTools.length} independent AI tools with official sources and pricing notes.`);
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('check-ai-tools.ts')
) {
  checkAiTools();
}

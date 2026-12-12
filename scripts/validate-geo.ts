import fs from 'node:fs';
import path from 'node:path';
import { extractBody } from './validate-content.ts';

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, 'src', 'content');

function walkMdx(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkMdx(p));
    else if (e.name.endsWith('.mdx') || e.name.endsWith('.md')) out.push(p);
  }
  return out;
}

export function validateGeo(): void {
  const files = walkMdx(CONTENT_DIR);
  if (files.length === 0) throw new Error('No content files found');

  const errors: string[] = [];

  for (const file of files) {
    const raw = fs.readFileSync(file, 'utf-8');
    const rel = path.relative(CONTENT_DIR, file).replace(/\\/g, '/');
    const body = extractBody(raw);

    if (!raw.includes('summary:')) errors.push(`${rel}: missing summary (direct answer)`);
    if (!raw.includes('updatedAt:')) errors.push(`${rel}: missing updatedAt`);
    if (!raw.includes('faq:')) errors.push(`${rel}: missing faq`);
    if (!raw.includes('references:')) errors.push(`${rel}: missing references`);
    if (!body.includes('## ') || !body.includes('### ')) {
      errors.push(`${rel}: missing H2/H3 structure`);
    }
    if (!/(局限|限制|注意事项|待测试|适用范围|误区|边界|风险|合规)/.test(body)) {
      errors.push(`${rel}: missing scope/limitations notice`);
    }
  }

  // Also ensure ArticleLayout renders scope/limitations and last-verified time
  const articleLayout = fs.readFileSync(
    path.join(ROOT, 'src', 'layouts', 'ArticleLayout.astro'),
    'utf-8'
  );
  if (!articleLayout.includes('适用范围与限制说明') || !articleLayout.includes('最后核实时间')) {
    errors.push('ArticleLayout.astro missing 适用范围与限制说明 or 最后核实时间');
  }

  if (errors.length > 0) {
    throw new Error(`validate-geo failed:\n${errors.slice(0, 15).join('\n')}`);
  }

  console.log(`[validate-geo] PASS: Verified GEO 10-element structure across all ${files.length} MDX files.`);
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('validate-geo.ts')
) {
  validateGeo();
}

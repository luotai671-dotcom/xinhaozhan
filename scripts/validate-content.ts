import fs from 'node:fs';
import path from 'node:path';

interface SectionArticle {
  title: string;
  slug: string;
  collection: string;
  url: string;
}

interface Section {
  id: string;
  title: string;
  description: string;
  keywords: string[];
  sectionUrl: string;
  viewAllUrl: string;
  articles: SectionArticle[];
}

const ROOT = process.cwd();
const SECTIONS_PATH = path.join(ROOT, 'src', 'data', 'homepage-sections.json');
const CONTENT_DIR = path.join(ROOT, 'src', 'content');

export function countChineseChars(text: string): number {
  const matches = text.match(/[\u4e00-\u9fff]/g);
  return matches ? matches.length : 0;
}

export function extractBody(raw: string): string {
  const match = raw.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n([\s\S]*)$/);
  return match ? match[1] : raw;
}

export function validateContent(sectionFilter?: string[]): void {
  const sections: Section[] = JSON.parse(fs.readFileSync(SECTIONS_PATH, 'utf-8'));

  if (sections.length !== 20) {
    throw new Error(`Expected exactly 20 homepage sections, found ${sections.length}`);
  }

  const targetSections = sectionFilter
    ? sections.filter((s) => sectionFilter.includes(s.id))
    : sections;

  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  let totalArticles = 0;

  for (const sec of targetSections) {
    if (!sec.title || !sec.description || !sec.sectionUrl || !sec.viewAllUrl) {
      throw new Error(`Section ${sec.id} is missing required metadata fields.`);
    }
    if (sec.articles.length < 3 || sec.articles.length > 5) {
      throw new Error(`Section ${sec.id} (${sec.title}) must have 3-5 articles, found ${sec.articles.length}`);
    }

    for (const art of sec.articles) {
      totalArticles++;
      if (seenUrls.has(art.url)) {
        throw new Error(`Duplicate URL detected: ${art.url}`);
      }
      seenUrls.add(art.url);

      if (seenTitles.has(art.title)) {
        throw new Error(`Duplicate article title detected: ${art.title}`);
      }
      seenTitles.add(art.title);

      const mdxPath = path.join(CONTENT_DIR, art.collection, `${art.slug}.mdx`);
      const mdPath = path.join(CONTENT_DIR, art.collection, `${art.slug}.md`);
      const filePath = fs.existsSync(mdxPath) ? mdxPath : fs.existsSync(mdPath) ? mdPath : null;

      if (!filePath) {
        throw new Error(`Missing content file for ${art.collection}/${art.slug}`);
      }

      const raw = fs.readFileSync(filePath, 'utf-8');
      for (const field of [
        'title:',
        'summary:',
        'publishedAt:',
        'updatedAt:',
        'primaryKeyword:',
        'secondaryKeyword:',
        'tertiaryKeyword:',
        'faq:',
        'references:',
      ]) {
        if (!raw.includes(field)) {
          throw new Error(`Content file ${filePath} missing frontmatter field "${field}"`);
        }
      }

      const body = extractBody(raw);
      if (!body.includes('## ') || !body.includes('### ')) {
        throw new Error(`Content file ${filePath} must include both H2 (##) and H3 (###) headings`);
      }

      const cnCount = countChineseChars(body);
      if (cnCount < 1500) {
        throw new Error(
          `Content file ${art.collection}/${art.slug} has only ${cnCount} Chinese chars (minimum 1500 required)`
        );
      }
    }
  }

  console.log(
    `[validate-content] Verified ${targetSections.length} sections and ${totalArticles} static articles (all >= 1500 Chinese chars, 0 URL/title conflicts).`
  );
}

const isCli =
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('validate-content.ts');

if (isCli) {
  const arg = process.argv.find((a) => a.startsWith('--sections='));
  const filter = arg ? arg.replace('--sections=', '').split(',').map((s) => s.trim()) : undefined;
  validateContent(filter);
}

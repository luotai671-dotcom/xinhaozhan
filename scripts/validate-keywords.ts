import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const REQUIRED_TIER1 = [
  '机场推荐',
  '机场排行榜',
  '机场测评',
  '机场价格',
  '机场线路',
  '机场测速',
  '机场教程',
  '机场技术',
  '机场避坑',
  'VPN推荐',
];

export function validateKeywords(): void {
  const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'site.json'), 'utf-8'));
  const keywords = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'keywords.json'), 'utf-8'));
  const sections = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'homepage-sections.json'), 'utf-8'));

  if (site.coreKeyword !== keywords.coreKeyword) {
    throw new Error(`Core keyword mismatch: site.json="${site.coreKeyword}" vs keywords.json="${keywords.coreKeyword}"`);
  }

  if (!site.title.includes(keywords.coreKeyword) || !site.description.includes(keywords.coreKeyword)) {
    throw new Error(`Homepage title/description must include core keyword "${keywords.coreKeyword}"`);
  }

  for (const sec of sections) {
    if (!Array.isArray(sec.keywords) || sec.keywords.length < keywords.validationRules.minKeywordsPerSection) {
      throw new Error(`Section ${sec.id} (${sec.title}) has fewer than ${keywords.validationRules.minKeywordsPerSection} keywords`);
    }
    if (!sec.description || sec.description.length < keywords.validationRules.minDescriptionLength) {
      throw new Error(`Section ${sec.id} (${sec.title}) description is too short`);
    }
  }

  const keywordMapPath = path.join(ROOT, 'docs', 'seo', 'keyword-map.json');
  const contentMapPath = path.join(ROOT, 'docs', 'seo', 'content-map.csv');
  const intentMapPath = path.join(ROOT, 'docs', 'seo', 'search-intent-map.json');

  for (const p of [keywordMapPath, contentMapPath, intentMapPath]) {
    if (!fs.existsSync(p)) {
      throw new Error(`Missing Phase 2 SEO keyword database file: ${p}`);
    }
  }

  const keywordMap = JSON.parse(fs.readFileSync(keywordMapPath, 'utf-8'));
  const tier1Names = keywordMap.tier1Keywords.map((t: { keyword: string }) => t.keyword);

  for (const reqKw of REQUIRED_TIER1) {
    if (!tier1Names.includes(reqKw)) {
      throw new Error(`Missing required Tier-1 keyword in keyword-map.json: ${reqKw}`);
    }
  }

  let t2Count = 0;
  let t3Count = 0;
  for (const t1 of keywordMap.tier1Keywords) {
    if (!t1.targetUrl) throw new Error(`Tier-1 keyword "${t1.keyword}" missing targetUrl`);
    if (!t1.tier2Keywords || t1.tier2Keywords.length === 0) {
      throw new Error(`Tier-1 keyword "${t1.keyword}" has no Tier-2 keywords`);
    }
    for (const t2 of t1.tier2Keywords) {
      t2Count++;
      if (!t2.targetUrl) throw new Error(`Tier-2 keyword "${t2.keyword}" missing targetUrl`);
      if (!t2.tier3Keywords || t2.tier3Keywords.length === 0) {
        throw new Error(`Tier-2 keyword "${t2.keyword}" has no Tier-3 keywords`);
      }
      for (const t3 of t2.tier3Keywords) {
        t3Count++;
        if (!t3.targetUrl) throw new Error(`Tier-3 keyword "${t3.keyword}" missing targetUrl`);
      }
    }
  }

  console.log(
    `[validate-keywords] Verified 10 Tier-1, ${t2Count} Tier-2, and ${t3Count} Tier-3 keyword mappings.`
  );
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('validate-keywords.ts')
) {
  validateKeywords();
}

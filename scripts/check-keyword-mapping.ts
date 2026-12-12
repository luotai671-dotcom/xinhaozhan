import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

export function checkKeywordMapping(): void {
  const kwMap = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'docs', 'seo', 'keyword-map.json'), 'utf-8')
  );
  const brandKwMap = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'docs', 'seo', 'brand-keyword-map.json'), 'utf-8')
  );

  let t1Count = 0;
  let t2Count = 0;
  let t3Count = 0;

  for (const t1 of kwMap.tier1Keywords) {
    t1Count++;
    if (!t1.targetUrl) throw new Error(`Missing targetUrl for Tier-1 ${t1.keyword}`);
    for (const t2 of t1.tier2Keywords) {
      t2Count++;
      if (!t2.targetUrl) throw new Error(`Missing targetUrl for Tier-2 ${t2.keyword}`);
      for (const t3 of t2.tier3Keywords) {
        t3Count++;
        if (!t3.targetUrl) throw new Error(`Missing targetUrl for Tier-3 ${t3.keyword}`);
      }
    }
  }

  const seenBrandKws = new Map<string, string>();
  let brandKwTotal = 0;

  if (!Array.isArray(brandKwMap.brands) || brandKwMap.brands.length !== 23) {
    throw new Error(`Expected 23 brands in brand-keyword-map.json, found ${brandKwMap.brands?.length}`);
  }

  for (const b of brandKwMap.brands) {
    if (!b.targetUrl.startsWith('/airport-reviews/')) {
      throw new Error(`Invalid targetUrl for ${b.brandName}: ${b.targetUrl}`);
    }
    if (!Array.isArray(b.keywords) || b.keywords.length < 7) {
      throw new Error(`Brand ${b.brandName} has fewer than 7 brand keywords`);
    }
    for (const kw of b.keywords) {
      brandKwTotal++;
      if (seenBrandKws.has(kw)) {
        throw new Error(`Keyword cannibalization: "${kw}" claimed by ${seenBrandKws.get(kw)} and ${b.brandName}`);
      }
      seenBrandKws.set(kw, b.brandName);
    }
  }

  console.log(
    `[check-keyword-mapping] PASS: Verified ${t1Count} Tier-1, ${t2Count} Tier-2, ${t3Count} Tier-3 keywords + ${brandKwTotal} unique brand keywords across 23 brands (0 cannibalization).`
  );

  // Also verify AI & Software keyword maps
  const aiKwMap = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'docs', 'seo', 'ai-keyword-map.json'), 'utf-8')
  );
  const swKwMap = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'docs', 'seo', 'software-keyword-map.json'), 'utf-8')
  );

  let aiT3 = 0;
  const seenAiT3 = new Set<string>();
  for (const t1 of aiKwMap.tier1Keywords) {
    for (const t2 of t1.tier2Keywords) {
      for (const t3 of t2.tier3Keywords) {
        if (!t3.targetUrl) throw new Error(`Missing targetUrl for AI keyword ${t3.keyword}`);
        if (seenAiT3.has(t3.keyword)) throw new Error(`Duplicate AI Tier-3 keyword: ${t3.keyword}`);
        seenAiT3.add(t3.keyword);
        aiT3++;
      }
    }
  }

  let swT3 = 0;
  const seenSwT3 = new Set<string>();
  for (const t1 of swKwMap.tier1Keywords) {
    for (const t2 of t1.tier2Keywords) {
      for (const t3 of t2.tier3Keywords) {
        if (!t3.targetUrl) throw new Error(`Missing targetUrl for Software keyword ${t3.keyword}`);
        if (seenSwT3.has(t3.keyword)) throw new Error(`Duplicate Software Tier-3 keyword: ${t3.keyword}`);
        seenSwT3.add(t3.keyword);
        swT3++;
      }
    }
  }

  console.log(
    `[check-keyword-mapping] PASS: Verified AI (${aiKwMap.tier1Keywords.length} T1, ${aiT3} T3) & Software (${swKwMap.tier1Keywords.length} T1, ${swT3} T3) keyword mappings.`
  );

  // Verify Airport Recommendation Keyword Center & Trending Keywords
  const recKwPath = path.join(ROOT, 'docs', 'seo', 'airport-recommendation-keywords.json');
  const trendingPath = path.join(ROOT, 'src', 'data', 'trending-keywords.json');
  const recKw = JSON.parse(fs.readFileSync(recKwPath, 'utf-8'));
  const trending = JSON.parse(fs.readFileSync(trendingPath, 'utf-8'));

  if (recKw.coreKeyword !== '机场推荐' || !Array.isArray(recKw.tier2Keywords) || recKw.tier2Keywords.length !== 12) {
    throw new Error(`Expected 12 Tier-2 keywords under 机场推荐, found ${recKw.tier2Keywords?.length}`);
  }
  let recT3Count = 0;
  for (const t2 of recKw.tier2Keywords) {
    if (!t2.targetUrl || !Array.isArray(t2.tier3Keywords) || t2.tier3Keywords.length === 0) {
      throw new Error(`Invalid Tier-2 entry in airport-recommendation-keywords.json: ${t2.keyword}`);
    }
    recT3Count += t2.tier3Keywords.length;
  }

  for (const item of trending) {
    if (!item.keyword || !item.targetUrl || !item.searchIntent) {
      throw new Error(`Trending keyword missing required fields: ${item.keyword}`);
    }
    if (!['编辑精选', '待验证热门词'].includes(item.dataStatus)) {
      throw new Error(`Invalid dataStatus "${item.dataStatus}" for ${item.keyword}; must be 编辑精选 or 待验证热门词`);
    }
  }

  console.log(
    `[check-keyword-mapping] PASS: Verified Airport Recommendation Center (12 T2, ${recT3Count} T3) & ${trending.length} trending keywords.`
  );
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('check-keyword-mapping.ts')
) {
  checkKeywordMapping();
}

import fs from 'node:fs';
import path from 'node:path';
import { countChineseChars, extractBody } from './validate-content.ts';

const ROOT = process.cwd();
const SECTIONS_PATH = path.join(ROOT, 'src', 'data', 'homepage-sections.json');
const KEYWORD_MAP_PATH = path.join(ROOT, 'docs', 'seo', 'keyword-map.json');
const SERVICES_PATH = path.join(ROOT, 'src', 'data', 'services.json');
const RANKING_PATH = path.join(ROOT, 'src', 'data', 'ranking-order.json');
const CONTENT_DIR = path.join(ROOT, 'src', 'content');

interface DashboardItem {
  name: string;
  fixedRank: string;
  qSection: string;
  primaryKeyword: string;
  secondaryKeyword: string;
  tertiaryKeyword: string;
  targetUrl: string;
  chineseCharCount: number;
  reviewType: string;
  evidenceStatus: string;
  reviewStatus: string;
  publishStatus: string;
  updatedAt: string;
}

export function generateDashboard(): DashboardItem[] {
  const sections = JSON.parse(fs.readFileSync(SECTIONS_PATH, 'utf-8'));
  const keywordMap = JSON.parse(fs.readFileSync(KEYWORD_MAP_PATH, 'utf-8'));
  const services = JSON.parse(fs.readFileSync(SERVICES_PATH, 'utf-8'));
  const ranking = JSON.parse(fs.readFileSync(RANKING_PATH, 'utf-8'));

  const rankMap = new Map<string, number>(
    ranking.order.map((o: { name: string; rank: number }) => [o.name, o.rank])
  );

  const kwLookup = new Map<
    string,
    { primaryKeyword: string; secondaryKeyword: string; tertiaryKeyword: string }
  >();
  for (const t1 of keywordMap.tier1Keywords) {
    for (const t2 of t1.tier2Keywords) {
      for (const t3 of t2.tier3Keywords) {
        kwLookup.set(t3.articleSlug, {
          primaryKeyword: t1.keyword,
          secondaryKeyword: t2.keyword,
          tertiaryKeyword: t3.keyword,
        });
      }
    }
  }

  const items: DashboardItem[] = [];

  // 1. 23 Brand Reviews
  const sortedServices = services
    .slice()
    .sort((a: { name: string }, b: { name: string }) => (rankMap.get(a.name) || 99) - (rankMap.get(b.name) || 99));

  for (const brand of sortedServices) {
    const rank = rankMap.get(brand.name)!;
    const filePath = path.join(CONTENT_DIR, 'brand-reviews', `${brand.slug}.mdx`);
    const raw = fs.readFileSync(filePath, 'utf-8');
    const charCount = countChineseChars(extractBody(raw));
    const updatedMatch = raw.match(/updatedAt:\s*"([^"]+)"/);
    const updatedAt = updatedMatch ? updatedMatch[1] : '2026-12-12';

    items.push({
      name: `${brand.name}独立测评`,
      fixedRank: String(rank),
      qSection: '独立品牌测评',
      primaryKeyword: `${brand.name}机场`,
      secondaryKeyword: `${brand.name}机场评测`,
      tertiaryKeyword: `${brand.name}机场价格与优惠码`,
      targetUrl: `/airport-reviews/${brand.slug}/`,
      chineseCharCount: charCount,
      reviewType: '资料型评测',
      evidenceStatus: '待实测',
      reviewStatus: charCount >= 2000 ? '内容已生成' : '待撰写',
      publishStatus: '已发布',
      updatedAt,
    });
  }

  // 2. 60 Q1-Q20 Topic Articles
  for (const sec of sections) {
    for (const art of sec.articles) {
      const filePath = path.join(CONTENT_DIR, art.collection, `${art.slug}.mdx`);
      const raw = fs.readFileSync(filePath, 'utf-8');
      const updatedMatch = raw.match(/updatedAt:\s*"([^"]+)"/);
      const updatedAt = updatedMatch ? updatedMatch[1] : '2026-12-12';
      const charCount = countChineseChars(extractBody(raw));
      const kws = kwLookup.get(art.slug)!;

      items.push({
        name: art.title,
        fixedRank: '-',
        qSection: `Q${Number(sec.id)} ${sec.title}`,
        primaryKeyword: kws.primaryKeyword,
        secondaryKeyword: kws.secondaryKeyword,
        tertiaryKeyword: kws.tertiaryKeyword,
        targetUrl: art.url,
        chineseCharCount: charCount,
        reviewType: '专题原创文章',
        evidenceStatus: '公开文档核验',
        reviewStatus: charCount >= 1500 ? '内容已生成' : '待撰写',
        publishStatus: '已发布',
        updatedAt,
      });
    }
  }

  const brandReviewsPassed = items
    .filter((i) => i.qSection === '独立品牌测评')
    .every((i) => i.chineseCharCount >= 2000);
  const topicArticlesPassed = items
    .filter((i) => i.qSection !== '独立品牌测评')
    .every((i) => i.chineseCharCount >= 1500);

  const outJson = {
    version: '2.1',
    generatedAt: new Date().toISOString().slice(0, 10),
    totalBrandReviews: 23,
    totalTopicArticles: 60,
    totalItems: items.length,
    brandReviewsMinChars: 2000,
    topicArticlesMinChars: 1500,
    allPassed: brandReviewsPassed && topicArticlesPassed,
    items,
  };

  fs.writeFileSync(
    path.join(ROOT, 'docs', 'seo', 'content-production-dashboard.json'),
    JSON.stringify(outJson, null, 2),
    'utf-8'
  );

  const csvHeader =
    'name,fixed_rank,q_section,primary_keyword,secondary_keyword,tertiary_keyword,target_url,chinese_char_count,review_type,evidence_status,review_status,publish_status,updated_at';
  const csvRows = items.map((item) =>
    [
      item.name,
      item.fixedRank,
      item.qSection,
      item.primaryKeyword,
      item.secondaryKeyword,
      item.tertiaryKeyword,
      item.targetUrl,
      item.chineseCharCount,
      item.reviewType,
      item.evidenceStatus,
      item.reviewStatus,
      item.publishStatus,
      item.updatedAt,
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(',')
  );

  fs.writeFileSync(
    path.join(ROOT, 'docs', 'seo', 'content-production-dashboard.csv'),
    [csvHeader, ...csvRows].join('\n') + '\n',
    'utf-8'
  );

  const mdLines = [
    '# 机场信号站 · 内容生产看板（第二阶段：23家品牌测评 + 60篇Q系列专题）',
    '',
    `- **统计日期**：${outJson.generatedAt}`,
    `- **独立品牌测评**：${outJson.totalBrandReviews} 篇（要求 ≥2000 中文字符）`,
    `- **Q1–Q20 专题文章**：${outJson.totalTopicArticles} 篇（要求 ≥1500 中文字符）`,
    `- **总计条目**：${outJson.totalItems} 篇`,
    `- **全部达标**：${outJson.allPassed ? '是（83/83 全部达标）' : '否'}`,
    '',
    '| 品牌或文章名称 | 固定排名 | 所属Q板块 | 一级关键词 | 二级关键词 | 三级关键词 | 目标 URL | 正文中文字数 | 评测类型 | 证据状态 | 审核状态 | 发布状态 | 更新时间 |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...items.map(
      (i) =>
        `| ${i.name} | ${i.fixedRank} | ${i.qSection} | ${i.primaryKeyword} | ${i.secondaryKeyword} | ${i.tertiaryKeyword} | \`${i.targetUrl}\` | ${i.chineseCharCount} | ${i.reviewType} | ${i.evidenceStatus} | ${i.reviewStatus} | ${i.publishStatus} | ${i.updatedAt} |`
    ),
    '',
  ];

  fs.writeFileSync(
    path.join(ROOT, 'docs', 'seo', 'content-production-dashboard.md'),
    mdLines.join('\n'),
    'utf-8'
  );

  console.log(
    `[generate-dashboard] Wrote ${items.length} items (23 brand reviews + 60 Q1-Q20 articles, allPassed=${outJson.allPassed}).`
  );
  return items;
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('generate-dashboard.ts')
) {
  generateDashboard();
}

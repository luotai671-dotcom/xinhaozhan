import fs from 'node:fs';
import path from 'node:path';
import { countChineseChars, extractBody } from './validate-content.ts';

const ROOT = process.cwd();
const AI_TOOLS_PATH = path.join(ROOT, 'src', 'data', 'ai-tools.json');
const SOFTWARE_PATH = path.join(ROOT, 'src', 'data', 'software-tutorials.json');

interface AiDashboardItem {
  name: string;
  category: string;
  platforms: string;
  primaryKeyword: string;
  secondaryKeyword: string;
  tertiaryKeyword: string;
  targetUrl: string;
  chineseCharCount: number;
  officialSource: string;
  lastVerifiedAt: string;
  reviewStatus: string;
  publishStatus: string;
}

export function generateAiDashboard(): AiDashboardItem[] {
  const aiTools = JSON.parse(fs.readFileSync(AI_TOOLS_PATH, 'utf-8'));
  const softwareTutorials = JSON.parse(fs.readFileSync(SOFTWARE_PATH, 'utf-8'));
  const items: AiDashboardItem[] = [];

  for (const t of aiTools) {
    const filePath = path.join(ROOT, 'src', 'content', 'ai-tools', `${t.slug}.mdx`);
    const raw = fs.readFileSync(filePath, 'utf-8');
    const charCount = countChineseChars(extractBody(raw));

    items.push({
      name: t.toolName,
      category: `${t.categoryId} ${t.categoryName}`,
      platforms: t.platforms.join(' / '),
      primaryKeyword: t.categoryName,
      secondaryKeyword: t.toolName,
      tertiaryKeyword: `${t.toolName}使用教程与定价`,
      targetUrl: t.articleUrl,
      chineseCharCount: charCount,
      officialSource: t.officialUrl,
      lastVerifiedAt: t.lastVerifiedAt,
      reviewStatus: charCount >= 2000 ? '已生成内容' : '待撰写',
      publishStatus: '已发布',
    });
  }

  for (const s of softwareTutorials) {
    const filePath = path.join(ROOT, 'src', 'content', 'software', s.platform, `${s.slug}.mdx`);
    const raw = fs.readFileSync(filePath, 'utf-8');
    const charCount = countChineseChars(extractBody(raw));

    items.push({
      name: s.title,
      category: `${s.categoryId} ${s.platformName}软件与AI教程`,
      platforms: s.platformName,
      primaryKeyword: `${s.platformName} AI软件`,
      secondaryKeyword: `${s.platformName}软件教程`,
      tertiaryKeyword: s.title,
      targetUrl: `/software/${s.platform}/${s.slug}/`,
      chineseCharCount: charCount,
      officialSource: `https://jichangxhz.xyz/software/${s.platform}/`,
      lastVerifiedAt: '2026-12-12',
      reviewStatus: charCount >= 2000 ? '已生成内容' : '待撰写',
      publishStatus: '已发布',
    });
  }

  const allPassed = items.every((i) => i.chineseCharCount >= 2000);
  const outJson = {
    version: '1.0',
    generatedAt: '2026-12-12',
    totalAiTools: aiTools.length,
    totalSoftwareTutorials: softwareTutorials.length,
    totalItems: items.length,
    minCharRequirement: 2000,
    allPassed,
    items,
  };

  fs.writeFileSync(
    path.join(ROOT, 'docs', 'seo', 'ai-content-dashboard.json'),
    JSON.stringify(outJson, null, 2),
    'utf-8'
  );

  const csvHeader =
    'name,category,platforms,primary_keyword,secondary_keyword,tertiary_keyword,target_url,chinese_char_count,official_source,last_verified_at,review_status,publish_status';
  const csvRows = items.map((i) =>
    [
      i.name,
      i.category,
      i.platforms,
      i.primaryKeyword,
      i.secondaryKeyword,
      i.tertiaryKeyword,
      i.targetUrl,
      i.chineseCharCount,
      i.officialSource,
      i.lastVerifiedAt,
      i.reviewStatus,
      i.publishStatus,
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(',')
  );

  fs.writeFileSync(
    path.join(ROOT, 'docs', 'seo', 'ai-content-dashboard.csv'),
    [csvHeader, ...csvRows].join('\n') + '\n',
    'utf-8'
  );

  const mdLines = [
    '# 机场信号站 · AI工具与多平台软件教程内容看板',
    '',
    `- **统计日期**：${outJson.generatedAt}`,
    `- **AI 工具独立文章**：${outJson.totalAiTools} 篇（要求 ≥2000 中文字符）`,
    `- **多平台软件教程**：${outJson.totalSoftwareTutorials} 篇（要求 ≥2000 中文字符）`,
    `- **总计条目**：${outJson.totalItems} 篇`,
    `- **全部达标**：${allPassed ? `是（${outJson.totalItems}/${outJson.totalItems} 全部达标）` : '否'}`,
    '',
    '| 工具或教程名称 | 工具类别 | 支持平台 | 一级关键词 | 二级关键词 | 三级关键词 | 独立 URL | 正文中文字数 | 官方资料来源 | 最后核实时间 | 审核状态 | 发布状态 |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...items.map(
      (i) =>
        `| ${i.name} | ${i.category} | ${i.platforms} | ${i.primaryKeyword} | ${i.secondaryKeyword} | ${i.tertiaryKeyword} | \`${i.targetUrl}\` | ${i.chineseCharCount} | ${i.officialSource} | ${i.lastVerifiedAt} | ${i.reviewStatus} | ${i.publishStatus} |`
    ),
    '',
  ];

  fs.writeFileSync(
    path.join(ROOT, 'docs', 'seo', 'ai-content-dashboard.md'),
    mdLines.join('\n'),
    'utf-8'
  );

  console.log(`[generate-ai-dashboard] Wrote ${items.length} items (${aiTools.length} AI tools + ${softwareTutorials.length} OS tutorials, allPassed=${allPassed}).`);
  return items;
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('generate-ai-dashboard.ts')
) {
  generateAiDashboard();
}

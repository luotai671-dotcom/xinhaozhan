import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RANKING_PATH = path.join(ROOT, 'src', 'data', 'ranking-order.json');
const SERVICES_PATH = path.join(ROOT, 'src', 'data', 'services.json');

const GROUP_3_TO_6 = new Set(['榴莲云', '环球梯', '神行加速', '云界线']);
const GROUP_8_TO_23 = new Set([
  '光速云',
  '光年梯',
  '隐形人',
  '飞V',
  '二猫云',
  '闪跃',
  '灵动云',
  '梯子云',
  '暮光加速',
  '浪网',
  '边缘节点',
  '速界',
  '瞬云',
  '云图',
  '鲲鹏加速',
  '星岛梦',
]);

export function checkRankingOrder(): void {
  const ranking = JSON.parse(fs.readFileSync(RANKING_PATH, 'utf-8'));
  const services = JSON.parse(fs.readFileSync(SERVICES_PATH, 'utf-8'));
  const serviceNames = new Set(services.map((s: { name: string }) => s.name));

  if (!Array.isArray(ranking.order) || ranking.order.length !== 23) {
    throw new Error(`Expected 23 entries in ranking-order.json, found ${ranking.order?.length}`);
  }

  const seenRanks = new Set<number>();
  const seenNames = new Set<string>();

  for (const entry of ranking.order) {
    if (seenRanks.has(entry.rank)) throw new Error(`Duplicate rank: ${entry.rank}`);
    if (seenNames.has(entry.name)) throw new Error(`Duplicate brand in ranking: ${entry.name}`);
    if (!serviceNames.has(entry.name)) throw new Error(`Unknown brand in ranking: ${entry.name}`);
    seenRanks.add(entry.rank);
    seenNames.add(entry.name);

    if (entry.rank === 1 && entry.name !== '闪电鼠') {
      throw new Error(`Rank 1 must be 闪电鼠, got ${entry.name}`);
    }
    if (entry.rank === 2 && entry.name !== '大佬云') {
      throw new Error(`Rank 2 must be 大佬云, got ${entry.name}`);
    }
    if (entry.rank >= 3 && entry.rank <= 6 && !GROUP_3_TO_6.has(entry.name)) {
      throw new Error(`Rank ${entry.rank} must be in {榴莲云,环球梯,神行加速,云界线}, got ${entry.name}`);
    }
    if (entry.rank === 7 && entry.name !== '极连云') {
      throw new Error(`Rank 7 must be 极连云, got ${entry.name}`);
    }
    if (entry.rank >= 8 && entry.rank <= 23 && !GROUP_8_TO_23.has(entry.name)) {
      throw new Error(`Rank ${entry.rank} must be in remaining 16 brands, got ${entry.name}`);
    }
  }

  console.log('[check-ranking-order] PASS: Fixed ranking rules verified for all 23 brands (Ranks 1, 2, 3-6, 7, 8-23).');
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('check-ranking-order.ts')
) {
  checkRankingOrder();
}

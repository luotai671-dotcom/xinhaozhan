import { checkBrandCount } from './check-brand-count.ts';
import { checkBrandLinks } from './check-brand-links.ts';
import { checkRankingOrder } from './check-ranking-order.ts';
import { checkReviewWordCount } from './check-review-word-count.ts';

export function validateBrandData(): void {
  checkBrandCount();
  checkBrandLinks();
  checkRankingOrder();
  checkReviewWordCount();
  console.log('[validate-brand-data] PASS: All 23 brands, affiliate links, fixed ranking, and >=2000 char reviews verified.');
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('validate-brand-data.ts')
) {
  validateBrandData();
}

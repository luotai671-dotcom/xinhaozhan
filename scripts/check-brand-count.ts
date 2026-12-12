import fs from 'node:fs';
import path from 'node:path';

const SERVICES_PATH = path.resolve(process.cwd(), 'src', 'data', 'services.json');

export function checkBrandCount(): void {
  const services = JSON.parse(fs.readFileSync(SERVICES_PATH, 'utf-8'));
  if (!Array.isArray(services) || services.length !== 23) {
    throw new Error(`Expected exactly 23 brands in services.json, found ${services?.length}`);
  }

  const names = new Set<string>();
  const slugs = new Set<string>();

  for (const item of services) {
    if (!item.name || !item.slug || !item.affiliateUrl || !item.inviteCode || !item.startingPrice || !item.protocol) {
      throw new Error(`Brand ${item.name || item.id} is missing required fields`);
    }
    if (names.has(item.name)) throw new Error(`Duplicate brand name: ${item.name}`);
    if (slugs.has(item.slug)) throw new Error(`Duplicate brand slug: ${item.slug}`);
    names.add(item.name);
    slugs.add(item.slug);
  }

  console.log(`[check-brand-count] PASS: Verified ${services.length} unique airport brands in services.json.`);
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('check-brand-count.ts')
) {
  checkBrandCount();
}

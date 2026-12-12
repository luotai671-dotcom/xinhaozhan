import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = (process.env.SITE_URL || 'https://jichangxhz.xyz').replace(/\/+$/, '');
const SITEMAP_PATH = path.resolve(process.cwd(), 'dist', 'sitemap.xml');

export async function runIndexNow(options: { dryRun: boolean }) {
  if (!fs.existsSync(SITEMAP_PATH)) {
    throw new Error('dist/sitemap.xml not found. Run npm run build first.');
  }

  const xml = fs.readFileSync(SITEMAP_PATH, 'utf-8');
  const urlList = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  const key = process.env.INDEXNOW_KEY || '';
  const host = new URL(SITE_URL).host;

  const payload = {
    host,
    key: key || '<INDEXNOW_KEY>',
    keyLocation: `${SITE_URL}/${key || '<INDEXNOW_KEY>'}.txt`,
    urlList,
  };

  if (options.dryRun || !key) {
    console.log(
      `[submit-indexnow] Dry-run ready: ${urlList.length} URLs prepared for ${host} (endpoint: https://api.indexnow.org/indexnow).`
    );
    if (!key) {
      console.log('[submit-indexnow] Note: Set INDEXNOW_KEY in environment when ready to submit live.');
    }
    return { dryRun: true, urlCount: urlList.length, payload };
  }

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  console.log(`[submit-indexnow] POST https://api.indexnow.org/indexnow -> HTTP ${res.status}`);
  if (!res.ok) {
    throw new Error(`IndexNow submission failed with status ${res.status}`);
  }
  return { dryRun: false, status: res.status, urlCount: urlList.length };
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('submit-indexnow.ts')
) {
  const dryRun = !process.argv.includes('--submit');
  runIndexNow({ dryRun }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

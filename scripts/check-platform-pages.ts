import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const SOFTWARE_PATH = path.join(ROOT, 'src', 'data', 'software-tutorials.json');

const PLATFORMS = ['windows', 'macos', 'linux', 'ios', 'android', 'ipados'];

export function checkPlatformPages(): void {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ not found. Run astro build first.');
  }

  const tutorials = JSON.parse(fs.readFileSync(SOFTWARE_PATH, 'utf-8'));

  const aiHub = path.join(DIST_DIR, 'ai-tools', 'index.html');
  if (!fs.existsSync(aiHub)) {
    throw new Error('Missing built /ai-tools/index.html');
  }

  for (const p of PLATFORMS) {
    const hubPath = path.join(DIST_DIR, 'software', p, 'index.html');
    if (!fs.existsSync(hubPath)) {
      throw new Error(`Missing built platform hub: /software/${p}/index.html`);
    }
    const hubHtml = fs.readFileSync(hubPath, 'utf-8');
    const platformTutorials = tutorials.filter((t: { platform: string }) => t.platform === p);
    for (const tut of platformTutorials) {
      if (!hubHtml.includes(`/software/${p}/${tut.slug}/`)) {
        throw new Error(`Platform hub /software/${p}/ does not link to tutorial ${tut.slug}`);
      }
      const tutHtml = path.join(DIST_DIR, 'software', p, tut.slug, 'index.html');
      if (!fs.existsSync(tutHtml)) {
        throw new Error(`Missing built software tutorial: /software/${p}/${tut.slug}/index.html`);
      }
    }
  }

  console.log(`[check-platform-pages] PASS: Verified /ai-tools/ hub, all ${PLATFORMS.length} OS platform hubs, and all ${tutorials.length} tutorial pages in dist/.`);
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('check-platform-pages.ts')
) {
  checkPlatformPages();
}

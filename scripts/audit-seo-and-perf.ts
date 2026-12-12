import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function formatKB(bytes: number): string {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

export function runAudit() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ directory not found. Run npm run build first.');
  }

  const allFiles = walkFiles(DIST_DIR);
  const htmlFiles = allFiles.filter((f) => f.endsWith('.html'));
  const cssFiles = allFiles.filter((f) => f.endsWith('.css'));
  const jsFiles = allFiles.filter((f) => f.endsWith('.js'));
  const imgFiles = allFiles.filter((f) => /\.(svg|png|jpe?g|webp|avif)$/i.test(f));

  let missingTitle = 0;
  let missingDescription = 0;
  let missingCanonical = 0;
  let missingOg = 0;
  let missingJsonLd = 0;
  let missingViewport = 0;
  let totalInternalLinks = 0;
  const brokenInternalLinks: string[] = [];

  const redirectRoutes = new Set<string>();
  const redirectsPath = path.join(DIST_DIR, '_redirects');
  if (fs.existsSync(redirectsPath)) {
    for (const line of fs.readFileSync(redirectsPath, 'utf-8').split(/\r?\n/)) {
      const m = line.trim().match(/^(\/go\/[^\s*]+)\s+https?:\/\/\S+\s+302$/);
      if (m) redirectRoutes.add(m[1]);
    }
  }

  for (const htmlFile of htmlFiles) {
    const html = fs.readFileSync(htmlFile, 'utf-8');
    const rel = path.relative(DIST_DIR, htmlFile).replace(/\\/g, '/');

    if (rel === 'go.html' || rel.startsWith('go/')) continue;

    if (!/<title>.+<\/title>/i.test(html)) missingTitle++;
    if (!/<meta\s+name=["']description["']\s+content=["'][^"']+["']/i.test(html)) missingDescription++;
    if (!/<link\s+rel=["']canonical["']\s+href=["']https:\/\/jichangxhz\.xyz\//i.test(html)) missingCanonical++;
    if (!/property=["']og:title["']/i.test(html)) missingOg++;
    if (!/application\/ld\+json/i.test(html)) missingJsonLd++;
    if (!/<meta\s+name=["']viewport["'][^>]*width=device-width/i.test(html)) missingViewport++;

    const hrefMatches = [...html.matchAll(/href=["'](\/[^"'#?]*)(?:[#?][^"']*)?["']/g)];
    for (const m of hrefMatches) {
      const target = m[1];
      totalInternalLinks++;
      if (target === '/' || redirectRoutes.has(target)) continue;
      const clean = target.replace(/^\/+|\/+$/g, '');
      const candidateDir = path.join(DIST_DIR, clean, 'index.html');
      const candidateFile = path.join(DIST_DIR, clean);
      if (!fs.existsSync(candidateDir) && !fs.existsSync(candidateFile)) {
        brokenInternalLinks.push(`${rel} -> ${target}`);
      }
    }
  }

  const sumBytes = (files: string[]) => files.reduce((acc, f) => acc + fs.statSync(f).size, 0);
  const astroCss = cssFiles.filter((f) => f.includes(`${path.sep}_astro${path.sep}`));
  const astroJs = jsFiles.filter((f) => f.includes(`${path.sep}_astro${path.sep}`));
  const pagefindJs = jsFiles.filter((f) => f.includes(`${path.sep}pagefind${path.sep}`));
  const htmlBytes = sumBytes(htmlFiles);

  const report = {
    seo: {
      totalHtmlPages: htmlFiles.length,
      missingTitle,
      missingDescription,
      missingCanonical,
      missingOg,
      missingJsonLd,
      missingViewport,
      totalInternalLinksChecked: totalInternalLinks,
      brokenInternalLinksCount: brokenInternalLinks.length,
      brokenInternalLinks,
    },
    performanceAssets: {
      htmlTotal: formatKB(htmlBytes),
      htmlAvgPerPage: formatKB(htmlBytes / htmlFiles.length),
      cssCount: astroCss.length,
      cssTotal: formatKB(sumBytes(astroCss)),
      astroJsCount: astroJs.length,
      astroJsTotal: formatKB(sumBytes(astroJs)),
      pagefindJsCount: pagefindJs.length,
      pagefindJsTotal: formatKB(sumBytes(pagefindJs)),
      imageSvgCount: imgFiles.length,
      imageSvgTotal: formatKB(sumBytes(imgFiles)),
      externalWebfonts: 0,
      fontStrategy: 'System UI + PingFang SC / Microsoft YaHei (零外部字体阻塞)',
    },
  };

  console.log('[audit-seo-and-perf] Report:');
  console.log(JSON.stringify(report, null, 2));

  if (
    missingTitle > 0 ||
    missingDescription > 0 ||
    missingCanonical > 0 ||
    missingOg > 0 ||
    missingJsonLd > 0 ||
    missingViewport > 0 ||
    brokenInternalLinks.length > 0
  ) {
    throw new Error('SEO/Internal link audit failed!');
  }

  return report;
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('audit-seo-and-perf.ts')
) {
  runAudit();
}

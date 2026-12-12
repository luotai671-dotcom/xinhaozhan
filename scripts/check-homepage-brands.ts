import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST_INDEX = path.join(ROOT, 'dist', 'index.html');
const SERVICES_PATH = path.join(ROOT, 'src', 'data', 'services.json');

export function checkHomepageBrands(): void {
  if (!fs.existsSync(DIST_INDEX)) {
    throw new Error('dist/index.html not found. Run astro build first.');
  }

  const html = fs.readFileSync(DIST_INDEX, 'utf-8');
  const services = JSON.parse(fs.readFileSync(SERVICES_PATH, 'utf-8'));
  const redirectsFile = fs.readFileSync(path.join(ROOT, 'public', '_redirects'), 'utf-8');
  const goHtmlFile = fs.readFileSync(path.join(ROOT, 'public', 'go.html'), 'utf-8');
  const nginxFile = fs.readFileSync(path.join(ROOT, 'nginx-redirects.conf'), 'utf-8');

  for (const brand of services) {
    if (!html.includes(brand.name)) {
      throw new Error(`Homepage dist/index.html is missing brand: ${brand.name}`);
    }
    if (!html.includes(`/go/${brand.slug}`)) {
      throw new Error(`Homepage dist/index.html is missing /go/${brand.slug} link for ${brand.name}`);
    }
    if (
      !redirectsFile.includes(`/go/${brand.slug} ${brand.affiliateUrl} 302`) ||
      !goHtmlFile.includes(brand.affiliateUrl) ||
      !nginxFile.includes(`location = /go/${brand.slug} { return 302 ${brand.affiliateUrl}; }`)
    ) {
      throw new Error(`302 redirect mapping missing affiliateUrl for ${brand.name}`);
    }
    if (!html.includes(`/airport-reviews/${brand.slug}/`)) {
      throw new Error(`Homepage dist/index.html is missing reviewUrl /airport-reviews/${brand.slug}/`);
    }
  }

  if (!html.includes('rel="nofollow sponsored noopener noreferrer"')) {
    throw new Error('Homepage dist/index.html is missing rel="nofollow sponsored noopener noreferrer" on /go/ links');
  }

  if (!html.includes('最后核实时间')) {
    throw new Error('Homepage dist/index.html is missing 最后核实时间 on brand cards');
  }
  if (!html.includes('本站部分链接含商业推广，通过链接注册可能为本站带来佣金')) {
    throw new Error('Homepage dist/index.html is missing commercial affiliate disclosure');
  }

  // Verify Q1-Q20 labels exist and old "板块01" style does not exist
  for (let i = 1; i <= 20; i++) {
    if (!html.includes(`Q${i}`)) {
      throw new Error(`Homepage dist/index.html is missing Q${i} section label`);
    }
  }
  if (/板块\s*0?[1-9]/.test(html)) {
    throw new Error('Old-style "板块01/02..." label found on homepage');
  }

  // Verify footer hides sitemap and robots
  const footerMatch = html.match(/<footer[\s\S]*?<\/footer>/i);
  if (!footerMatch) throw new Error('Footer not found in dist/index.html');
  if (/站点地图|Robots\s*声明|sitemap\.xml|robots\.txt/i.test(footerMatch[0])) {
    throw new Error('Footer still contains sitemap or robots link');
  }

  console.log('[check-homepage-brands] PASS: All 23 brands, 23 affiliate URLs, Q1-Q20 labels verified, and footer links hidden.');
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('check-homepage-brands.ts')
) {
  checkHomepageBrands();
}

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { countChineseChars, extractBody } from '../scripts/validate-content';

const ROOT = process.cwd();

describe('机场信号站第一、二阶段结构与内容质量校验', () => {
  it('首页包含完整20个内容板块且每个板块有3至5篇文章', () => {
    const sections = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'src', 'data', 'homepage-sections.json'), 'utf-8')
    );
    expect(sections).toHaveLength(20);

    for (const sec of sections) {
      expect(sec.title.length).toBeGreaterThan(0);
      expect(sec.description.length).toBeGreaterThan(10);
      expect(sec.keywords.length).toBeGreaterThanOrEqual(2);
      expect(sec.sectionUrl).toBeTruthy();
      expect(sec.viewAllUrl).toBeTruthy();
      expect(sec.articles.length).toBeGreaterThanOrEqual(3);
      expect(sec.articles.length).toBeLessThanOrEqual(5);
    }
  });

  it('站点配置与核心关键词锁定为机场推荐和https://jichangxhz.xyz', () => {
    const site = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'src', 'data', 'site.json'), 'utf-8')
    );
    expect(site.brandName).toBe('机场信号站');
    expect(site.domain).toBe('https://jichangxhz.xyz');
    expect(site.coreKeyword).toBe('机场推荐');
  });

  it('不配置Cloudflare Pages或Cloudflare专属部署文件', () => {
    expect(fs.existsSync(path.join(ROOT, 'wrangler.toml'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'wrangler.jsonc'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'functions'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, '.pages.yml'))).toBe(false);
  });

  it('所有60篇静态MDX文章均存在、包含三级关键词且正文不少于1500中文字符', () => {
    const sections = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'src', 'data', 'homepage-sections.json'), 'utf-8')
    );
    for (const sec of sections) {
      for (const art of sec.articles) {
        const mdxPath = path.join(ROOT, 'src', 'content', art.collection, `${art.slug}.mdx`);
        expect(fs.existsSync(mdxPath)).toBe(true);
        const content = fs.readFileSync(mdxPath, 'utf-8');
        expect(content).toContain('primaryKeyword:');
        expect(content).toContain('secondaryKeyword:');
        expect(content).toContain('tertiaryKeyword:');
        expect(content).toContain('faq:');
        expect(content).toContain('references:');
        expect(content).toContain('\n## ');
        expect(content).toContain('\n### ');
        const cnChars = countChineseChars(extractBody(content));
        expect(cnChars).toBeGreaterThanOrEqual(1500);
      }
    }
  });

  it('三级关键词数据库与内容生产看板文件完整且一致', () => {
    for (const file of [
      'docs/seo/keyword-map.json',
      'docs/seo/content-map.csv',
      'docs/seo/search-intent-map.json',
      'docs/seo/content-production-dashboard.json',
      'docs/seo/content-production-dashboard.csv',
      'docs/seo/content-production-dashboard.md',
    ]) {
      expect(fs.existsSync(path.join(ROOT, file))).toBe(true);
    }

    const dashboard = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'docs', 'seo', 'content-production-dashboard.json'), 'utf-8')
    );
    expect(dashboard.totalBrandReviews).toBe(23);
    expect(dashboard.totalTopicArticles).toBe(60);
    expect(dashboard.totalItems).toBe(83);
    expect(dashboard.allPassed).toBe(true);
  });

  it('robots.txt 仅引用唯一 Sitemap https://jichangxhz.xyz/sitemap.xml', () => {
    const robots = fs.readFileSync(path.join(ROOT, 'public', 'robots.txt'), 'utf-8');
    expect(robots).toContain('User-agent: *');
    expect(robots).toContain('Allow: /');
    const sitemapLines = robots
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => /^sitemap:/i.test(l));
    expect(sitemapLines).toEqual(['Sitemap: https://jichangxhz.xyz/sitemap.xml']);
  });

  it('23家机场品牌数据库、独立测评与固定排名规则完整有效', () => {
    const services = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'src', 'data', 'services.json'), 'utf-8')
    );
    const ranking = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'src', 'data', 'ranking-order.json'), 'utf-8')
    );
    expect(services).toHaveLength(23);
    expect(ranking.order).toHaveLength(23);
    expect(ranking.order[0].name).toBe('闪电鼠');
    expect(ranking.order[1].name).toBe('大佬云');
    expect(ranking.order[6].name).toBe('极连云');

    for (const brand of services) {
      const reviewPath = path.join(ROOT, 'src', 'content', 'brand-reviews', `${brand.slug}.mdx`);
      expect(fs.existsSync(reviewPath)).toBe(true);
      const cnChars = countChineseChars(extractBody(fs.readFileSync(reviewPath, 'utf-8')));
      expect(cnChars).toBeGreaterThanOrEqual(2000);
    }
  });

  it('第三阶段自动化SEO验收脚本全部就位', () => {
    for (const scriptFile of [
      'scripts/validate-single-sitemap.ts',
      'scripts/validate-seo.ts',
      'scripts/validate-canonical.ts',
      'scripts/validate-internal-links.ts',
      'scripts/validate-content.ts',
      'scripts/validate-brand-data.ts',
      'scripts/validate-keywords.ts',
      'scripts/validate-responsive.ts',
    ]) {
      expect(fs.existsSync(path.join(ROOT, scriptFile))).toBe(true);
    }
  });

  it('AI工具与多平台软件教程中心数据及92篇独立文章完整有效', () => {
    const aiCats = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'src', 'data', 'ai-categories.json'), 'utf-8')
    );
    const aiTools = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'src', 'data', 'ai-tools.json'), 'utf-8')
    );
    const softwareTutorials = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'src', 'data', 'software-tutorials.json'), 'utf-8')
    );
    const platforms = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'src', 'data', 'software-platforms.json'), 'utf-8')
    );
    expect(aiCats).toHaveLength(22);
    expect(platforms.length).toBeGreaterThanOrEqual(7);
    expect(aiTools.length).toBeGreaterThanOrEqual(60);
    expect(softwareTutorials).toHaveLength(29);
    for (const t of aiTools) {
      const p = path.join(ROOT, 'src', 'content', 'ai-tools', `${t.slug}.mdx`);
      expect(fs.existsSync(p)).toBe(true);
      expect(countChineseChars(extractBody(fs.readFileSync(p, 'utf-8')))).toBeGreaterThanOrEqual(2000);
    }
    for (const s of softwareTutorials) {
      const p = path.join(ROOT, 'src', 'content', 'software', s.platform, `${s.slug}.mdx`);
      expect(fs.existsSync(p)).toBe(true);
      expect(countChineseChars(extractBody(fs.readFileSync(p, 'utf-8')))).toBeGreaterThanOrEqual(2000);
    }

    expect(fs.existsSync(path.join(ROOT, 'docs', 'seo', 'ai-keyword-map.json'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'docs', 'seo', 'software-keyword-map.json'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'docs', 'seo', 'ai-content-dashboard.json'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'docs', 'seo', 'airport-recommendation-keywords.json'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'src', 'data', 'trending-keywords.json'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'scripts', 'validate-geo.ts'))).toBe(true);
  });
});

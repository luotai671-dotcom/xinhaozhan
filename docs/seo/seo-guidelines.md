# 机场信号站 SEO 规范文档

- **正式域名**: `https://jichangxhz.xyz`
- **环境变量**: `SITE_URL=https://jichangxhz.xyz`
- **核心关键词**: `机场推荐`

## 页面基础 SEO 要求

1. 每个页面均通过 `SeoHead.astro` 输出独立的 `<title>`、`<meta name="description">` 与 `<link rel="canonical">`。
2. 404 页面配置 `noindex, follow`，并且由 `scripts/generate-sitemap.ts` 自动排除在 `sitemap.xml` 之外。
3. 全站启用 Open Graph (`og:type`, `og:title`, `og:description`, `og:url`, `og:image`) 与 Twitter Card 元信息。
4. 结构化数据 (`JsonLd.astro`)：
   - `Organization` & `WebSite`（含 `SearchAction`）
   - `BreadcrumbList`（分类页与文章页）
   - `Article`（所有静态文章页）
   - `FAQPage`（首页与文章页 FAQ）
5. `public/robots.txt` 允许抓取并声明 `Sitemap: https://jichangxhz.xyz/sitemap.xml`。

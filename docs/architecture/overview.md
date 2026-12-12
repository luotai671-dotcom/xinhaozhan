# 机场信号站第一阶段架构说明

## 技术栈

- **框架**: Astro (`output: 'static'`)
- **语言**: TypeScript (strict)
- **样式**: Tailwind CSS v4 + 原创响应式样式 (`src/styles/responsive.css`)
- **内容**: MDX (`src/content/{articles,reviews,tutorials,knowledge}/`)
- **检索**: Pagefind 静态全文索引 + 开发环境本地降级检索

## 目录职责

- `src/data/`: 站点全局配置、8 大频道分类、首页 20 个板块与关键词规则
- `src/layouts/`: `BaseLayout`、`CategoryLayout`、`ArticleLayout`
- `src/components/`: 按 `layout`、`navigation`、`homepage`、`content`、`category`、`search`、`seo` 模块化组织
- `scripts/`: 构建期 Sitemap 生成与内容/关键词/Sitemap 校验脚本

# Google Search Console、Bing Webmaster Tools 与 IndexNow 接入准备

> 本文档记录「机场信号站」（`https://jichangxhz.xyz`）上线后的搜索引擎提交规范与核验项，不包含任何虚构的收录数字。

## 一、全站已就绪的技术基础

- **正式域名**：`https://jichangxhz.xyz`
- **唯一 Sitemap**：`https://jichangxhz.xyz/sitemap.xml`（仅此一个，无子地图或 Sitemap Index）
- **Robots 声明**：`https://jichangxhz.xyz/robots.txt`
  ```txt
  User-agent: *
  Allow: /

  Sitemap: https://jichangxhz.xyz/sitemap.xml
  ```
- **结构化数据**：`Organization`、`WebSite`、`BreadcrumbList`、`Article`、`FAQPage`
- **页面元数据**：独立 Title、Meta Description、Canonical、Open Graph、移动端 Viewport

## 二、Google Search Console（GSC）提交流程

1. 在 GSC 添加资源（推荐使用「网域」或 `https://jichangxhz.xyz/` 网址前缀）。
2. 完成 DNS TXT 记录或静态验证文件校验后，进入「站点地图（Sitemaps）」。
3. 提交唯一 Sitemap 路径：`sitemap.xml`（完整 URL：`https://jichangxhz.xyz/sitemap.xml`）。
4. 使用「网址检查」抽检首页、频道页与代表性文章页的实时渲染与 Canonical 识别情况。

## 三、Bing Webmaster Tools 与 IndexNow 准备

1. 在 Bing Webmaster Tools 导入或验证 `https://jichangxhz.xyz`。
2. 在站点地图中提交 `https://jichangxhz.xyz/sitemap.xml`。
3. **IndexNow 快速通知准备**：
   - 站点上线部署后，可在 `public/` 目录放置以 IndexNow API Key 命名的纯文本校验文件（`/<key>.txt`，内容为该 Key 字符串）。
   - 后续每当新增或更新静态文章时，可通过 HTTP POST 向 `https://api.indexnow.org/indexnow` 推送更新后的文章 URL 列表。
   - **安全注意**：API Key 仅在需要主动推送时生成并配置，不得将任何私钥或 `.env` 凭证提交至公开代码仓库。

import fs from 'node:fs';
import path from 'node:path';

interface BrandEntry {
  slug: string;
  name: string;
  affiliateUrl: string;
}

const ROOT = process.cwd();
const SERVICES_PATH = path.join(ROOT, 'src', 'data', 'services.json');
const PUBLIC_DIR = path.join(ROOT, 'public');

export function generateRedirects(): void {
  const services: BrandEntry[] = JSON.parse(fs.readFileSync(SERVICES_PATH, 'utf-8'));

  // Validate no redirect loops (target must be https:// and not point to jichangxhz.xyz/go)
  const slugSet = new Set<string>();
  for (const s of services) {
    if (!s.slug || slugSet.has(s.slug)) {
      throw new Error(`Invalid or duplicate brand slug: ${s.slug}`);
    }
    slugSet.add(s.slug);
    if (!s.affiliateUrl.startsWith('https://')) {
      throw new Error(`Affiliate URL for ${s.slug} must use https://`);
    }
    if (/jichangxhz\.xyz|\/go(\/|\.html|$)/i.test(s.affiliateUrl)) {
      throw new Error(`Potential redirect loop detected for ${s.slug}: ${s.affiliateUrl}`);
    }
  }

  // 1. Generate public/_redirects (Cloudflare Pages / Netlify 302 rules)
  const cfLines = [
    '# 机场信号站 · AFF 推广链接 302 隔离规则 (Cloudflare Pages / Netlify)',
    '# 自动生成自 src/data/services.json，请勿手动修改',
    '',
    ...services.map((s) => `/go/${s.slug} ${s.affiliateUrl} 302`),
    '/go/* /go.html?id=:splat 302',
    '',
  ];
  fs.writeFileSync(path.join(PUBLIC_DIR, '_redirects'), cfLines.join('\n'), 'utf-8');

  // 2. Generate nginx-redirects.conf (VPS / 宝塔面板 Nginx 302 规则)
  const nginxLines = [
    '# 机场信号站 · AFF 推广链接 302 隔离规则 (VPS / 宝塔 Nginx)',
    '# 请在站点 server {} 块中通过 include 引用本文件',
    '',
    'location = /go.html {',
    '    add_header X-Robots-Tag "noindex, nofollow, noarchive, nosnippet" always;',
    '}',
    '',
    ...services.map(
      (s) => `location = /go/${s.slug} { return 302 ${s.affiliateUrl}; } # ${s.name}`
    ),
    '',
  ];
  fs.writeFileSync(path.join(ROOT, 'nginx-redirects.conf'), nginxLines.join('\n'), 'utf-8');

  // 3. Generate public/go.html (静态兜底 302 跳转承接页)
  const redirectMap = Object.fromEntries(
    services.map((s) => [s.slug, { name: s.name, url: s.affiliateUrl }])
  );

  const goHtml = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow, noarchive, nosnippet" />
  <title>正在前往合作服务商 | 机场信号站</title>
  <style>
    :root { color-scheme: light; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      background: #ecf2f8;
      color: #0f1e36;
    }
    .card {
      max-width: 480px;
      width: 100%;
      background: #ffffff;
      border: 1px solid #d5e1ee;
      border-radius: 16px;
      padding: 28px;
      box-shadow: 0 8px 24px rgba(15, 30, 54, 0.08);
      text-align: center;
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      background: #dff0fc;
      color: #0b4f8a;
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 14px;
    }
    h1 { font-size: 20px; margin: 0 0 10px; }
    p { font-size: 14px; color: #3b506b; line-height: 1.6; margin: 0 0 18px; }
    .btn {
      display: inline-block;
      padding: 10px 22px;
      border-radius: 10px;
      background: #0b4f8a;
      color: #ffffff;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
    }
    .btn:hover { background: #083d6b; }
    .sub { font-size: 12px; color: #647892; margin-top: 16px; }
  </style>
</head>
<body>
  <main class="card">
    <div class="badge">机场信号站 · 安全跳转中</div>
    <h1 id="go-title">正在为您跳转至目标站点…</h1>
    <p id="go-desc">本站部分链接含商业推广，通过链接注册可能为本站带来佣金。若浏览器未自动跳转，请点击下方按钮继续。</p>
    <a id="go-btn" href="/" rel="nofollow sponsored noopener noreferrer" class="btn">立即前往</a>
    <p class="sub"><a href="/" style="color:#0b4f8a;text-decoration:none;">返回机场信号站首页</a></p>
  </main>
  <script>
    (function () {
      var REDIRECT_MAP = ${JSON.stringify(redirectMap)};
      var params = new URLSearchParams(window.location.search);
      var id = (params.get('id') || '').trim().toLowerCase();
      if (!id && window.location.pathname.indexOf('/go/') === 0) {
        id = window.location.pathname.replace(/^\\/go\\//, '').replace(/\\/+$/, '').toLowerCase();
      }
      var entry = REDIRECT_MAP[id];
      var titleEl = document.getElementById('go-title');
      var descEl = document.getElementById('go-desc');
      var btnEl = document.getElementById('go-btn');

      if (entry && entry.url) {
        titleEl.textContent = '正在前往：' + entry.name;
        btnEl.setAttribute('href', entry.url);
        btnEl.setAttribute('rel', 'nofollow sponsored noopener noreferrer');
        btnEl.textContent = '前往 ' + entry.name + ' 官网 →';
        setTimeout(function () {
          window.location.replace(entry.url);
        }, 120);
      } else {
        titleEl.textContent = '未找到对应的跳转目标';
        descEl.textContent = '请求的服务标识无效或已下线，请返回机场信号站首页浏览最新信息。';
        btnEl.setAttribute('href', '/');
        btnEl.removeAttribute('rel');
        btnEl.textContent = '返回首页';
      }
    })();
  </script>
</body>
</html>
`;

  fs.writeFileSync(path.join(PUBLIC_DIR, 'go.html'), goHtml, 'utf-8');

  // 4. Generate public/go/<slug>/index.html (静态目录兜底跳转页，兼容 file:// 与无 _redirects 静态预览)
  for (const s of services) {
    const slugDir = path.join(PUBLIC_DIR, 'go', s.slug);
    fs.mkdirSync(slugDir, { recursive: true });
    const perBrandHtml = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow, noarchive, nosnippet" />
  <meta http-equiv="refresh" content="0;url=${s.affiliateUrl}" />
  <title>正在前往 ${s.name} | 机场信号站</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      background: #ecf2f8;
      color: #0f1e36;
    }
    .card {
      max-width: 480px;
      width: 100%;
      background: #ffffff;
      border: 1px solid #d5e1ee;
      border-radius: 16px;
      padding: 28px;
      box-shadow: 0 8px 24px rgba(15, 30, 54, 0.08);
      text-align: center;
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      background: #dff0fc;
      color: #0b4f8a;
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 14px;
    }
    h1 { font-size: 20px; margin: 0 0 10px; }
    p { font-size: 14px; color: #3b506b; line-height: 1.6; margin: 0 0 18px; }
    .btn {
      display: inline-block;
      padding: 10px 22px;
      border-radius: 10px;
      background: #0b4f8a;
      color: #ffffff;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
    }
    .btn:hover { background: #083d6b; }
  </style>
</head>
<body>
  <main class="card">
    <div class="badge">机场信号站 · 安全跳转中</div>
    <h1>正在前往：${s.name}</h1>
    <p>本站部分链接含商业推广，通过链接注册可能为本站带来佣金。若浏览器未自动跳转，请点击下方按钮继续。</p>
    <a href="${s.affiliateUrl}" rel="nofollow sponsored noopener noreferrer" class="btn">前往 ${s.name} 官网 →</a>
  </main>
  <script>
    window.location.replace(${JSON.stringify(s.affiliateUrl)});
  </script>
</body>
</html>
`;
    fs.writeFileSync(path.join(slugDir, 'index.html'), perBrandHtml, 'utf-8');
  }

  console.log(`[generate-redirects] Generated public/go.html, 23 public/go/<slug>/index.html files, public/_redirects, and nginx-redirects.conf.`);
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('generate-redirects.ts')
) {
  generateRedirects();
}

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const REDIRECTS_FILE = path.join(ROOT_DIR, 'redirects.json');
const SITE_ORIGIN = 'https://hiakai.tw';

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9_-]{0,62}[a-z0-9])?$/;

const EXCLUDED_FROM_PUBLISH = new Set([
  '.git',
  '.github',
  '.agents',
  '.agent',
  '.gitignore',
  '.gitattributes',
  '.ds_store',
  'thumbs.db',
  'readme.md',
  'agents.md',
  'gemini.md',
  'claude.md',
  'redirects.json',
  'scripts',
  'dist',
  'node_modules',
]);

const RESERVED_SLUGS = new Set([
  'index',
  '404',
  'cname',
  'favicon',
  'robots',
  'sitemap',
  'scripts',
  'dist',
  'redirects',
]);

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsString(value) {
  return JSON.stringify(String(value))
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeJsonForScript(data) {
  return JSON.stringify(data, null, 2)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function decodeHtmlEntities(value) {
  return String(value || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

function cleanText(raw) {
  return decodeHtmlEntities(String(raw || '').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractPageMeta(htmlPath, fallbackName) {
  const html = fs.readFileSync(htmlPath, 'utf8');

  const h1Match = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const h1Text = h1Match ? cleanText(h1Match[1]) : '';
  const titleText = titleMatch ? cleanText(titleMatch[1]) : '';

  const title = (h1Text.length >= 2 && h1Text.length <= 80)
    ? h1Text
    : (titleText || fallbackName);

  let description = '';
  const metaTags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of metaTags) {
    if (!/\bname\s*=\s*(?:"description"|'description')/i.test(tag)) continue;
    const contentMatch = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (contentMatch) {
      description = cleanText(contentMatch[1] ?? contentMatch[2] ?? '');
      break;
    }
  }

  return { title, description };
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function renderRedirectHtml({ slug, url, title, description }) {
  const safeTitle = (title || '').trim() || `正在前往…｜hiakai.tw`;
  const safeDescription = (description || '').trim() || `將自動前往 ${url}`;
  const canonicalUrl = `${SITE_ORIGIN}/${slug}/`;

  const escapedTitle = escapeHtml(safeTitle);
  const escapedDescription = escapeHtml(safeDescription);
  const escapedUrl = escapeHtml(url);
  const escapedCanonical = escapeHtml(canonicalUrl);
  const jsUrl = escapeJsString(url);

  return `<!doctype html>
<html lang="zh-Hant-TW">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="robots" content="noindex, nofollow">
  <title>${escapedTitle}</title>
  <meta name="description" content="${escapedDescription}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapedTitle}">
  <meta property="og:description" content="${escapedDescription}">
  <meta property="og:url" content="${escapedCanonical}">
  <meta http-equiv="refresh" content="0; url=${escapedUrl}">
  <link rel="canonical" href="${escapedCanonical}">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%230f766e'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' font-family='system-ui,sans-serif' font-size='34' font-weight='700' fill='%23ffffff'%3Eh%3C/text%3E%3C/svg%3E">
  <script>window.location.replace(${jsUrl});</script>
  <style>
    :root {
      color-scheme: light dark;
      --bg-light: #f6f7f6;
      --surface-light: #ffffff;
      --border-light: #d7e0df;
      --text-light: #172026;
      --muted-light: #4b5d66;
      --accent-light: #0f766e;
      --accent-text-light: #ffffff;

      --bg-dark: #0e1416;
      --surface-dark: #151f23;
      --border-dark: #25363c;
      --text-dark: #e8eff0;
      --muted-dark: #9eb0b7;
      --accent-dark: #2dd4bf;
      --accent-text-dark: #062825;

      --bg: var(--bg-light);
      --surface: var(--surface-light);
      --border: var(--border-light);
      --text: var(--text-light);
      --muted: var(--muted-light);
      --accent: var(--accent-light);
      --accent-text: var(--accent-text-light);
    }

    @media (prefers-color-scheme: dark) {
      :root {
        --bg: var(--bg-dark);
        --surface: var(--surface-dark);
        --border: var(--border-dark);
        --text: var(--text-dark);
        --muted: var(--muted-dark);
        --accent: var(--accent-dark);
        --accent-text: var(--accent-text-dark);
      }
    }

    @supports (color: light-dark(white, black)) {
      :root {
        --bg: light-dark(var(--bg-light), var(--bg-dark));
        --surface: light-dark(var(--surface-light), var(--surface-dark));
        --border: light-dark(var(--border-light), var(--border-dark));
        --text: light-dark(var(--text-light), var(--text-dark));
        --muted: light-dark(var(--muted-light), var(--muted-dark));
        --accent: light-dark(var(--accent-light), var(--accent-dark));
        --accent-text: light-dark(var(--accent-text-light), var(--accent-text-dark));
      }
    }

    *, *::before, *::after { box-sizing: border-box; }

    body {
      margin: 0;
      min-block-size: 100dvh;
      display: grid;
      place-items: center;
      padding: 1.5rem;
      background-color: var(--bg);
      color: var(--text);
      font-family: system-ui, -apple-system, "Segoe UI", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif;
      line-height: 1.6;
    }

    .card {
      inline-size: min(100%, 30rem);
      padding: 1.75rem;
      border-radius: 1rem;
      background-color: var(--surface);
      border: 1px solid var(--border);
      text-align: center;
    }

    h1 {
      margin: 0 0 0.5rem;
      font-size: 1.25rem;
      line-height: 1.35;
      text-wrap: balance;
    }

    .target {
      margin: 0 0 1.25rem;
      font-size: 0.9rem;
      color: var(--muted);
      overflow-wrap: anywhere;
    }

    .action {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-block-size: 48px;
      padding: 0.65rem 1.25rem;
      border-radius: 0.75rem;
      background-color: var(--accent);
      color: var(--accent-text);
      font-weight: 600;
      text-decoration: none;
    }

    .action:focus-visible {
      outline: 3px solid var(--accent);
      outline-offset: 3px;
    }
  </style>
</head>
<body>
  <main class="card">
    <h1>${escapedTitle}</h1>
    <p class="target">${escapedUrl}</p>
    <a class="action" href="${escapedUrl}" rel="noopener noreferrer">若未自動跳轉，請點此連結</a>
  </main>
</body>
</html>
`;
}

function build() {
  const rootEntries = fs.readdirSync(ROOT_DIR, { withFileTypes: true });
  const occupiedNames = new Map();

  for (const entry of rootEntries) {
    const lower = entry.name.toLowerCase();
    if (lower === 'dist' || lower === '.git' || lower === '.ds_store' || lower === 'thumbs.db') {
      continue;
    }
    occupiedNames.set(lower, entry.name);
    if (entry.isFile() && lower.endsWith('.html')) {
      const stem = lower.slice(0, -'.html'.length);
      if (stem && !occupiedNames.has(stem)) {
        occupiedNames.set(stem, entry.name);
      }
    }
  }

  let redirectsData = { version: 1, redirects: [] };
  if (fs.existsSync(REDIRECTS_FILE)) {
    const raw = fs.readFileSync(REDIRECTS_FILE, 'utf8').replace(/^\uFEFF/, '');
    redirectsData = JSON.parse(raw);
  }

  if (!redirectsData || !Array.isArray(redirectsData.redirects)) {
    throw new Error('redirects.json 格式錯誤：缺少 redirects 陣列。');
  }

  const seenSlugs = new Set();
  const validatedRedirects = [];
  const errors = [];

  for (let i = 0; i < redirectsData.redirects.length; i += 1) {
    const item = redirectsData.redirects[i];
    const rawSlug = typeof item?.slug === 'string' ? item.slug.trim() : '';
    const slug = rawSlug.toLowerCase();
    const url = typeof item?.url === 'string' ? item.url.trim() : '';
    const title = typeof item?.title === 'string' ? item.title.trim() : '';
    const description = typeof item?.description === 'string' ? item.description.trim() : '';

    if (!slug || !SLUG_PATTERN.test(slug)) {
      errors.push(`第 ${i + 1} 筆短名「${rawSlug}」格式不合法（僅限小寫英數字、-、_，且不可由符號開頭或結尾）。`);
      continue;
    }

    if (RESERVED_SLUGS.has(slug)) {
      errors.push(`短名「${slug}」為系統保留名稱，不可使用。`);
      continue;
    }

    if (occupiedNames.has(slug)) {
      errors.push(`短名「${slug}」與根目錄既有子目錄或檔案「${occupiedNames.get(slug)}」衝突，為避免覆蓋已中止部署。`);
      continue;
    }

    if (seenSlugs.has(slug)) {
      errors.push(`短名「${slug}」在 redirects.json 中重複出現。`);
      continue;
    }

    if (!isValidHttpUrl(url)) {
      errors.push(`短名「${slug}」的目標網址「${url}」不是合法的 http:// 或 https:// 網址。`);
      continue;
    }

    seenSlugs.add(slug);
    validatedRedirects.push({
      slug,
      url,
      title,
      description,
      updatedAt: typeof item?.updatedAt === 'string' ? item.updatedAt : '',
    });
  }

  if (errors.length > 0) {
    console.error('❌ 轉址設定檢查失敗：\n' + errors.map((e) => `  - ${e}`).join('\n'));
    process.exit(1);
  }

  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });

  const copiedEntries = [];
  for (const entry of rootEntries) {
    const lower = entry.name.toLowerCase();
    if (EXCLUDED_FROM_PUBLISH.has(lower)) {
      continue;
    }
    const src = path.join(ROOT_DIR, entry.name);
    const dest = path.join(DIST_DIR, entry.name);
    fs.cpSync(src, dest, { recursive: true });
    copiedEntries.push(entry.name);
  }

  // Ensure GitHub Pages serves static files directly without Jekyll processing.
  fs.writeFileSync(path.join(DIST_DIR, '.nojekyll'), '', 'utf8');

  for (const redirect of validatedRedirects) {
    const slugDir = path.join(DIST_DIR, redirect.slug);
    fs.mkdirSync(slugDir, { recursive: true });
    fs.writeFileSync(path.join(slugDir, 'index.html'), renderRedirectHtml(redirect), 'utf8');
  }

  // Auto-scan root subdirectories containing index.html and inject live catalog into dist/link.html
  const subpages = [];
  for (const entry of rootEntries) {
    if (!entry.isDirectory()) continue;
    const lower = entry.name.toLowerCase();
    if (EXCLUDED_FROM_PUBLISH.has(lower)) continue;
    const indexHtmlPath = path.join(ROOT_DIR, entry.name, 'index.html');
    if (!fs.existsSync(indexHtmlPath)) continue;

    const meta = extractPageMeta(indexHtmlPath, entry.name);
    subpages.push({
      slug: entry.name,
      href: `./${entry.name}/`,
      url: `${SITE_ORIGIN}/${entry.name}/`,
      title: meta.title,
      description: meta.description,
    });
  }
  subpages.sort((a, b) => a.slug.localeCompare(b.slug));

  const distLinkHtmlPath = path.join(DIST_DIR, 'link.html');
  if (fs.existsSync(distLinkHtmlPath)) {
    const directoryPayload = {
      generatedAt: new Date().toISOString(),
      siteOrigin: SITE_ORIGIN,
      subpages,
      redirects: validatedRedirects
        .map((r) => ({
          slug: r.slug,
          href: `./${r.slug}/`,
          shortUrl: `${SITE_ORIGIN}/${r.slug}`,
          url: r.url,
          title: r.title,
          description: r.description,
          updatedAt: r.updatedAt,
        }))
        .sort((a, b) => a.slug.localeCompare(b.slug)),
    };

    const rawLinkHtml = fs.readFileSync(distLinkHtmlPath, 'utf8');
    const dataScriptPattern = /(<script\b[^>]*\bid=["']site-directory-data["'][^>]*>)[\s\S]*?(<\/script>)/i;
    if (!dataScriptPattern.test(rawLinkHtml)) {
      throw new Error('link.html 缺少 <script id="site-directory-data" type="application/json"> 注入區塊。');
    }
    const updatedLinkHtml = rawLinkHtml.replace(
      dataScriptPattern,
      (_, openTag, closeTag) => `${openTag}\n${escapeJsonForScript(directoryPayload)}\n${closeTag}`,
    );
    fs.writeFileSync(distLinkHtmlPath, updatedLinkHtml, 'utf8');
  }

  console.log(`✅ 建置完成：`);
  console.log(`   - 已複製網站項目 (${copiedEntries.length})：${copiedEntries.join(', ')}`);
  console.log(`   - 已掃描子目錄網站 (${subpages.length})：${subpages.map((p) => p.slug).join(', ') || '（無）'}`);
  console.log(`   - 已產生轉址頁 (${validatedRedirects.length})：${validatedRedirects.map((r) => r.slug).join(', ') || '（尚無轉址）'}`);
}

build();

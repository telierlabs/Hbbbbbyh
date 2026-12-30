import type { VercelRequest, VercelResponse } from '@vercel/node';
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import { readFileSync } from 'fs';
import { join } from 'path';

const firebaseConfig = {
  apiKey: process.env.FB_API,
  authDomain: process.env.FB_AUTH,
  projectId: process.env.FB_PID,
  storageBucket: process.env.FB_STOR,
  messagingSenderId: process.env.FB_SID,
  appId: process.env.FB_AID,
};

if (!getApps().length) {
  initializeApp(firebaseConfig);
}

const db = getFirestore();

const SITE_URL = 'https://www.teliernews.com';
// Logo penerbit untuk Google News: harus gambar sungguhan (bukan favicon.ico). File ada di /public.
const SITE_LOGO = `${SITE_URL}/icon-512%20(1).png`;
const DEFAULT_IMAGE = SITE_LOGO; // dulu og-default.jpg, file itu tidak ada di /public

const BOT_KEYWORDS = [
  'google', 'bingbot', 'slurp', 'duckduckbot', 'baiduspider',
  'yandexbot', 'facebot', 'facebookexternalhit', 'twitterbot',
  'linkedinbot', 'whatsapp', 'telegrambot', 'applebot',
];

const isBot = (ua: string = ''): boolean => {
  const lower = ua.toLowerCase();
  return BOT_KEYWORDS.some(k => lower.includes(k));
};

const esc = (s: unknown): string =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const readIndex = (): string | null => {
  try {
    return readFileSync(join(process.cwd(), 'dist', 'index.html'), 'utf-8');
  } catch {
    return null;
  }
};

// index.html hasil build berisi daftar berita beranda di dalam #root.
// Di halaman artikel, bagian itu harus dibuang.
const ROOT_PRERENDERED =
  /<div id="root">\s*<div data-prerendered="home"[\s\S]*?<\/footer>\s*<\/div>\s*<\/div>/i;
const ROOT_EMPTY = /<div id="root">\s*<\/div>/i;
const CANONICAL_TAG = /<link\s+rel="canonical"[^>]*>\s*/gi;

const ADSENSE_TAG =
  '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5401422175634449" crossorigin="anonymous"></script>';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const rawId = req.query.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const userAgent = req.headers['user-agent'] || '';

  res.setHeader('Vary', 'User-Agent');

  // Pengunjung biasa: kirim SPA (tanpa daftar beranda dan tanpa canonical beranda)
  if (!isBot(userAgent)) {
    const index = readIndex();
    if (index) {
      const clean = index
        .replace(ROOT_PRERENDERED, () => '<div id="root"></div>')
        .replace(CANONICAL_TAG, '');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(200).send(clean);
    }
    res.setHeader('Location', '/');
    return res.status(302).end();
  }

  if (!id || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
    return res.status(404).send('<html><body>Article not found</body></html>');
  }

  try {
    const snap = await getDoc(doc(db, 'articles', id));

    if (!snap.exists()) {
      return res.status(404).send('<html><body>Article not found</body></html>');
    }

    const article = snap.data()!;
    const title = article.title || 'TelierNews';
    const image = article.imageUrl || DEFAULT_IMAGE;
    const author = article.author || 'TelierNews';
    const publishedAt = article.publishedAt || new Date().toISOString();
    const modifiedAt = article.updatedAt || publishedAt;
    const category = article.category || 'News';
    const url = `${SITE_URL}/news/${id}`;

    // Hanya foto utama yang dikirim ke Google & medsos, dipotong 16:9 (maks 1600x900) lewat Cloudinary.
    // Tampilan di web tidak berubah. Disamakan dengan pages/NewsDetail.tsx
    const googleImage = /res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(image)
      ? image.replace('/image/upload/', '/image/upload/c_lfill,g_auto,w_1600,h_900,f_jpg,q_auto/')
      : image;

    // Teks penuh untuk bot: ambil yang TERPANJANG dari content, semua halaman (pages), dan contentBlocks,
    // supaya artikel yang dipecah per halaman tetap terbaca utuh oleh Googlebot.
    const blocksText = (blocks: any): string =>
      Array.isArray(blocks)
        ? blocks.filter((b: any) => b && b.type === 'text' && b.content).map((b: any) => String(b.content)).join('\n\n')
        : '';
    const fromPages = Array.isArray(article.pages)
      ? article.pages.map((p: any) => blocksText(p && p.blocks)).filter(Boolean).join('\n\n')
      : '';
    const candidates = [article.content, fromPages, blocksText(article.contentBlocks), article.body, article.text, article.isi]
      .map((v: any) => String(v ?? ''))
      .sort((a: string, b: string) => b.length - a.length);
    const raw = candidates[0] || '';

    // Tanggal + jam yang terlihat, selalu WIB supaya sama dengan yang dilihat pembaca
    const whenWIB = (iso: string): string => {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      return d.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' WIB';
    };
    const looksHtml = /<\/?[a-z][\s\S]*?>/i.test(raw);
    const bodyHtml = looksHtml
      ? raw
      : raw
          .split(/\n+/)
          .filter(Boolean)
          .map(p => `<p>${esc(p)}</p>`)
          .join('');

    const plain = raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const rawSummary = String(article.summary || '').trim();
    const hasGoodSummary = rawSummary.length >= 40;
    const description = hasGoodSummary
      ? rawSummary
      : plain.slice(0, 160) || rawSummary || 'Portal berita terpercaya, aktual, dan mendalam.';

    const wordCount = plain ? plain.split(/\s+/).length : 0;

    // Disamakan dengan JSON-LD di pages/NewsDetail.tsx
    const schema = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: String(title).slice(0, 110),
      description,
      image: [googleImage],
      datePublished: publishedAt,
      dateModified: modifiedAt,
      author: { '@type': 'Person', name: author, url: `${SITE_URL}/team` },
      publisher: {
        '@type': 'Organization',
        name: 'TelierNews',
        url: SITE_URL,
        logo: { '@type': 'ImageObject', url: SITE_LOGO, width: 512, height: 512 },
      },
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      articleSection: category,
      inLanguage: 'id',
      isAccessibleForFree: true,
      ...(wordCount ? { wordCount } : {}),
      url,
    }).replace(/</g, '\\u003c');

    const headTags = `
  <title>${esc(title)} - TelierNews</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="${esc(author)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${url}" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:image" content="${esc(googleImage)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:site_name" content="TelierNews" />
  <meta property="article:published_time" content="${esc(publishedAt)}" />
  <meta property="article:modified_time" content="${esc(modifiedAt)}" />
  <meta property="article:author" content="${esc(author)}" />
  <meta property="article:section" content="${esc(category)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${esc(googleImage)}" />
  <script type="application/ld+json" id="tn-news-schema">${schema}</script>
`;

    const staticBody = `
<header><a href="/">TelierNews</a></header>
<article>
  <h1>${esc(title)}</h1>
  <p>${esc(author)} · ${esc(category)} · <time datetime="${esc(publishedAt)}">${esc(whenWIB(publishedAt))}</time></p>
  <img src="${esc(image)}" alt="${esc(title)}" />
  ${hasGoodSummary ? `<p><strong>${esc(rawSummary)}</strong></p>` : ''}
  ${bodyHtml}
</article>
<footer>
  <nav>
    <a href="/about">About</a>
    <a href="/editorial">Editorial</a>
    <a href="/team">Editorial Team</a>
    <a href="/contact">Contact</a>
    <a href="/privacy">Privacy Policy</a>
    <a href="/terms">Terms of Service</a>
    <a href="/cookies">Cookie Policy</a>
  </nav>
  <p>© 2026 TelierNews</p>
</footer>`;

    const index = readIndex();
    let html: string;

    if (index) {
      html = index
        .replace(/<title>[\s\S]*?<\/title>/i, '')
        .replace(CANONICAL_TAG, '')
        .replace(/<meta\s+(?:property="og:|name="twitter:|name="description")[^>]*>/gi, '')
        .replace('</head>', () => `${headTags}</head>`);

      if (ROOT_PRERENDERED.test(html)) {
        html = html.replace(ROOT_PRERENDERED, () => `<div id="root">${staticBody}</div>`);
      } else if (ROOT_EMPTY.test(html)) {
        html = html.replace(ROOT_EMPTY, () => `<div id="root">${staticBody}</div>`);
      } else {
        html = html.replace('</body>', () => `<div>${staticBody}</div></body>`);
      }
    } else {
      html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${headTags}
  ${ADSENSE_TAG}
</head>
<body>${staticBody}</body>
</html>`;
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
    return res.status(200).send(html);
  } catch (err) {
    console.error('Prerender error:', err);
    return res.status(500).send('<html><body>Server error</body></html>');
  }
}

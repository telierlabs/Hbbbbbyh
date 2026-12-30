import type { VercelRequest, VercelResponse } from '@vercel/node';
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, collection, getDocs, query, orderBy } from 'firebase/firestore';
import { readFileSync } from 'fs';
import { join } from 'path';

// Halaman kategori untuk Google & medsos: judul dan daftar berita sudah jadi dari server,
// jadi tidak lagi terbaca "Belum ada berita" kalau crawler gagal memuat data. Pengunjung biasa tetap dapat web seperti biasa.

const firebaseConfig = {
  apiKey: process.env.FB_API,
  authDomain: process.env.FB_AUTH,
  projectId: process.env.FB_PID,
  storageBucket: process.env.FB_STOR,
  messagingSenderId: process.env.FB_SID,
  appId: process.env.FB_AID,
};

if (!getApps().length) initializeApp(firebaseConfig);
const db = getFirestore();

const SITE_URL = 'https://www.teliernews.com';
const SITE_LOGO = `${SITE_URL}/icon-512%20(1).png`;
const BOT_KEYWORDS = [
  'google', 'bingbot', 'slurp', 'duckduckbot', 'baiduspider',
  'yandexbot', 'facebot', 'facebookexternalhit', 'twitterbot',
  'linkedinbot', 'whatsapp', 'telegrambot', 'applebot',
];

const esc = (s: unknown): string =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = (s: unknown) => String(s ?? '').toLowerCase().replace(/\s+/g, '');

const readIndex = (): string | null => {
  try { return readFileSync(join(process.cwd(), 'dist', 'index.html'), 'utf-8'); } catch { return null; }
};

const ROOT_PRERENDERED = /<div id="root">\s*<div data-prerendered="home"[\s\S]*?<\/footer>\s*<\/div>\s*<\/div>/i;
const ROOT_EMPTY = /<div id="root">\s*<\/div>/i;
const CANONICAL_TAG = /<link\s+rel="canonical"[^>]*>\s*/gi;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const raw = req.query.name;
  const name = String((Array.isArray(raw) ? raw[0] : raw) || '').slice(0, 60);
  const ua = String(req.headers['user-agent'] || '').toLowerCase();
  const index = readIndex();

  res.setHeader('Vary', 'User-Agent');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  const spa = () => {
    if (!index) { res.setHeader('Location', '/'); return res.status(302).end(); }
    return res.status(200).send(index.replace(ROOT_PRERENDERED, () => '<div id="root"></div>').replace(CANONICAL_TAG, ''));
  };
  if (!BOT_KEYWORDS.some(k => ua.includes(k)) || !index) return spa();

  try {
    const snap = await getDocs(query(collection(db, 'articles'), orderBy('publishedAt', 'desc')));
    // Kalau database tidak mengembalikan apa-apa, jangan simpulkan kategorinya kosong
    if (snap.empty) return spa();

    const items: { id: string; title: string; summary: string; category: string }[] = [];
    snap.forEach(d => {
      const a = d.data();
      if (slug(a.category) === slug(name) && a.title) {
        items.push({ id: d.id, title: String(a.title), summary: String(a.summary || ''), category: String(a.category) });
      }
    });

    const label = items[0]?.category || name.replace(/-/g, ' ');
    const title = `Berita ${label} - TelierNews`;
    const description = items.length
      ? `Berita ${label} terbaru di TelierNews: ${items.slice(0, 2).map(a => a.title).join(', ')}`.slice(0, 160)
      : `Berita ${label} di TelierNews.`;
    const url = `${SITE_URL}/category/${encodeURIComponent(name)}`;

    const headTags = `
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="${items.length ? 'index, follow, max-image-preview:large' : 'noindex, follow'}" />
  <link rel="canonical" href="${esc(url)}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:image" content="${SITE_LOGO}" />
  <meta property="og:url" content="${esc(url)}" />
`;
    const body = `
<header><a href="/">TelierNews</a></header>
<main>
  <h1>Berita ${esc(label)}</h1>
  ${items.slice(0, 30).map(a => `<article><h2><a href="/news/${a.id}">${esc(a.title)}</a></h2><p>${esc(a.summary)}</p></article>`).join('\n  ')}
</main>`;

    let html = index
      .replace(/<title>[\s\S]*?<\/title>/i, '')
      .replace(CANONICAL_TAG, '')
      .replace(/<meta\s+(?:property="og:|name="twitter:|name="description"|name="robots")[^>]*>/gi, '')
      .replace('</head>', () => `${headTags}</head>`);
    const root = () => `<div id="root">${body}</div>`;
    html = ROOT_PRERENDERED.test(html) ? html.replace(ROOT_PRERENDERED, root) : html.replace(ROOT_EMPTY, root);

    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
    return res.status(200).send(html);
  } catch (err) {
    console.error('Category prerender error:', err);
    return spa();
  }
}

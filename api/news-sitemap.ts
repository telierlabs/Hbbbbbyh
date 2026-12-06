import type { VercelRequest, VercelResponse } from '@vercel/node';
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, collection, getDocs, query, orderBy, limit } from 'firebase/firestore';

// Google News Sitemap yang dibuat SAAT DIMINTA (bukan saat build).
// Sebelumnya file ini dibuat sekali waktu `npm run build`, jadi berita yang terbit setelah
// deploy terakhir tidak masuk sitemap sampai deploy berikutnya. Google News butuh sitemap yang segar.
// Diakses lewat /news-sitemap.xml (lihat rewrite di vercel.json).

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
// Nama ini harus sama persis dengan nama penerbit di situs & schema (TelierNews)
const PUBLICATION_NAME = 'TelierNews';
const MAX_AGE_MS = 2 * 24 * 60 * 60 * 1000; // Google News hanya membaca artikel ≤ 2 hari
const MAX_URLS = 1000;

const xml = (t: unknown): string =>
  String(t ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  try {
    const snap = await getDocs(
      query(collection(db, 'articles'), orderBy('publishedAt', 'desc'), limit(200))
    );

    const cutoff = Date.now() - MAX_AGE_MS;
    const items: { id: string; title: string; publishedAt: string }[] = [];

    snap.forEach(d => {
      const data = d.data();
      const date = new Date(data.publishedAt);
      if (isNaN(date.getTime()) || date.getTime() < cutoff) return;
      const title = String(data.title || '').trim();
      if (!title) return;
      items.push({ id: d.id, title, publishedAt: date.toISOString() });
    });

    const body = items.slice(0, MAX_URLS).map(a => `  <url>
    <loc>${SITE_URL}/news/${xml(a.id)}</loc>
    <news:news>
      <news:publication>
        <news:name>${PUBLICATION_NAME}</news:name>
        <news:language>id</news:language>
      </news:publication>
      <news:publication_date>${a.publishedAt}</news:publication_date>
      <news:title>${xml(a.title)}</news:title>
    </news:news>
  </url>`).join('\n');

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${body}
</urlset>
`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).send(sitemap);
  } catch (err) {
    console.error('News sitemap error:', err);
    return res.status(500).send('News sitemap error');
  }
}

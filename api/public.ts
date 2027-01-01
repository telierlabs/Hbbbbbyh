import type { VercelRequest, VercelResponse } from '@vercel/node';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { createHash } from 'node:crypto';

// Satu-satunya pintu untuk statistik, jumlah dibaca, klik produk, langganan email, dan lamaran.
// Aturan Firestore menolak tulisan langsung dari browser, jadi angka tidak bisa diisi sembarangan.
if (!getApps().length) initializeApp({ credential: cert(JSON.parse(process.env.FCM_SA_KEY || '{}')) });
const db = getFirestore();
const inc = (n = 1) => FieldValue.increment(n);

const hash = (s: string) => createHash('sha256').update(s + (process.env.ADMIN_PIN || 'tn')).digest('hex').slice(0, 24);
const text = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u0008\u000B-\u001F]/g, '').trim().slice(0, max);
const id = (v: unknown) => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v) ? v : '');
const key = (s: string) => (s || 'lainnya').replace(/[.\/\[\]*`~#$]/g, '_').slice(0, 40) || 'lainnya';
const wib = () => new Date(Date.now() + 7 * 3600000).toISOString();

// Batas per alamat IP per hari (IP tidak disimpan, hanya sidik acaknya)
const allow = (kind: string, ip: string, max: number) => db.runTransaction(async t => {
  const ref = db.collection('ratelimit').doc(`${wib().slice(0, 10)}_${kind}_${hash(ip)}`);
  const n = (await t.get(ref)).data()?.n || 0;
  if (n >= max) return false;
  t.set(ref, { n: n + 1 });
  return true;
});

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|whatsapp\/|curl|wget|python|vercel-screenshot/i;
const device = (u: string) => /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(u) ? 'tablet' : /Mobi|iPhone|iPod|Android.*Mobile/i.test(u) ? 'mobile' : 'desktop';
const system = (u: string) => /Android/i.test(u) ? 'Android' : /iPhone|iPad|iPod/i.test(u) ? 'iOS' : /Windows/i.test(u) ? 'Windows' : /Mac OS X|Macintosh/i.test(u) ? 'macOS' : /Linux/i.test(u) ? 'Linux' : 'Lainnya';
const browser = (u: string) => /Instagram/i.test(u) ? 'Instagram (in-app)' : /FBAN|FBAV|FB_IAB/i.test(u) ? 'Facebook (in-app)' : /TikTok|musical_ly|Bytedance/i.test(u) ? 'TikTok (in-app)' : /Line\//i.test(u) ? 'LINE (in-app)' : /SamsungBrowser/i.test(u) ? 'Samsung Internet' : /EdgA?\/|Edg\//i.test(u) ? 'Edge' : /OPR\/|Opera/i.test(u) ? 'Opera' : /Firefox|FxiOS/i.test(u) ? 'Firefox' : /CriOS|Chrome\//i.test(u) ? 'Chrome' : /Safari\//i.test(u) ? 'Safari' : 'Lainnya';

const source = (referrer: string, own: string, utm: string) => {
  if (utm) return { ref: utm.toLowerCase(), refType: /ig|insta|fb|face|tiktok|tw|wa|tele|social/i.test(utm) ? 'sosial' : 'campaign' };
  let host = '';
  try { host = new URL(referrer).hostname.replace(/^(www|m)\./, ''); } catch { /* kosong */ }
  if (!host || host === own.replace(/^www\./, '')) return { ref: '', refType: 'langsung' };
  if (/(^|\.)(google|bing|duckduckgo|yahoo|yandex|baidu|ecosia|brave)\./.test(host + '.')) return { ref: host, refType: 'pencarian' };
  if (/(facebook|instagram|twitter|^x\.com|^t\.co|tiktok|youtube|youtu\.be|threads|linkedin|reddit|whatsapp|wa\.me|telegram|t\.me|line\.me|discord)/.test(host)) return { ref: host, refType: 'sosial' };
  return { ref: host, refType: 'situs lain' };
};

const kindOf = (path: string) => path === '/' ? 'beranda' : path.startsWith('/news/') ? 'artikel' : path.startsWith('/category/') ? 'kategori' : path.startsWith('/deep-dive') ? 'deep dive' : path.startsWith('/timeline') ? 'timeline' : path.startsWith('/world') ? 'world' : path.startsWith('/quiz') ? 'quiz' : path.startsWith('/shop') ? 'shop' : 'lainnya';

const who = async (req: VercelRequest) => {
  const token = String(req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return { uid: '', email: '' };
  try { const u = await getAuth().verifyIdToken(token); return { uid: u.uid, email: u.email || '' }; } catch { return { uid: '', email: '' }; }
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const ua = String(req.headers['user-agent'] || '');
  const host = String(req.headers.host || '');
  let origin = '';
  try { origin = new URL(String(req.headers.origin || '')).host; } catch { /* kosong */ }
  if (!origin || origin !== host) return res.status(403).json({ error: 'Ditolak' }); // hanya dari situs ini
  if (BOT.test(ua)) return res.status(204).end();

  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const b = (typeof req.body === 'object' && req.body) || {};
  const now = Date.now();
  const day = wib().slice(0, 10);

  try {
    if (b.type === 'visit') {
      const path = text(b.path, 160);
      if (!path.startsWith('/')) return res.status(400).end();
      if (!(await allow('visit', ip, 300))) return res.status(429).end();
      const vid = id(b.vid).slice(0, 20) || hash(ip + ua).slice(0, 14);
      const sid = id(b.sid).slice(0, 20) || vid;
      const ns = !!b.ns, nv = !!b.nv;
      const kind = kindOf(path);
      const aid = kind === 'artikel' ? id(path.split('/')[2]) : '';
      // judul dan kategori diambil dari database, bukan dari kiriman browser
      const art = aid ? (await db.collection('articles').doc(aid).get()).data() : undefined;
      const cat = art ? text(art.category, 40) : kind === 'kategori' ? text(decodeURIComponent(path.split('/')[2] || ''), 40) : '';
      const dev = device(ua), os = system(ua), br = browser(ua);
      const cc = text(req.headers['x-vercel-ip-country'], 4) || '??';
      const { ref, refType } = ns ? source(text(b.ref, 300), host, text(b.utm, 40)) : { ref: '', refType: 'internal' };
      const newToday = !!b.today;
      const { uid } = await who(req);
      const batch = db.batch();
      batch.set(db.collection('analytics_visits').doc(), { t: now, day, hour: Number(wib().slice(11, 13)), path, kind, aid: art ? aid : '', title: text(art?.title, 140), cat, ref, refType, dev, os, br, cc, tz: text(b.tz, 40), lang: text(b.lang, 12), scr: Math.min(10000, Math.max(0, Math.round(Number(b.scr) || 0))), vid, sid, nv, ns, ...(uid ? { uid } : {}) });
      const daily: Record<string, unknown> = {
        day, views: inc(), visitors: inc(newToday ? 1 : 0), sessions: inc(ns ? 1 : 0), newVisitors: inc(nv ? 1 : 0),
        byHour: { [String(Number(wib().slice(11, 13)))]: inc() },
        byDev: { [key(dev)]: inc() }, byBr: { [key(br)]: inc() }, byOs: { [key(os)]: inc() }, byCC: { [key(cc)]: inc() }, byKind: { [key(kind)]: inc() },
      };
      if (ns) { daily.byRefType = { [key(refType)]: inc() }; if (ref) daily.byRef = { [key(ref)]: inc() }; }
      if (art) daily.byArticle = { [key(aid)]: inc() };
      if (cat) daily.byCat = { [key(cat)]: inc() };
      batch.set(db.collection('analytics_daily').doc(day), daily, { merge: true });
      batch.set(db.collection('analytics_meta').doc('totals'), { views: inc(), sessions: inc(ns ? 1 : 0), visitorsEver: inc(nv ? 1 : 0) }, { merge: true });
      await batch.commit();
      return res.status(200).json({ ok: true });
    }

    if (b.type === 'view') {
      const aid = id(b.aid);
      if (!aid || !(await db.collection('articles').doc(aid).get()).exists) return res.status(400).end();
      // satu hitungan per perangkat per artikel per hari
      try { await db.collection('ratelimit').doc(`${day}_view_${hash(ip + ua + aid)}`).create({ n: 1 }); }
      catch { return res.status(200).json({ ok: true }); }
      if (await allow('views', ip, 300)) await db.collection('views').doc(aid).set({ count: inc(), days: { [day]: inc() } }, { merge: true });
      return res.status(200).json({ ok: true });
    }

    if (b.type === 'click') {
      const pid = id(b.pid);
      if (!pid || !(await allow('click', ip, 60))) return res.status(429).end();
      const product = (await db.collection('products').doc(pid).get()).data();
      if (!product) return res.status(400).end();
      const { uid, email } = await who(req);
      await db.collection('affiliate_clicks').add({ t: now, day, pid, name: text(product.name, 120), uid, email, vid: id(b.vid).slice(0, 20), from: text(b.from, 160) });
      return res.status(200).json({ ok: true });
    }

    if (b.type === 'subscribe') {
      const email = text(b.email, 150).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email tidak valid' });
      if (!(await allow('sub', ip, 5))) return res.status(429).json({ error: 'Terlalu sering' });
      await db.collection('subscribers').doc(hash(email)).set({ email, createdAt: new Date().toISOString() });
      return res.status(200).json({ ok: true });
    }

    if (b.type === 'apply') {
      const data = { name: text(b.name, 80), email: text(b.email, 150), phone: text(b.phone, 30), position: text(b.position, 80), about: text(b.about, 2500), portfolio: text(b.portfolio, 300), photo: typeof b.photo === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.photo) && b.photo.length < 200000 ? b.photo : '' };
      if (!data.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || !data.about) return res.status(400).json({ error: 'Nama, email, dan cerita wajib diisi' });
      if (data.portfolio && !/^https:\/\//i.test(data.portfolio)) return res.status(400).json({ error: 'Link portofolio harus diawali https://' });
      if (!(await allow('apply', ip, 3))) return res.status(429).json({ error: 'Terlalu banyak kiriman hari ini' });
      await db.collection('applications').add({ ...data, createdAt: new Date().toISOString() });
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'Jenis tidak dikenal' });
  } catch (err: any) {
    console.error('public api:', err?.message);
    return res.status(500).json({ error: 'Server bermasalah' });
  }
}

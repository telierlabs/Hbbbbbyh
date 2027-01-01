import type { VercelRequest, VercelResponse } from '@vercel/node';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { GoogleGenAI } from '@google/genai';
import { createHash } from 'node:crypto';

// Semua panggilan Gemini lewat sini. Kunci hanya ada di server (GEM_KEY, GEM_KEY2, GEM_KEY3, IMG_KEY).
if (!getApps().length) initializeApp({ credential: cert(JSON.parse(process.env.FCM_SA_KEY || '{}')) });
const db = getFirestore();

const text = (v: unknown, max: number) => String(v ?? '').slice(0, max);
const keys = () => [process.env.GEM_KEY, process.env.GEM_KEY2, process.env.GEM_KEY3].filter(Boolean) as string[];

const allow = (name: string, max: number) => db.runTransaction(async t => {
  const ref = db.collection('ratelimit').doc(`${new Date().toISOString().slice(0, 10)}_ai_${name}`);
  const n = (await t.get(ref)).data()?.n || 0;
  if (n >= max) return false;
  t.set(ref, { n: n + 1 });
  return true;
});

const isAdmin = async (req: VercelRequest) => {
  try {
    const u = await getAuth().verifyIdToken(String(req.headers.authorization || '').replace('Bearer ', ''));
    return !!u.email_verified && u.email?.toLowerCase() === (process.env.ADMIN_EMAIL || 'karmayuga33@gmail.com').toLowerCase();
  } catch { return false; }
};

const gemini = async (prompt: string, json = false) => {
  for (const apiKey of keys()) {
    try {
      const response: any = await new GoogleGenAI({ apiKey }).models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        ...(json ? { config: { temperature: 0.2, responseMimeType: 'application/json' } } : {}),
      });
      const out = (response.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('');
      if (out) return out as string;
    } catch (e: any) { console.warn('Gemini:', e?.message); }
  }
  throw new Error('AI sedang tidak tersedia');
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  let origin = '';
  try { origin = new URL(String(req.headers.origin || '')).host; } catch { /* kosong */ }
  if (!origin || origin !== req.headers.host) return res.status(403).json({ error: 'Ditolak' });
  const b = (typeof req.body === 'object' && req.body) || {};

  try {
    const admin = await isAdmin(req);
    if (b.task === 'ask' || b.task === 'insight') {
      // batas: 40 per IP per hari, 800 seluruh situs per hari
      const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0];
      const ipKey = createHash('sha256').update(ip + (process.env.ADMIN_PIN || 'tn')).digest('hex').slice(0, 24);
      if (!admin && (!(await allow(ipKey, 40)) || !(await allow('all', 800)))) return res.status(429).json({ error: 'Batas AI hari ini habis. Coba lagi besok.' });
      if (b.task === 'ask') {
        return res.status(200).json({ text: await gemini(`Kamu adalah Cylen AI, asisten berita TelierNews. Bantu pembaca memahami artikel dengan bahasa jelas. Hanya bahas artikel dan topiknya.

Judul artikel: "${text(b.title, 200)}"
Isi artikel: ${text(b.content, 2000)}
Pertanyaan pembaca: "${text(b.question, 500)}"

Jawab dalam Bahasa Indonesia yang lugas. Maksimal 3 paragraf.`) });
      }
      const raw = await gemini(`Berikan tepat 3 poin inti singkat dan tajam dari artikel berita ini dalam Bahasa Indonesia. Setiap poin maksimal 20 kata. Balas hanya dengan JSON array berisi string.
Judul: ${text(b.title, 200)}
Konten: ${text(b.content, 1500)}`, true);
      return res.status(200).json({ text: raw });
    }

    if (!admin) return res.status(401).json({ error: 'Khusus admin' });
    if (b.task === 'structure') return res.status(200).json({ text: await gemini(text(b.prompt, 40000), true) });
    if (b.task === 'image') {
      const apiKey = process.env.IMG_KEY || keys()[0];
      if (!apiKey) return res.status(500).json({ error: 'IMG_KEY belum diisi' });
      const response: any = await new GoogleGenAI({ apiKey }).models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ inlineData: { data: String(b.data || ''), mimeType: text(b.mime, 40) } }, { text: `Edit this news article image: ${text(b.prompt, 500)}. Return only the edited image.` }] },
      });
      const part = (response.candidates?.[0]?.content?.parts || []).find((p: any) => p.inlineData);
      return res.status(200).json({ image: part ? `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` : null });
    }
    return res.status(400).json({ error: 'Tugas tidak dikenal' });
  } catch (err: any) {
    console.error('ai api:', err?.message);
    return res.status(500).json({ error: 'AI sedang tidak tersedia' });
  }
}

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

// Pintu admin. Alamat halaman dan PIN hanya ada di Environment Variables Vercel
// (ADMIN_PATH, ADMIN_PIN, ADMIN_EMAIL), tidak ada di kode.
const app = getApps().find(a => a.name === 'verify') || initializeApp({ projectId: process.env.FB_PID }, 'verify');
const sha = (s: string) => createHash('sha256').update(s).digest();
const same = (a: string, b: string) => !!b && timingSafeEqual(sha(a), sha(b));

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { action, slug, pin, session } = req.body || {};
  const PATH = (process.env.ADMIN_PATH || '').replace(/^\/+|\/+$/g, '');
  const PIN = process.env.ADMIN_PIN || '';
  const EMAIL = (process.env.ADMIN_EMAIL || '').toLowerCase();

  if (action === 'gate') {
    if (!PATH || !PIN || !EMAIL) return res.status(200).json({ ok: false, setup: slug === 'admin' });
    return res.status(200).json({ ok: same(String(slug || ''), PATH) });
  }

  if (!EMAIL) return res.status(500).json({ error: 'ADMIN_EMAIL belum diisi di Vercel.' });

  let uid = '';
  try {
    const user = await getAuth(app).verifyIdToken(String(req.headers.authorization || '').replace('Bearer ', ''));
    if (user.email?.toLowerCase() !== EMAIL || !user.email_verified) return res.status(403).json({ error: 'Akun ini bukan akun admin.' });
    uid = user.uid;
  } catch { return res.status(401).json({ error: 'Login dulu.' }); }
  if (!PIN) return res.status(500).json({ error: 'ADMIN_PIN belum diisi di Vercel.' });

  const sign = (exp: number) => createHmac('sha256', PIN).update(`${uid}.${exp}`).digest('hex');
  if (action === 'login') {
    if (!same(String(pin || ''), PIN)) { await new Promise(r => setTimeout(r, 1500)); return res.status(403).json({ error: 'PIN salah.' }); }
    const exp = Date.now() + 30 * 86400000;
    return res.status(200).json({ session: `${exp}.${sign(exp)}` });
  }
  if (action === 'check') {
    const [exp, mac] = String(session || '').split('.');
    return res.status(200).json({ ok: Number(exp) > Date.now() && same(mac || '', sign(Number(exp))) });
  }
  if (action === 'users') {
    // daftar semua akun dari Firebase Authentication, hanya dengan sesi admin yang sah
    const [exp, mac] = String(session || '').split('.');
    if (!(Number(exp) > Date.now() && same(mac || '', sign(Number(exp))))) return res.status(403).json({ error: 'Sesi admin habis. Masuk lagi.' });
    try {
      const full = getApps().find(a => a.name === 'users') || initializeApp({ credential: cert(JSON.parse(process.env.FCM_SA_KEY || '{}')) }, 'users');
      const iso = (s?: string | null) => (s ? new Date(s).toISOString() : '');
      const users: object[] = [];
      let page: string | undefined;
      do {
        const list = await getAuth(full).listUsers(1000, page);
        for (const u of list.users) users.push({ uid: u.uid, email: u.email || '', name: u.displayName || '', photo: u.photoURL || '', createdAt: iso(u.metadata.creationTime), lastSeen: iso(u.metadata.lastRefreshTime || u.metadata.lastSignInTime) });
        page = list.pageToken;
      } while (page && users.length < 5000);
      return res.status(200).json({ users });
    } catch (err: any) {
      console.error('admin users:', err?.message);
      return res.status(500).json({ error: 'Daftar akun tidak bisa dibaca. Cek FCM_SA_KEY.' });
    }
  }
  return res.status(400).json({ error: 'Aksi tidak dikenal' });
}

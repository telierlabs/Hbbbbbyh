import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleAuth } from 'google-auth-library';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// Hanya akun admin yang boleh memanggil
const verifyApp = getApps().find(a => a.name === 'verify') || initializeApp({ projectId: process.env.FB_PID }, 'verify');
const isAdmin = async (req: VercelRequest) => {
  try {
    const user = await getAuth(verifyApp).verifyIdToken(String(req.headers.authorization || '').replace('Bearer ', ''));
    return !!user.email_verified && user.email?.toLowerCase() === (process.env.ADMIN_EMAIL || 'karmayuga33@gmail.com').toLowerCase();
  } catch { return false; }
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  if (!(await isAdmin(req))) return res.status(401).json({ error: 'Khusus admin' });

  const { articleId, type } = req.body || {};
  if (!articleId) return res.status(400).json({ error: 'articleId wajib diisi' });
  // articleId masuk ke URL yang dikirim ke Google: hanya izinkan id dokumen Firestore yang wajar
  if (typeof articleId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(articleId)) {
    return res.status(400).json({ error: 'articleId tidak valid' });
  }
  if (type !== undefined && type !== 'URL_UPDATED' && type !== 'URL_DELETED') {
    return res.status(400).json({ error: 'type harus URL_UPDATED atau URL_DELETED' });
  }

  try {
    const auth = new GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_INDEXING_CLIENT_EMAIL,
        private_key: (process.env.GOOGLE_INDEXING_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/indexing'],
    });

    const client = await auth.getClient();
    const url = `https://www.teliernews.com/news/${articleId}`;

    const response = await client.request({
      url: 'https://indexing.googleapis.com/v3/urlNotifications:publish',
      method: 'POST',
      data: {
        url,
        type: type || 'URL_UPDATED',
      },
    });

    return res.status(200).json({ success: true, url, result: response.data });
  } catch (err: any) {
    console.error('Indexing API error:', err?.response?.data || err.message);
    return res.status(500).json({ error: 'Gagal submit ke Indexing API', detail: err?.response?.data || err.message });
  }
}

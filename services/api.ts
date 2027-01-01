import { auth } from './firebase';

// Panggil API server. Token login disertakan kalau ada.
export const callApi = async (url: string, body: object, opts: { keepalive?: boolean } = {}): Promise<any> => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try { const t = await auth.currentUser?.getIdToken(); if (t) headers.Authorization = `Bearer ${t}`; } catch { /* tanpa login */ }
  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || 'Gagal menghubungi server');
  return data;
};

// Akun pembaca: nama, foto, dan paket. Paket hanya bisa diubah admin (dijaga aturan Firestore).
import { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged, updateProfile, User } from 'firebase/auth';
import { auth, db } from './firebase';

export type Plan = 'gratis' | 'pro' | 'elite';
export interface Reader { uid: string; name: string; email: string; photo: string; plan?: Plan; createdAt?: string; lastSeen?: string }

export const defaultName = (u: User) => (u.displayName || u.email?.split('@')[0] || 'Pengguna').slice(0, 50);
const httpsOnly = (url?: string | null) => (url && url.startsWith('https://') && url.length <= 500 ? url : '');

// Dipanggil tiap kali pembaca yang login membuka situs
export const syncUser = async (u: User) => {
  try {
    const ref = doc(db, 'users', u.uid);
    const now = new Date().toISOString();
    const snap = await getDoc(ref);
    if (snap.exists()) await updateDoc(ref, { email: u.email || '', lastSeen: now });
    else await setDoc(ref, { name: defaultName(u), email: u.email || '', photo: httpsOnly(u.photoURL), createdAt: now, lastSeen: now });
  } catch (e) { console.warn('Data akun belum tersimpan', e); }
};

// Dipakai index.html untuk tidak meminta iklan AdSense bagi pelanggan
const remember = (plan: string) => { try { localStorage.setItem('tn_plan', plan); } catch { /* abaikan */ } };

export const useMe = () => {
  const [me, setMe] = useState<Reader | null>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    const off = onAuthStateChanged(auth, u => {
      stop?.(); stop = undefined;
      if (!u) { remember(''); setMe(null); return; }
      const base: Reader = { uid: u.uid, name: defaultName(u), email: u.email || '', photo: httpsOnly(u.photoURL) };
      setMe(base);
      stop = onSnapshot(doc(db, 'users', u.uid), s => { const next = { ...base, ...(s.data() as Partial<Reader> | undefined) }; remember(next.plan || ''); setMe(next); }, () => {});
    });
    return () => { stop?.(); off(); };
  }, []);
  return me;
};

export const saveMe = async (data: { name?: string; photo?: string }) => {
  const u = auth.currentUser; if (!u) return;
  await setDoc(doc(db, 'users', u.uid), { ...data, email: u.email || '', lastSeen: new Date().toISOString() }, { merge: true });
  updateProfile(u, { ...(data.name !== undefined ? { displayName: data.name } : {}), ...(data.photo !== undefined ? { photoURL: data.photo } : {}) }).catch(() => {});
};

export const uploadAvatar = async (file: Blob): Promise<string> => {
  const form = new FormData();
  form.append('file', file); form.append('upload_preset', 'teliernews');
  const res = await fetch('https://api.cloudinary.com/v1_1/dwtxsn7zo/image/upload', { method: 'POST', body: form });
  const json = await res.json();
  if (!json.secure_url) throw new Error('Upload gagal');
  return json.secure_url;
};

// Khusus admin: semua akun dari Authentication, digabung dengan paket dan nama dari database
export const listUsers = async (): Promise<Reader[]> => {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ action: 'users', session: localStorage.getItem('admin_secret_code') }) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.users) throw new Error(json.error || 'Daftar akun tidak bisa dimuat.');
  const saved = new Map<string, Partial<Reader>>();
  (await getDocs(collection(db, 'users'))).forEach((d: any) => saved.set(d.id, d.data()));
  const out: Reader[] = (json.users as Reader[]).map(u => {
    const s = saved.get(u.uid) || {};
    return { ...u, ...s, uid: u.uid, email: u.email, name: s.name || u.name || u.email.split('@')[0] || 'Pengguna', photo: s.photo || httpsOnly(u.photo), createdAt: s.createdAt || u.createdAt, lastSeen: [s.lastSeen || '', u.lastSeen || ''].sort()[1] };
  });
  return out.sort((a, b) => (b.lastSeen || '').localeCompare(a.lastSeen || ''));
};
export const setPlan = (u: Reader, plan: Plan) => setDoc(doc(db, 'users', u.uid), { plan, name: u.name.slice(0, 50), email: u.email, photo: u.photo, createdAt: u.createdAt || '' }, { merge: true });

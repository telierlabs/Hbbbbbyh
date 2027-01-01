// Akun pembaca: nama, foto, dan paket. Paket hanya bisa diubah admin (dijaga aturan Firestore).
import { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged, updateProfile, User } from 'firebase/auth';
import { auth, db } from './firebase';

export type Plan = 'gratis' | 'pro' | 'elite';
export interface Reader { uid: string; name: string; email: string; photo: string; plan?: Plan; createdAt?: string; lastSeen?: string }
export const ADMIN_EMAIL = 'karmayuga33@gmail.com'; // hanya untuk tampilan; yang menjaga tetap aturan Firestore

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

// Khusus admin
export const listUsers = async (): Promise<Reader[]> => {
  const snap = await getDocs(collection(db, 'users'));
  const out: Reader[] = [];
  snap.forEach((d: any) => out.push({ name: '', email: '', photo: '', ...d.data(), uid: d.id }));
  return out.sort((a, b) => (b.lastSeen || '').localeCompare(a.lastSeen || ''));
};
export const setPlan = (uid: string, plan: Plan) => updateDoc(doc(db, 'users', uid), { plan });

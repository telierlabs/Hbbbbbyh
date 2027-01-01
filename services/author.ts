// Profil penulis (nama resmi dan foto), diatur di Admin tab Profil.
// Disimpan di koleksi `products` dengan type 'author' (boleh dibaca siapa saja, diubah admin).
import { useEffect, useState } from 'react';
import { fetchByType } from './productService';

export const DEFAULT_AUTHOR = 'Muhamad rivaldy';
export interface AuthorProfile { id?: string; name: string; photo: string; aliases: string[] }

let current: AuthorProfile | null = null;
let loaded = false;
const load = async () => {
  const list = await fetchByType('author');
  current = list[0] ? { id: list[0].id, name: list[0].name || '', photo: list[0].photo || '', aliases: list[0].aliases || [] } : null;
  window.dispatchEvent(new Event('author-updated'));
};
export const setAuthorProfile = (p: AuthorProfile) => { current = p; window.dispatchEvent(new Event('author-updated')); };

export const useAuthorProfile = () => {
  const [p, setP] = useState(current);
  useEffect(() => {
    const sync = () => setP(current);
    window.addEventListener('author-updated', sync);
    if (!loaded) { loaded = true; load(); } else sync();
    return () => window.removeEventListener('author-updated', sync);
  }, []);
  return p;
};

// Nama dan foto yang ditampilkan untuk sebuah artikel (nama lama ikut dikenali)
export const useAuthor = (name: string) => {
  const p = useAuthorProfile();
  const n = (name || '').trim().toLowerCase();
  const mine = !!p?.name && [p.name, DEFAULT_AUTHOR, ...p.aliases].some(x => x.trim().toLowerCase() === n);
  return mine ? { name: p!.name, photo: p!.photo } : { name, photo: '' };
};

export const useAuthorName = () => {
  const p = useAuthorProfile();
  return (name: string) => (p?.name && [p.name, DEFAULT_AUTHOR, ...p.aliases].some(x => x.trim().toLowerCase() === (name || '').trim().toLowerCase()) ? p.name : name);
};

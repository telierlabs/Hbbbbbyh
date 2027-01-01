import { addDoc, collection, deleteDoc, doc, getDocs, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  priceOri?: number;     // harga sebelum diskon
  image: string;
  affiliateUrl: string;
  category: string;
  flashSale: boolean;
  ratio?: '16:9' | '3:4' | '1:1'; // bentuk foto di kartu rekomendasi
  showIn?: string[];     // kategori berita tempat produk ini ikut muncul
  createdAt: string;
}

export interface Ad {
  id: string;
  type: 'ad';
  name: string;
  image: string;
  affiliateUrl: string;
  size: 'tipis' | 'sedang' | 'kotak';
  placements: string[];  // 'home', 'artikel', atau nama kategori
  active: boolean;
  createdAt: string;
}

export const NEWS_CATEGORIES = ['Technology', 'Artificial Intelligence', 'Markets', 'Business', 'Politics', 'Geopolitics', 'Science', 'Wealth'];

// Kalau admin tidak memilih, ditebak dari kategori toko
const AUTO: Record<string, string[]> = {
  Gadget: ['Technology'], 'AI Tools': ['Technology', 'Artificial Intelligence'], Buku: ['Markets', 'Business', 'Wealth'],
};
export const productShowsIn = (p: Product, category: string) =>
  (p.showIn?.length ? p.showIn : AUTO[p.category] || []).some(c => c.toLowerCase() === category.toLowerCase());

const COL = 'products';
export const PRODUCT_CATEGORIES = ['Semua', 'Gadget', 'Fashion', 'Lifestyle', 'Buku', 'AI Tools', 'Sport'];

// Aturan Firestore supaya semua orang bisa melihat produk, tapi hanya admin yang bisa mengubah.
export const PRODUCT_RULES = `match /products/{id} {
  allow read: if true;
  allow write: if request.auth != null && request.auth.token.email == 'karmayuga33@gmail.com';
}
match /subscribers/{id} {
  allow create: if true;
  allow read, delete: if request.auth != null && request.auth.token.email == 'karmayuga33@gmail.com';
}`;

// Produk lama, dipakai hanya kalau database produk belum bisa dibaca
export const OLD_PRODUCT: Omit<Product, 'id'> = {
  name: 'TWS Bluetooth 5.3 LED Display Noise Cancelling',
  description: '',
  price: 29600,
  priceOri: 70000,
  image: 'https://down-id.img.susercontent.com/file/sg-11134201-7rd5o-m0b2qk4z3lhz62',
  affiliateUrl: 'https://s.shopee.co.id/2qRzG7QEYw',
  category: 'Gadget',
  flashSale: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};

export const rupiah = (n: number) => `Rp${Math.round(n || 0).toLocaleString('id-ID')}`;
export const discount = (p: { price: number; priceOri?: number }) =>
  p.priceOri && p.priceOri > p.price ? Math.round((1 - p.price / p.priceOri) * 100) : 0;
export const safeLink = (u: string) => /^https?:\/\//i.test((u || '').trim());

const newest = (a: Product, b: Product) => (b.createdAt || '').localeCompare(a.createdAt || '');

const listAll = async (): Promise<any[]> => {
  const snap = await getDocs(collection(db, COL));
  const list: any[] = [];
  snap.forEach((d: any) => list.push({ ...d.data(), id: d.id }));
  return list.sort(newest);
};

export const listProducts = async (): Promise<Product[]> => (await listAll()).filter(x => !x.type);
export const listAds = async (): Promise<Ad[]> => (await listAll()).filter(x => x.type === 'ad');

// Untuk halaman pengunjung: dibaca sekali tiap 1 menit
let cache: { at: number; data: Promise<any[]> } | null = null;
const cached = () => {
  if (!cache || Date.now() - cache.at > 60000) cache = { at: Date.now(), data: listAll() };
  return cache.data;
};
export const fetchProducts = async (): Promise<Product[]> => {
  try { return (await cached()).filter(x => !x.type); }
  catch (e) { console.warn('Produk tidak bisa dimuat', e); return [{ ...OLD_PRODUCT, id: 'lama' }]; }
};
export const fetchAds = async (): Promise<Ad[]> => {
  try { return (await cached()).filter(x => x.type === 'ad'); } catch { return []; }
};

// Konten lain (kartu medsos, pengumuman, soal kuis) numpang di koleksi yang sama, dibedakan lewat `type`.
export const fetchByType = async (type: string): Promise<any[]> => {
  try { return (await cached()).filter(x => x.type === type); } catch { return []; }
};
export const listByType = async (type: string): Promise<any[]> => (await listAll()).filter(x => x.type === type);
export const saveContent = async (data: object, id?: string) => saveProduct(data as any, id);

export const saveProduct = async (data: Omit<Product, 'id'> | Omit<Ad, 'id'>, id?: string) => {
  cache = null;
  const clean = JSON.parse(JSON.stringify(data));
  if (id) await updateDoc(doc(db, COL, id), clean);
  else await addDoc(collection(db, COL), clean);
};

export const removeProduct = async (id: string) => { cache = null; await deleteDoc(doc(db, COL, id)); };

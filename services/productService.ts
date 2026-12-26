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
  createdAt: string;
}

const COL = 'products';
export const PRODUCT_CATEGORIES = ['Semua', 'Gadget', 'Fashion', 'Lifestyle', 'Buku', 'AI Tools', 'Sport'];

// Aturan Firestore supaya semua orang bisa melihat produk, tapi hanya admin yang bisa mengubah.
export const PRODUCT_RULES = `match /products/{id} {
  allow read: if true;
  allow write: if request.auth != null && request.auth.token.email == 'yatumnn@gmail.com';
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

export const listProducts = async (): Promise<Product[]> => {
  const snap = await getDocs(collection(db, COL));
  const list: Product[] = [];
  snap.forEach((d: any) => list.push({ ...(d.data() as Omit<Product, 'id'>), id: d.id }));
  return list.sort(newest);
};

// Untuk halaman pengunjung: kalau database menolak, tampilkan produk lama
export const fetchProducts = async (): Promise<Product[]> => {
  try { return await listProducts(); }
  catch (e) { console.warn('Produk tidak bisa dimuat', e); return [{ ...OLD_PRODUCT, id: 'lama' }]; }
};

export const saveProduct = async (data: Omit<Product, 'id'>, id?: string) => {
  const clean = JSON.parse(JSON.stringify(data));
  if (id) await updateDoc(doc(db, COL, id), clean);
  else await addDoc(collection(db, COL), clean);
};

export const removeProduct = async (id: string) => { await deleteDoc(doc(db, COL, id)); };

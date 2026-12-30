import React, { useEffect, useState } from 'react';
import { Product, PRODUCT_CATEGORIES, NEWS_CATEGORIES, PRODUCT_RULES, OLD_PRODUCT, listProducts, saveProduct, removeProduct, rupiah, discount, safeLink } from '../services/productService';

// Kelola produk Shop: foto, judul, deskripsi, link afiliasi, harga, harga sebelum diskon, flash sale.
const font = "'Montserrat', sans-serif";
const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '12px 16px', border: 'none', borderRadius: '999px', fontSize: '14px', outline: 'none', fontFamily: font, color: 'var(--text)', background: 'var(--surface2)' };
const lbl: React.CSSProperties = { display: 'block', fontSize: '12px', color: 'var(--mute)', margin: '0 0 6px' };
const btn: React.CSSProperties = { border: 'none', borderRadius: '999px', minHeight: '42px', padding: '0 18px', fontSize: '13px', cursor: 'pointer', fontFamily: font, background: 'var(--surface2)', color: 'var(--text)' };
const solid: React.CSSProperties = { ...btn, background: 'var(--text)', color: 'var(--bg)' };
const box: React.CSSProperties = { background: 'var(--surface)', borderRadius: '24px', padding: '16px', marginBottom: '10px' };

const empty = { name: '', description: '', price: '', priceOri: '', image: '', affiliateUrl: '', category: 'Gadget', flashSale: false, showIn: [] as string[], ratio: '1:1' };
const digits = (s: string) => Number(s.replace(/\D/g, '')) || 0;

const AdminShop: React.FC<{ onUpload: (file: File) => Promise<string> }> = ({ onUpload }) => {
  const [items, setItems] = useState<Product[]>([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [denied, setDenied] = useState(false);
  const [copied, setCopied] = useState(false);
  const set = (k: keyof typeof empty, v: string | boolean | string[]) => setForm(f => ({ ...f, [k]: v }));

  const fail = (e: any) => {
    if (e?.code === 'permission-denied') setDenied(true);
    else setError(e?.message || 'Terjadi kesalahan');
  };
  const load = async () => {
    try { setItems(await listProducts()); setDenied(false); setError(''); }
    catch (e) { fail(e); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const reset = () => { setForm(empty); setEditing(null); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = digits(form.price), priceOri = digits(form.priceOri);
    if (!form.image) return setError('Foto produk belum ada.');
    if (!price) return setError('Harga belum diisi.');
    if (!safeLink(form.affiliateUrl)) return setError('Link afiliasi harus diawali https://');
    if (priceOri && priceOri <= price) return setError('Harga sebelum diskon harus lebih besar dari harga jual.');
    setBusy(true); setError('');
    try {
      await saveProduct({
        name: form.name.trim(), description: form.description.trim(), price, priceOri: priceOri || 0,
        image: form.image.trim(), affiliateUrl: form.affiliateUrl.trim(), category: form.category, flashSale: form.flashSale, showIn: form.showIn, ratio: form.ratio as Product['ratio'],
        createdAt: editing?.createdAt || new Date().toISOString(),
      }, editing?.id);
      reset(); await load();
    } catch (err) { fail(err); }
    finally { setBusy(false); }
  };

  const edit = (p: Product) => {
    setEditing(p);
    setForm({ name: p.name, description: p.description || '', price: String(p.price), priceOri: p.priceOri ? String(p.priceOri) : '', image: p.image, affiliateUrl: p.affiliateUrl, category: p.category, flashSale: p.flashSale, showIn: p.showIn || [], ratio: p.ratio || '1:1' });
    window.scrollTo(0, 0);
  };

  const del = async (p: Product) => {
    if (!window.confirm(`Hapus produk "${p.name}"?`)) return;
    try { await removeProduct(p.id); if (editing?.id === p.id) reset(); await load(); } catch (e) { fail(e); }
  };

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    setBusy(true);
    try { set('image', await onUpload(f)); } catch { setError('Upload foto gagal.'); }
    finally { setBusy(false); e.target.value = ''; }
  };

  return (
    <div style={{ fontFamily: font }}>
      {denied && (
        <div style={box}>
          <p style={{ margin: '0 0 8px', fontSize: '14px', color: 'var(--text)' }}>Firestore belum mengizinkan produk</p>
          <p style={{ margin: '0 0 10px', fontSize: '12px', lineHeight: 1.6, color: 'var(--dim)' }}>Buka Firebase Console, Firestore Database, tab Rules. Tempel ini di dalam blok "match /databases/...", klik Publish, lalu muat ulang.</p>
          <pre style={{ fontSize: '11px', whiteSpace: 'pre-wrap', background: 'var(--surface2)', borderRadius: '16px', padding: '12px', margin: '0 0 10px', color: 'var(--text)' }}>{PRODUCT_RULES}</pre>
          <button type="button" style={solid} onClick={() => { navigator.clipboard?.writeText(PRODUCT_RULES).then(() => setCopied(true)).catch(() => {}); }}>{copied ? 'Tersalin' : 'Salin aturan'}</button>
        </div>
      )}

      <form onSubmit={submit} style={{ ...box, display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <p style={{ margin: 0, fontSize: '16px', color: 'var(--text)' }}>{editing ? 'Edit produk' : 'Produk baru'}</p>
        {form.image && <img src={form.image} alt="" referrerPolicy="no-referrer" style={{ width: '140px', aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: '20px' }} />}
        <label style={{ ...btn, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {busy ? 'Tunggu...' : 'Upload foto'}
          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={upload} disabled={busy} />
        </label>
        <input style={inp} value={form.image} onChange={e => set('image', e.target.value)} placeholder="atau tempel link foto" />
        <div><span style={lbl}>Judul produk</span><input required style={inp} value={form.name} onChange={e => set('name', e.target.value)} /></div>
        <div><span style={lbl}>Deskripsi</span><textarea style={{ ...inp, borderRadius: '20px', resize: 'vertical' }} rows={4} value={form.description} onChange={e => set('description', e.target.value)} /></div>
        <div><span style={lbl}>Link afiliasi</span><input required style={inp} value={form.affiliateUrl} onChange={e => set('affiliateUrl', e.target.value)} placeholder="https://..." /></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div><span style={lbl}>Harga jual</span><input required inputMode="numeric" style={inp} value={form.price} onChange={e => set('price', e.target.value)} placeholder="29600" /></div>
          <div><span style={lbl}>Harga sebelum diskon</span><input inputMode="numeric" style={inp} value={form.priceOri} onChange={e => set('priceOri', e.target.value)} placeholder="boleh kosong" /></div>
        </div>
        <div><span style={lbl}>Kategori</span>
          <select style={inp} value={form.category} onChange={e => set('category', e.target.value)}>
            {PRODUCT_CATEGORIES.slice(1).map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div><span style={lbl}>Ukuran foto di kartu rekomendasi</span>
          <div style={{ display: 'flex', gap: '6px' }}>
            {['16:9', '1:1', '3:4'].map(r => <button key={r} type="button" aria-pressed={form.ratio === r} onClick={() => set('ratio', r)} style={form.ratio === r ? { ...solid, minHeight: '36px' } : { ...btn, minHeight: '36px' }}>{r}</button>)}
          </div>
        </div>
        <div><span style={lbl}>Muncul juga di berita kategori (kosong = otomatis)</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {NEWS_CATEGORIES.map(c => {
              const on = form.showIn.includes(c);
              return <button key={c} type="button" aria-pressed={on} onClick={() => set('showIn', on ? form.showIn.filter(x => x !== c) : [...form.showIn, c])} style={on ? { ...solid, minHeight: '36px' } : { ...btn, minHeight: '36px' }}>{c}</button>;
            })}
          </div>
        </div>
        <button type="button" onClick={() => set('flashSale', !form.flashSale)} aria-pressed={form.flashSale} style={form.flashSale ? { ...btn, background: '#ff3b30', color: '#fff' } : btn}>
          Flash sale: {form.flashSale ? 'aktif' : 'mati'}
        </button>
        {error && <p role="alert" style={{ margin: 0, fontSize: '13px', color: '#ff6b6b' }}>{error}</p>}
        <div style={{ display: 'flex', gap: '8px' }}>
          {editing && <button type="button" style={btn} onClick={reset}>Batal</button>}
          <button type="submit" disabled={busy} style={{ ...solid, flex: 1 }}>{editing ? 'Simpan perubahan' : 'Pos produk'}</button>
        </div>
      </form>

      {!loading && !denied && items.length === 0 && (
        <div style={{ ...box, textAlign: 'center' }}>
          <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--dim)' }}>Belum ada produk.</p>
          <button type="button" style={btn} onClick={async () => { try { await saveProduct(OLD_PRODUCT); await load(); } catch (e) { fail(e); } }}>Masukkan produk TWS yang lama</button>
        </div>
      )}
      {items.map(p => (
        <div key={p.id} style={{ ...box, display: 'flex', gap: '12px', alignItems: 'center', padding: '12px' }}>
          <img src={p.image} alt="" referrerPolicy="no-referrer" style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '16px', flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '13px', color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
            <div style={{ fontSize: '12px', color: 'var(--mute)', marginTop: '4px' }}>{rupiah(p.price)}{discount(p) ? `, diskon ${discount(p)}%` : ''}{p.flashSale ? ', flash sale' : ''}</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <button type="button" style={{ ...btn, minHeight: '34px' }} onClick={() => edit(p)}>Edit</button>
            <button type="button" style={{ ...btn, minHeight: '34px', color: '#ff6b6b' }} onClick={() => del(p)}>Hapus</button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default AdminShop;

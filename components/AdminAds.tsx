import React, { useEffect, useState } from 'react';
import { Ad, NEWS_CATEGORIES, PRODUCT_RULES, listAds, saveProduct, removeProduct, safeLink } from '../services/productService';
import { listSubscribers } from '../services/subscriberService';

// Iklan buatan sendiri (gambar + link, pilih ukuran dan halaman) dan daftar email pelanggan.
const font = "'Montserrat', sans-serif";
const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '12px 16px', border: 'none', borderRadius: '999px', fontSize: '14px', outline: 'none', fontFamily: font, color: 'var(--text)', background: 'var(--surface2)' };
const lbl: React.CSSProperties = { display: 'block', fontSize: '12px', color: 'var(--mute)', margin: '0 0 6px' };
const btn: React.CSSProperties = { border: 'none', borderRadius: '999px', minHeight: '38px', padding: '0 16px', fontSize: '13px', cursor: 'pointer', fontFamily: font, background: 'var(--surface2)', color: 'var(--text)' };
const solid: React.CSSProperties = { ...btn, background: 'var(--text)', color: 'var(--bg)' };
const box: React.CSSProperties = { background: 'var(--surface)', borderRadius: '24px', padding: '16px', marginBottom: '10px' };

const PLACES: [string, string][] = [['home', 'Home'], ['artikel', 'Artikel'], ...NEWS_CATEGORIES.map(c => [c, c] as [string, string])];
const SIZES: [Ad['size'], string][] = [['tipis', 'Tipis (1200x300)'], ['sedang', 'Sedang (1280x720)'], ['kotak', 'Kotak (1080x1080)']];
const empty = { name: '', image: '', affiliateUrl: '', size: 'sedang' as Ad['size'], placements: ['home'], active: true };

const AdminAds: React.FC<{ onUpload: (file: File) => Promise<string> }> = ({ onUpload }) => {
  const [ads, setAds] = useState<Ad[]>([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<Ad | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [emails, setEmails] = useState<string[] | null>(null);
  const [needRules, setNeedRules] = useState(false);
  const [copied, setCopied] = useState('');

  const fail = (e: any) => { if (e?.code === 'permission-denied') setNeedRules(true); else setError(e?.message || 'Terjadi kesalahan'); };
  const load = () => listAds().then(setAds).catch(fail);
  useEffect(() => { load(); listSubscribers().then(setEmails).catch(fail); }, []);

  const copy = (text: string, what: string) => { navigator.clipboard?.writeText(text).then(() => setCopied(what)).catch(() => {}); };
  const reset = () => { setForm(empty); setEditing(null); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.image) return setError('Gambar iklan belum ada.');
    if (!safeLink(form.affiliateUrl)) return setError('Link harus diawali https://');
    if (!form.placements.length) return setError('Pilih minimal satu halaman.');
    setBusy(true); setError('');
    try {
      await saveProduct({ type: 'ad', ...form, name: form.name.trim() || 'Iklan', affiliateUrl: form.affiliateUrl.trim(), createdAt: editing?.createdAt || new Date().toISOString() }, editing?.id);
      reset(); await load();
    } catch (err) { fail(err); }
    finally { setBusy(false); }
  };

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    setBusy(true);
    try { const url = await onUpload(f); setForm(x => ({ ...x, image: url })); } catch { setError('Upload gambar gagal.'); }
    finally { setBusy(false); e.target.value = ''; }
  };

  const toggle = (p: string) => setForm(f => ({ ...f, placements: f.placements.includes(p) ? f.placements.filter(x => x !== p) : [...f.placements, p] }));

  return (
    <div style={{ fontFamily: font }}>
      {needRules && (
        <div style={box}>
          <p style={{ margin: '0 0 8px', fontSize: '14px', color: 'var(--text)' }}>Aturan Firestore perlu dipasang</p>
          <p style={{ margin: '0 0 10px', fontSize: '12px', lineHeight: 1.6, color: 'var(--dim)' }}>Firebase Console, Firestore Database, tab Rules. Tempel di dalam blok "match /databases/...", lalu Publish.</p>
          <pre style={{ fontSize: '11px', whiteSpace: 'pre-wrap', background: 'var(--surface2)', borderRadius: '16px', padding: '12px', margin: '0 0 10px', color: 'var(--text)' }}>{PRODUCT_RULES}</pre>
          <button type="button" style={solid} onClick={() => copy(PRODUCT_RULES, 'rules')}>{copied === 'rules' ? 'Tersalin' : 'Salin aturan'}</button>
        </div>
      )}

      <form onSubmit={submit} style={{ ...box, display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <p style={{ margin: 0, fontSize: '16px', color: 'var(--text)' }}>{editing ? 'Edit iklan' : 'Iklan baru'}</p>
        {form.image && <img src={form.image} alt="" referrerPolicy="no-referrer" style={{ width: '100%', borderRadius: '20px' }} />}
        <div><span style={lbl}>Ukuran</span>
          <select style={inp} value={form.size} onChange={e => setForm({ ...form, size: e.target.value as Ad['size'] })}>
            {SIZES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <label style={{ ...btn, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {busy ? 'Tunggu...' : 'Upload gambar'}
          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={upload} disabled={busy} />
        </label>
        <div><span style={lbl}>Nama pengiklan</span><input style={inp} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
        <div><span style={lbl}>Link tujuan</span><input required style={inp} value={form.affiliateUrl} onChange={e => setForm({ ...form, affiliateUrl: e.target.value })} placeholder="https://..." /></div>
        <div><span style={lbl}>Tampil di</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {PLACES.map(([v, l]) => <button key={v} type="button" aria-pressed={form.placements.includes(v)} onClick={() => toggle(v)} style={form.placements.includes(v) ? solid : btn}>{l}</button>)}
          </div>
        </div>
        <div><span style={lbl}>Status iklan</span>
          <div style={{ display: 'flex', gap: '6px' }}>
            {([[true, 'Nyala'], [false, 'Mati']] as const).map(([v, l]) => <button key={l} type="button" aria-pressed={form.active === v} onClick={() => setForm({ ...form, active: v })} style={{ ...(form.active === v ? solid : btn), flex: 1 }}>{l}</button>)}
          </div>
        </div>
        {error && <p role="alert" style={{ margin: 0, fontSize: '13px', color: '#ff6b6b' }}>{error}</p>}
        <div style={{ display: 'flex', gap: '8px' }}>
          {editing && <button type="button" style={btn} onClick={reset}>Batal</button>}
          <button type="submit" disabled={busy} style={{ ...solid, flex: 1 }}>{editing ? 'Simpan perubahan' : 'Simpan iklan'}</button>
        </div>
      </form>

      {ads.map(a => (
        <div key={a.id} style={{ ...box, display: 'flex', gap: '12px', alignItems: 'center', padding: '12px' }}>
          <img src={a.image} alt="" referrerPolicy="no-referrer" style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '16px', flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '13px', color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.name}</div>
            <div style={{ fontSize: '12px', color: 'var(--mute)', marginTop: '4px' }}>{a.active ? 'Tayang' : 'Disembunyikan'} di {a.placements.length} halaman</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <button type="button" style={{ ...btn, minHeight: '34px' }} onClick={() => { setEditing(a); setForm({ name: a.name, image: a.image, affiliateUrl: a.affiliateUrl, size: a.size, placements: a.placements, active: a.active }); window.scrollTo(0, 0); }}>Edit</button>
            <button type="button" style={{ ...btn, minHeight: '34px', color: '#ff6b6b' }} onClick={async () => { if (!window.confirm(`Hapus iklan "${a.name}"?`)) return; try { await removeProduct(a.id); if (editing?.id === a.id) reset(); await load(); } catch (e) { fail(e); } }}>Hapus</button>
          </div>
        </div>
      ))}

      <div style={box}>
        <p style={{ margin: '0 0 8px', fontSize: '15px', color: 'var(--text)' }}>Email pelanggan{emails ? ` (${emails.length})` : ''}</p>
        <p style={{ margin: '0 0 12px', fontSize: '12px', lineHeight: 1.6, color: 'var(--dim)' }}>Dari kotak langganan di Home. Pengiriman masih manual: salin lalu tempel di kolom BCC email.</p>
        {emails && emails.length > 0 && (
          <>
            <div style={{ fontSize: '12px', lineHeight: 1.8, color: 'var(--text)', maxHeight: '160px', overflowY: 'auto', marginBottom: '10px', wordBreak: 'break-all' }}>{emails.map(e => <div key={e}>{e}</div>)}</div>
            <button type="button" style={solid} onClick={() => copy(emails.join(', '), 'emails')}>{copied === 'emails' ? 'Tersalin' : 'Salin semua email'}</button>
          </>
        )}
      </div>
    </div>
  );
};

export default AdminAds;

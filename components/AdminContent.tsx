import React, { useEffect, useState } from 'react';
import { PRODUCT_RULES, listByType, saveContent, removeProduct, safeLink } from '../services/productService';
import { RATIOS, parseSocial } from '../services/social';
import { BANK } from './Games';

// Kartu media sosial, pengumuman (masuk ke Notifikasi), dan soal kuis harian.
const font = "'Montserrat', sans-serif";
const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '12px 16px', border: 'none', borderRadius: '999px', fontSize: '14px', outline: 'none', fontFamily: font, color: 'var(--text)', background: 'var(--surface2)' };
const lbl: React.CSSProperties = { display: 'block', fontSize: '12px', color: 'var(--mute)', margin: '0 0 6px' };
const btn: React.CSSProperties = { border: 'none', borderRadius: '999px', minHeight: '38px', padding: '0 16px', fontSize: '13px', cursor: 'pointer', fontFamily: font, background: 'var(--surface2)', color: 'var(--text)' };
const solid: React.CSSProperties = { ...btn, background: 'var(--text)', color: 'var(--bg)' };
const box: React.CSSProperties = { background: 'var(--surface)', borderRadius: '24px', padding: '16px', marginBottom: '10px' };

type Kind = 'social' | 'notice' | 'quiz';
const KINDS: [Kind, string][] = [['social', 'Media sosial'], ['notice', 'Pengumuman'], ['quiz', 'Soal kuis']];
const EMPTY: Record<Kind, Record<string, string>> = {
  social: { url: '', title: '', thumb: '', ratio: '' },
  notice: { title: '', link: '' },
  quiz: { question: '', right: '', wrong1: '', wrong2: '' },
};

const AdminContent: React.FC<{ onUpload: (file: File) => Promise<string> }> = ({ onUpload }) => {
  const [kind, setKind] = useState<Kind>('social');
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState<Record<string, string>>(EMPTY.social);
  const [editing, setEditing] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [needRules, setNeedRules] = useState(false);
  const [copied, setCopied] = useState(false);

  const fail = (e: any) => { if (e?.code === 'permission-denied') setNeedRules(true); else setError(e?.message || 'Terjadi kesalahan'); };
  const load = (k: Kind) => listByType(k).then(setItems).catch(fail);
  const reset = (k: Kind = kind) => { setForm(EMPTY[k]); setEditing(null); setError(''); };
  useEffect(() => { setItems([]); reset(kind); load(kind); }, [kind]);

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));
  const info = kind === 'social' ? parseSocial(form.url) : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
    if (kind === 'social' && !info) return setError('Link belum dikenali. Pakai link video atau postingan YouTube, TikTok, atau Instagram.');
    if (kind === 'notice' && !clean.title) return setError('Isi pengumumannya.');
    if (kind === 'notice' && clean.link && !clean.link.startsWith('/') && !safeLink(clean.link)) return setError('Link diawali https:// atau / untuk halaman di web ini.');
    if (kind === 'quiz' && (!clean.question || !clean.right || !clean.wrong1 || !clean.wrong2)) return setError('Semua kolom soal harus diisi.');
    if (kind === 'quiz' && new Set([clean.right, clean.wrong1, clean.wrong2]).size < 3) return setError('Pilihan jawaban tidak boleh sama.');
    setBusy(true); setError('');
    try {
      await saveContent({ type: kind, ...clean, createdAt: editing?.createdAt || new Date().toISOString() }, editing?.id);
      reset(); await load(kind);
    } catch (err) { fail(err); }
    finally { setBusy(false); }
  };

  const importBank = async () => {
    setBusy(true); setError('');
    try {
      const have = new Set(items.map(x => x.question));
      for (const [question, right, wrong1, wrong2] of BANK) if (!have.has(question)) await saveContent({ type: 'quiz', question, right, wrong1, wrong2, createdAt: new Date().toISOString() });
      await load('quiz');
    } catch (err) { fail(err); }
    finally { setBusy(false); }
  };

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    setBusy(true);
    try { set('thumb', await onUpload(f)); } catch { setError('Upload gambar gagal.'); }
    finally { setBusy(false); e.target.value = ''; }
  };

  const field = (k: string, label: string, placeholder = '') => (
    <div><span style={lbl}>{label}</span><input style={inp} value={form[k] || ''} onChange={e => set(k, e.target.value)} placeholder={placeholder} /></div>
  );

  return (
    <div style={{ fontFamily: font }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
        {KINDS.map(([k, l]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} style={kind === k ? solid : btn}>{l}</button>)}
      </div>

      {needRules && (
        <div style={box}>
          <p style={{ margin: '0 0 8px', fontSize: 14, color: 'var(--text)' }}>Aturan Firestore perlu dipasang</p>
          <p style={{ margin: '0 0 10px', fontSize: 12, lineHeight: 1.6, color: 'var(--dim)' }}>Firebase Console, Firestore Database, tab Rules. Tempel di dalam blok "match /databases/...", lalu Publish.</p>
          <pre style={{ fontSize: 11, whiteSpace: 'pre-wrap', background: 'var(--surface2)', borderRadius: 16, padding: 12, margin: '0 0 10px', color: 'var(--text)' }}>{PRODUCT_RULES}</pre>
          <button type="button" style={solid} onClick={() => navigator.clipboard?.writeText(PRODUCT_RULES).then(() => setCopied(true)).catch(() => {})}>{copied ? 'Tersalin' : 'Salin aturan'}</button>
        </div>
      )}

      <form onSubmit={submit} style={{ ...box, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {kind === 'social' && (<>
          {field('url', 'Link postingan', 'https://...')}
          {info && <p style={{ margin: 0, fontSize: 12, color: 'var(--dim)' }}>Terbaca: {info.platform}, bentuk {form.ratio || info.ratio}</p>}
          {field('title', 'Judul singkat (boleh kosong)')}
          <div><span style={lbl}>Bentuk kartu</span>
            <select style={inp} value={form.ratio || ''} onChange={e => set('ratio', e.target.value)}>
              <option value="">Otomatis</option>
              {RATIOS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          {form.thumb && <img src={form.thumb} alt="" referrerPolicy="no-referrer" style={{ width: 120, borderRadius: 16 }} />}
          <label style={{ ...btn, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {busy ? 'Tunggu...' : 'Upload gambar sampul'}
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={upload} disabled={busy} />
          </label>
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.6, color: 'var(--mute)' }}>Sampul YouTube terisi sendiri. Untuk TikTok dan Instagram, upload screenshot sampulnya.</p>
        </>)}
        {kind === 'notice' && (<>
          {field('title', 'Isi pengumuman')}
          {field('link', 'Link (boleh kosong)', '/subscribe atau https://...')}
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.6, color: 'var(--mute)' }}>Info singkat dari redaksi. Muncul di halaman Notifikasi di web, bukan notif ke HP.</p>
        </>)}
        {kind === 'quiz' && (<>
          {field('question', 'Pertanyaan')}
          {field('right', 'Jawaban benar')}
          {field('wrong1', 'Jawaban salah 1')}
          {field('wrong2', 'Jawaban salah 2')}
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.6, color: 'var(--mute)' }}>Kuis harian menampilkan 3 soal per hari, bergiliran dari daftar di bawah. Kalau daftar kurang dari 3, sisanya diisi soal bawaan.</p>
        </>)}
        {error && <p role="alert" style={{ margin: 0, fontSize: 13, color: '#ff6b6b' }}>{error}</p>}
        <div style={{ display: 'flex', gap: 8 }}>
          {editing && <button type="button" style={btn} onClick={() => reset()}>Batal</button>}
          <button type="submit" disabled={busy} style={{ ...solid, flex: 1 }}>{editing ? 'Simpan perubahan' : 'Tayangkan'}</button>
        </div>
      </form>

      {kind === 'quiz' && BANK.some(b => !items.some(x => x.question === b[0])) && (
        <button type="button" disabled={busy} style={{ ...btn, width: '100%', marginBottom: 10 }} onClick={importBank}>{busy ? 'Tunggu...' : 'Masukkan soal bawaan ke daftar'}</button>
      )}
      {items.map(x => (
        <div key={x.id} style={{ ...box, display: 'flex', gap: 12, alignItems: 'center', padding: 12 }}>
          <div style={{ flex: 1, minWidth: 0, fontSize: 13, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.title || x.question || x.url}</div>
          <button type="button" style={btn} onClick={() => { setEditing(x); setForm(Object.fromEntries(Object.keys(EMPTY[kind]).map(k => [k, x[k] || '']))); window.scrollTo(0, 0); }}>Edit</button>
          <button type="button" style={{ ...btn, color: '#ff6b6b' }} onClick={async () => { if (!window.confirm('Hapus konten ini?')) return; try { await removeProduct(x.id); if (editing?.id === x.id) reset(); await load(kind); } catch (e) { fail(e); } }}>Hapus</button>
        </div>
      ))}
    </div>
  );
};

export default AdminContent;

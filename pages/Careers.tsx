import React, { useState } from 'react';
import Page, { card, pillStyle } from '../components/Page';
import { callApi } from '../services/api';
import { UI } from '../theme';

const JOBS = [
  { title: 'Jurnalis Digital', type: 'Penuh waktu, jarak jauh atau Jakarta', desc: 'Meliput dan menulis berita teknologi, geopolitik, sains, dan pasar. Setiap fakta dan angka diverifikasi ke sumber sebelum terbit.', req: ['Menulis Bahasa Indonesia yang jelas dan ringkas', 'Terbiasa memeriksa sumber asli, termasuk sumber berbahasa Inggris', 'Punya contoh tulisan'] },
  { title: 'Social Media Manager', type: 'Paruh waktu, jarak jauh', desc: 'Mengelola akun TelierNews dan mengubah berita menjadi konten pendek yang tetap akurat.', req: ['Paham TikTok, Instagram, dan X', 'Bisa membuat desain atau video sederhana', 'Konsisten dengan jadwal unggah'] },
];
const input: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '13px 18px', border: 'none', outline: 'none', borderRadius: 24, background: 'var(--surface2)', color: 'var(--text)', fontSize: 15, fontFamily: UI.font };
const EMPTY = { name: '', email: '', phone: '', about: '', portfolio: '', photo: '' };

// Foto diperkecil di HP pelamar sebelum dikirim
const shrink = (file: File) => new Promise<string>((resolve, reject) => {
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = () => {
    const c = document.createElement('canvas');
    const k = Math.min(1, 400 / Math.max(img.width, img.height));
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    resolve(c.toDataURL('image/jpeg', 0.75));
  };
  img.onerror = () => reject(new Error('Foto tidak bisa dibaca'));
  img.src = url;
});

const Careers: React.FC = () => {
  const [job, setJob] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState('');
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    try { const photo = await shrink(f); setForm(x => ({ ...x, photo })); } catch { setMsg('Foto tidak bisa dibaca.'); }
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg('');
    try {
      await callApi('/api/public', { type: 'apply', position: job, ...form });
      setDone(job); setJob(''); setForm(EMPTY);
    } catch (err: any) { setMsg(err?.message || 'Gagal mengirim.'); }
    finally { setBusy(false); }
  };

  return (
    <Page title="Karier" desc="Bergabung dengan TelierNews, media digital yang dibangun dari nol dengan fokus teknologi dan masa depan. Kami tim kecil, jadi pekerjaan setiap orang langsung terlihat di hadapan pembaca.">
      {done && <p role="status" style={{ ...card, fontSize: 14, margin: '0 0 10px' }}>Lamaran untuk {done} sudah terkirim. Kalau cocok, kami hubungi lewat email.</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {JOBS.map(j => (
          <div key={j.title} style={card}>
            <h2 style={{ fontSize: 17, margin: '0 0 6px' }}>{j.title}</h2>
            <p style={{ fontSize: 12, color: UI.textMute, margin: '0 0 10px' }}>{j.type}</p>
            <p style={{ fontSize: 14, lineHeight: 1.65, color: UI.textDim, margin: '0 0 8px' }}>{j.desc}</p>
            <ul style={{ fontSize: 14, lineHeight: 1.7, color: UI.textDim, margin: '0 0 14px', paddingLeft: 18, listStyle: 'disc' }}>{j.req.map(r => <li key={r}>{r}</li>)}</ul>
            {job !== j.title ? (
              <button type="button" style={pillStyle(true)} onClick={() => { setJob(j.title); setMsg(''); setDone(''); }}>Lamar</button>
            ) : (
              <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ width: 64, height: 64, borderRadius: '50%', overflow: 'hidden', background: 'var(--surface2)', flexShrink: 0 }}>{form.photo && <img src={form.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</span>
                  <label style={{ ...pillStyle(false), background: 'var(--surface2)', display: 'inline-flex', alignItems: 'center' }}>Pilih foto<input type="file" accept="image/*" hidden onChange={pick} /></label>
                </div>
                <input style={input} required maxLength={80} placeholder="Nama lengkap" aria-label="Nama lengkap" value={form.name} onChange={set('name')} />
                <input style={input} required type="email" maxLength={150} placeholder="Email" aria-label="Email" value={form.email} onChange={set('email')} />
                <input style={input} type="tel" maxLength={30} placeholder="Nomor WhatsApp" aria-label="Nomor WhatsApp" value={form.phone} onChange={set('phone')} />
                <textarea style={{ ...input, minHeight: 130, resize: 'vertical' }} required maxLength={2500} placeholder="Ceritakan pengalaman lu dan kenapa mau bergabung" aria-label="Tentang kamu" value={form.about} onChange={set('about')} />
                <input style={input} type="url" maxLength={300} placeholder="Link portofolio, https://..." aria-label="Link portofolio" value={form.portfolio} onChange={set('portfolio')} />
                <p style={{ fontSize: 12, color: UI.textMute, margin: 0, lineHeight: 1.6 }}>Data ini hanya dibaca redaksi untuk proses rekrutmen.</p>
                {msg && <p role="alert" style={{ fontSize: 13, color: '#ff6b6b', margin: 0 }}>{msg}</p>}
                <button type="submit" disabled={busy} style={{ ...pillStyle(true), height: 46 }}>{busy ? 'Mengirim...' : 'Kirim lamaran'}</button>
                <button type="button" style={{ ...pillStyle(false), background: 'var(--surface2)' }} onClick={() => setJob('')}>Batal</button>
              </form>
            )}
          </div>
        ))}
      </div>
    </Page>
  );
};

export default Careers;

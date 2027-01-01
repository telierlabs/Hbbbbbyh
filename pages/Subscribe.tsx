import BackPill from '../components/BackPill';
import React, { useState } from 'react';
import { UI } from '../theme';
import { useMe } from '../services/userService';

const PLANS = [
  { id: 'free', name: 'Gratis', desc: 'Untuk pembaca umum', m: 0, y: 0, items: ['Semua berita umum', 'Komentar dan diskusi'] },
  { id: 'pro', name: 'Pro', desc: 'Untuk yang ingin lebih dalam', m: 15000, y: 120000, items: ['Artikel investigasi dan eksklusif', 'Deep Dive terbatas', 'Timeline terbatas', 'Newsletter Pro', 'Tanya Cylen AI tanpa batas', 'Breaking news prioritas', 'Tanpa banner iklan'] },
  { id: 'elite', name: 'Elite', desc: 'Untuk pembaca serius', m: 35000, y: 300000, items: ['Semua fitur Pro', 'Deep Dive tanpa batas', 'Timeline tanpa batas', 'Newsletter Elite: rangkuman analisis mingguan', 'Akses lebih awal Deep Dive dan fitur baru', 'Usulkan topik Deep Dive', 'Badge Elite di profil dan komentar', 'Bantuan prioritas'] },
];
const FAQ = [
  { q: 'Apa itu artikel eksklusif?', a: 'Laporan mendalam dan analisis khusus pelanggan berbayar.' },
  { q: 'Apa itu Deep Dive?', a: 'Tulisan panjang yang mengupas satu isu sampai ke latar belakang dan dampaknya. Di Pro aksesnya terbatas, di Elite tanpa batas.' },
  { q: 'Apa itu Timeline?', a: 'Urutan perkembangan satu cerita dari awal sampai update terbaru, jadi kamu tidak ketinggalan konteks. Di Pro aksesnya terbatas, di Elite tanpa batas.' },
  { q: 'Apa bedanya Newsletter Pro dan Elite?', a: 'Newsletter Pro berisi berita pilihan sesuai topik yang kamu ikuti. Newsletter Elite menambah rangkuman analisis mingguan.' },
  { q: 'Apa itu Tanya Cylen AI?', a: 'Asisten di halaman artikel untuk bertanya soal isi berita yang sedang kamu baca.' },
  { q: 'Bagaimana cara mengusulkan topik Deep Dive?', a: 'Pelanggan Elite bisa mengirim usulan topik. Redaksi memilih mana yang diangkat, jadi tidak semua usulan ditulis.' },
  { q: 'Bisa ganti paket?', a: 'Bisa, kamu bisa naik atau turun paket kapan saja.' },
  { q: 'Bisa batal kapan saja?', a: 'Bisa. Akses tetap aktif sampai akhir periode yang sudah dibayar.' },
];
const rp = (n: number) => `Rp${n.toLocaleString('id-ID')}`;

const Subscribe: React.FC = () => {
  const [yearly, setYearly] = useState(false);
  const [picked, setPicked] = useState('pro');
  const [open, setOpen] = useState<number | null>(null);
  const [note, setNote] = useState(false);
  const me = useMe();
  const mine = me?.plan === 'pro' || me?.plan === 'elite' ? me.plan : 'free';
  const plan = PLANS.find(p => p.id === picked)!;
  const price = (p: typeof PLANS[number]) => (yearly ? p.y : p.m);
  const per = (p: typeof PLANS[number]) => (p.m === 0 ? 'selamanya' : yearly ? 'per tahun' : 'per bulan');
  const btn: React.CSSProperties = { fontFamily: UI.font, border: 'none', borderRadius: '999px', cursor: 'pointer' };

  return (
    <div className="tn-wide tn-subs" style={{ maxWidth: '560px', margin: '0 auto', padding: '20px 20px 40px', fontFamily: UI.font, color: UI.text }}>
      <div style={{ marginBottom: '14px' }}><BackPill /></div>
      <h1 style={{ fontSize: '24px', margin: '0 0 8px', lineHeight: 1.3 }}>Pilih paket bacamu</h1>
      <p style={{ fontSize: '14px', color: UI.textDim, lineHeight: 1.6, margin: '0 0 20px' }}>Baca lebih dalam, pahami lebih jauh.</p>

      <div style={{ display: 'flex', gap: '4px', padding: '4px', borderRadius: '999px', background: 'var(--surface)', marginBottom: '16px' }}>
        {[false, true].map(v => (
          <button key={String(v)} type="button" aria-pressed={yearly === v} onClick={() => setYearly(v)} style={{ ...btn, flex: 1, height: '40px', fontSize: '13px', background: yearly === v ? 'var(--text)' : 'transparent', color: yearly === v ? 'var(--bg)' : UI.textDim }}>
            {v ? 'Tahunan, lebih hemat' : 'Bulanan'}
          </button>
        ))}
      </div>

      <div className="tn-plans">
      {PLANS.map(p => (
        <button key={p.id} type="button" aria-pressed={picked === p.id} onClick={() => { setPicked(p.id); setNote(false); }}
          style={{ ...btn, display: 'block', width: '100%', textAlign: 'left', borderRadius: '24px', padding: '18px 20px', marginBottom: '10px', color: UI.text, background: picked === p.id ? 'var(--surface2)' : 'var(--surface)' }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
            <span>
              <span style={{ display: 'block', fontSize: '17px' }}>{p.name}</span>
              <span style={{ display: 'block', fontSize: '12px', color: UI.textMute, marginTop: '4px' }}>{p.desc}</span>
            </span>
            <span style={{ textAlign: 'right' }}>
              <span style={{ display: 'block', fontSize: '19px' }}>{rp(price(p))}</span>
              <span style={{ display: 'block', fontSize: '12px', color: UI.textMute, marginTop: '4px' }}>{per(p)}</span>
            </span>
          </span>
          <span style={{ display: 'block', marginTop: '12px' }}>
            {p.items.map(i => <span key={i} style={{ display: 'flex', gap: '8px', fontSize: '13px', color: UI.textDim, lineHeight: 1.9 }}><span aria-hidden="true">✓</span>{i}</span>)}
          </span>
        </button>
      ))}
      </div>

      <button type="button" disabled={plan.m === 0 || plan.id === mine} onClick={() => setNote(true)} style={{ ...btn, width: '100%', height: '50px', marginTop: '8px', fontSize: '14px', background: plan.m === 0 || plan.id === mine ? 'var(--surface)' : 'var(--text)', color: plan.m === 0 || plan.id === mine ? UI.textMute : 'var(--bg)' }}>
        {plan.id === mine ? 'Paket kamu saat ini' : plan.m === 0 ? 'Gratis selamanya' : `Langganan ${plan.name}, ${rp(price(plan))}`}
      </button>
      {note && <p role="status" style={{ fontSize: '13px', color: UI.textDim, textAlign: 'center', margin: '12px 0 0' }}>Pembayaran belum aktif. Segera hadir.</p>}

      <h2 style={{ fontSize: '17px', margin: '32px 0 12px' }}>Pertanyaan</h2>
      {FAQ.map((f, i) => (
        <button key={f.q} type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} style={{ ...btn, display: 'block', width: '100%', textAlign: 'left', borderRadius: '20px', padding: '16px 18px', marginBottom: '8px', background: 'var(--surface)', color: UI.text, fontSize: '14px' }}>
          {f.q}
          {open === i && <span style={{ display: 'block', fontSize: '13px', color: UI.textDim, lineHeight: 1.6, marginTop: '10px' }}>{f.a}</span>}
        </button>
      ))}
    </div>
  );
};

export default Subscribe;

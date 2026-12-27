import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Page, { card } from '../components/Page';
import CountryShape from '../components/CountryShape';
import { COUNTRIES } from '../countries';
import { UI, TX } from '../theme';

const fmt = (tz: string, opts: Intl.DateTimeFormatOptions, now: Date, locale = 'id-ID') => new Intl.DateTimeFormat(locale, { timeZone: tz, ...opts }).format(now);
const time = (tz: string, now: Date) => fmt(tz, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, now, 'en-GB');
// selisih terhadap WIB dalam menit
const offset = (tz: string, now: Date) => {
  const at = (z: string) => Date.parse(fmt(z, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, now, 'sv-SE').replace(' ', 'T') + 'Z');
  return Math.round((at(tz) - at('Asia/Jakarta')) / 60000);
};
const diffText = (m: number) => {
  if (!m) return 'Sama dengan WIB';
  const a = Math.abs(m), h = Math.floor(a / 60), r = a % 60;
  return `${h ? `${h} jam ` : ''}${r ? `${r} menit ` : ''}${m > 0 ? 'lebih cepat' : 'lebih lambat'}`;
};

const Clock: React.FC = () => {
  const navigate = useNavigate();
  const [now, setNow] = useState(() => new Date());
  const [q, setQ] = useState('');
  useEffect(() => { window.scrollTo(0, 0); const id = setInterval(() => setNow(new Date()), 5000); return () => clearInterval(id); }, []);
  const list = COUNTRIES.filter(c => c.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <Page title="Jam Dunia" desc="Waktu di berbagai negara. Ketuk kartu untuk membaca beritanya." width={720} wide>
      <div style={{ ...card, textAlign: 'center', padding: '26px 18px', marginBottom: 12, background: 'radial-gradient(120% 90% at 50% 0%, #1b2440, #05070d 75%)', color: '#fff' }}>
        <div style={{ fontSize: 13, color: '#b4b9c6' }}>Jakarta (WIB)</div>
        <div style={{ ...TX.num, fontSize: 56, lineHeight: 1.1, margin: '8px 0' }}>{time('Asia/Jakarta', now)}</div>
        <div style={{ fontSize: 13, color: '#b4b9c6' }}>{fmt('Asia/Jakarta', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, now)}</div>
      </div>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari negara..." aria-label="Cari negara"
        style={{ width: '100%', boxSizing: 'border-box', height: 46, padding: '0 20px', borderRadius: 999, border: 'none', outline: 'none', background: 'var(--surface)', color: UI.text, fontFamily: UI.font, fontSize: 16, marginBottom: 12 }} />
      {list.length === 0 && <p style={{ fontSize: 14, color: UI.textMute, textAlign: 'center' }}>Negara tidak ditemukan.</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 10 }}>
        {list.map(c => {
          const hour = Number(time(c.tz, now).slice(0, 2));
          const day = hour >= 6 && hour < 18;
          return (
            <button key={c.code} type="button" onClick={() => navigate(`/world/${c.code}`)}
              style={{ ...card, padding: 16, border: 'none', textAlign: 'left', cursor: 'pointer', fontFamily: UI.font, minWidth: 0, background: day ? 'linear-gradient(160deg,#bfe0ff,#f3f9ff)' : 'linear-gradient(160deg,#1a2244,#090b16)', color: day ? '#0b1730' : '#fff' }}>
              <span style={{ display: 'block', ['--text' as any]: day ? '#0b1730' : '#ffffff' }}><CountryShape code={c.code} height={40} /></span>
              <span style={{ display: 'block', fontSize: 14, marginTop: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</span>
              <span style={{ ...TX.num, display: 'block', fontSize: 30, lineHeight: 1.2, margin: '4px 0' }}>{time(c.tz, now)}</span>
              <span style={{ display: 'block', fontSize: 12, opacity: 0.8 }}>{day ? 'Siang' : 'Malam'}, {fmt(c.tz, { weekday: 'short', day: 'numeric', month: 'short' }, now)}</span>
              <span style={{ display: 'block', fontSize: 12, opacity: 0.8, marginTop: 4 }}>{diffText(offset(c.tz, now))}</span>
            </button>
          );
        })}
      </div>
    </Page>
  );
};

export default Clock;

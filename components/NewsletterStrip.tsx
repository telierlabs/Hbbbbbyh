import React from 'react';
import { useNavigate } from 'react-router-dom';
import { UI, TX } from '../theme';

// Newsletter berbentuk pil: gambar penuh, judul singkat di kiri bawah.
// `name` = nama lengkap (dipakai untuk aksesibilitas), `short` = judul singkat yang tampil di pil.
export const NEWSLETTERS = [
  { id: 'daily', name: 'Daily Digest', short: 'Harian', icon: '/92122ef670ec1bfdab57482955e6d05b.jpg' },
  { id: 'tech', name: 'Tech Pulse', short: 'AI & Tech', icon: '/104b2b613ca32b6bac89f7d2772061be.jpg' },
  { id: 'geo', name: 'Geopolitik Weekly', short: 'Geopolitik', icon: '/516535ef10bc1f6028b46929407ef2c2.jpg' },
  { id: 'market', name: 'Market Signal', short: 'Pasar', icon: '/cce58a930b8baef640e391c40f4c50e4.jpg' },
  { id: 'space', name: 'Deep Space', short: 'Antariksa', icon: '/d64b0fd6a66dfdc95b4095bff97c9aee.jpg' },
  { id: 'cyber', name: 'Cyber Intel', short: 'Siber', icon: '/a8eeb6ba34345dff2e345628f17fbae6.jpg' },
];

// `flush` = tanpa padding sendiri (dipakai di halaman yang sudah punya padding)
const NewsletterStrip: React.FC<{ flush?: boolean }> = ({ flush = true }) => {
  const navigate = useNavigate();
  return (
  <div style={{ marginBottom: flush ? '36px' : '28px' }}>
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '14px' }}>
      <span className="nl-sec" style={TX.sec}>Newsletter</span>
      <button type="button" onClick={() => navigate('/newsletter')} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--dim)', fontFamily: UI.font, fontSize: '13px', cursor: 'pointer', padding: '6px 0' }}>Lihat semua</button>
    </div>
    <div className="nl-row">
      {NEWSLETTERS.map(nl => (
        <div key={nl.id} className="nl-pill" onClick={() => navigate(`/newsletter/${nl.id}`)} role="button" tabIndex={0} aria-label={`Newsletter ${nl.name}`} title={nl.name}>
          <img src={nl.icon} alt="" loading="lazy" decoding="async" className="nl-img" />
          <span className="nl-shade" />
          <span className="nl-name">{nl.short}</span>
        </div>
      ))}
    </div>
    <style>{`
      .nl-row { display: flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory; -webkit-overflow-scrolling: touch; -ms-overflow-style: none; scrollbar-width: none; }
      .nl-row::-webkit-scrollbar { display: none; }
      .nl-pill { position: relative; flex: 0 0 auto; width: 164px; height: 48px; border-radius: 999px; overflow: hidden; border: none; background: var(--surface); cursor: pointer; scroll-snap-align: start; transition: border-color 0.2s; }
      .nl-pill:hover { border-color: var(--mute); }
      .nl-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
      .nl-shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.45) 60%, rgba(0,0,0,0.2) 100%); }
      .nl-name { position: absolute; left: 20px; bottom: 0; top: 0; right: 14px; display: flex; align-items: center; font-family: ${UI.font}; font-size: 13px; font-weight: 600; color: #fff; text-shadow: 0 1px 6px rgba(0,0,0,0.6); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    `}</style>
  </div>
  );
};

export default NewsletterStrip;

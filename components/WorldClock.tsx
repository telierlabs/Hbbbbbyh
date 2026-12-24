import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { COUNTRIES } from '../countries';
import { UI, TX } from '../theme';

// Jam & tanggal lokal sebuah zona waktu
const parts = (now: Date, tz: string) => {
  try {
    const t = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
    const d = new Intl.DateTimeFormat('id-ID', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short' }).format(now);
    const hour = parseInt(t.slice(0, 2), 10) % 24;
    return { t, d, day: hour >= 6 && hour < 18 };
  } catch {
    return { t: '--:--', d: '', day: true };
  }
};

// Section "World Clock" di Home: baris tile yang digeser ke samping, tanpa kartu pembungkus
const WorldClock: React.FC = () => {
  const navigate = useNavigate();
  const [now, setNow] = useState(() => new Date());

  // Update tiap 15 detik (cukup, karena yang tampil cuma jam:menit)
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  return (
    <div style={{ background: 'var(--bg)', paddingTop: '24px', paddingBottom: '24px', borderBottom: '1px solid var(--line)' }}>
      <div className="tn-container" style={{ padding: '0 20px 12px' }}>
        <span className="tn-sec-header" style={TX.sec}>World Clock</span>
      </div>
      <div className="tn-container">
        <div className="wc-row" style={{ display: 'flex', gap: '10px', padding: '0 20px', overflowX: 'auto', scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch', msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
          {COUNTRIES.map(c => {
            const p = parts(now, c.tz);
            return (
              <button
                key={c.code}
                type="button"
                className="wc-tile"
                onClick={() => navigate(`/world/${c.code}`)}
                style={{ flexShrink: 0, scrollSnapAlign: 'start', width: '168px', textAlign: 'left', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: '12px', padding: '16px 14px', cursor: 'pointer', transition: 'border-color 0.2s' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--line)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--line)')}
              >
                <span style={{ ...TX.title, display: 'block', fontSize: '15px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '10px' }}>{c.name}</span>
                <span style={{ ...TX.num, display: 'block', fontSize: '30px', lineHeight: 1, color: UI.text, marginBottom: '10px' }}>{p.t}</span>
                <span style={{ ...TX.meta, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: p.day ? '#3dff8b' : '#6a6a6a', flexShrink: 0 }} />
                  {p.d}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <style>{`
        @media (min-width: 900px) {
          .wc-row { display: grid !important; grid-template-columns: repeat(8, 1fr); overflow: visible !important; }
          .wc-tile { width: 100% !important; }
        }
      `}</style>
    </div>
  );
};

export default WorldClock;

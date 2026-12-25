import React, { useEffect, useState } from 'react';
import { NEWSLETTERS } from '../components/NewsletterStrip';
import { UI } from '../theme';

const DESC: Record<string, string> = {
  daily: 'Ringkasan berita penting setiap pagi.',
  tech: 'Perkembangan AI dan teknologi.',
  geo: 'Peta kekuatan dunia tiap minggu.',
  market: 'Sinyal pasar dan ekonomi.',
  space: 'Kabar sains dan antariksa.',
  cyber: 'Keamanan siber dan ancaman digital.',
};
const KEY = 'tn_newsletters';
const read = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

const Newsletter: React.FC = () => {
  const [on, setOn] = useState<string[]>(read);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(on)); } catch { /* abaikan */ } }, [on]);
  const toggle = (id: string) => setOn(v => (v.includes(id) ? v.filter(x => x !== id) : [...v, id]));

  return (
    <div style={{ maxWidth: '560px', margin: '0 auto', padding: '20px 20px 40px', fontFamily: UI.font, color: UI.text }}>
      <h1 style={{ fontSize: '24px', margin: '0 0 8px' }}>Newsletter</h1>
      <p style={{ fontSize: '14px', color: UI.textDim, lineHeight: 1.6, margin: '0 0 20px' }}>Pilih topik yang mau kamu ikuti.</p>
      {NEWSLETTERS.map(n => {
        const active = on.includes(n.id);
        return (
          <div key={n.id} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '10px 12px 10px 10px', marginBottom: '10px', borderRadius: '999px', background: 'var(--surface)' }}>
            <img src={n.icon} alt="" loading="lazy" decoding="async" style={{ width: '52px', height: '52px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '14px' }}>{n.name}</div>
              <div style={{ fontSize: '12px', color: UI.textMute, lineHeight: 1.5, marginTop: '2px' }}>{DESC[n.id]}</div>
            </div>
            <button type="button" aria-pressed={active} onClick={() => toggle(n.id)} style={{ fontFamily: UI.font, flexShrink: 0, height: '36px', padding: '0 14px', border: 'none', borderRadius: '999px', fontSize: '12px', cursor: 'pointer', background: active ? 'var(--surface2)' : 'var(--text)', color: active ? UI.text : 'var(--bg)' }}>
              {active ? 'Diikuti' : 'Ikuti'}
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default Newsletter;

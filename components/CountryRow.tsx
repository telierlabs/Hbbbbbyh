import React from 'react';
import { useNavigate } from 'react-router-dom';
import { COUNTRIES } from '../countries';
import CountryShape from './CountryShape';
import { UI, TX } from '../theme';

// Pilih negara: kartu bergambar peta, digeser ke samping.
const CountryRow: React.FC<{ counts: Record<string, number>; skip?: string; title?: string }> = ({ counts, skip, title = 'Pilih Negara' }) => {
  const navigate = useNavigate();
  const list = COUNTRIES.filter(c => c.code !== skip).sort((a, b) => (counts[b.code] || 0) - (counts[a.code] || 0));
  return (
    <div style={{ margin: '32px 0', fontFamily: UI.font }}>
      <div style={{ marginBottom: '14px' }}><span style={TX.sec}>{title}</span></div>
      <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', scrollSnapType: 'x proximity' }}>
        {list.map(c => (
          <button key={c.code} type="button" onClick={() => navigate(`/world/${c.code}`, { replace: !!skip })}
            style={{ flex: '0 0 148px', scrollSnapAlign: 'start', textAlign: 'left', border: 'none', borderRadius: '24px', background: 'var(--surface)', padding: '16px', cursor: 'pointer', fontFamily: UI.font }}>
            <CountryShape code={c.code} />
            <span style={{ display: 'block', fontSize: '14px', color: UI.text, marginTop: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</span>
            <span style={{ display: 'block', fontSize: '12px', color: UI.textMute, marginTop: '4px' }}>{counts[c.code] ? `${counts[c.code]} berita` : 'Belum ada berita'}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default CountryRow;

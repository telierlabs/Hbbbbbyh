import BackPill from '../components/BackPill';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { NewsArticle } from '../types';
import { getTimelines } from '../timeline';
import { UI } from '../theme';

// Daftar semua News Timeline
const Timelines: React.FC<{ articles: NewsArticle[] }> = ({ articles }) => {
  const navigate = useNavigate();
  const list = getTimelines(articles);
  return (
    <div className="tn-wide" style={{ maxWidth: '720px', margin: '0 auto', padding: '20px 20px 40px', fontFamily: UI.font, color: UI.text }}>
      <div style={{ marginBottom: '14px' }}><BackPill /></div>
      <h1 style={{ fontSize: '24px', margin: '0 0 8px' }}>Timeline</h1>
      <p style={{ fontSize: '14px', color: UI.textDim, lineHeight: 1.6, margin: '0 0 20px' }}>Ikuti perkembangan sebuah cerita dari awal.</p>
      {list.length === 0 && <p style={{ fontSize: '14px', color: UI.textMute }}>Belum ada timeline.</p>}
      <div className="tn-grid3">
      {list.map(t => (
        <div key={t.id} role="link" tabIndex={0} onClick={() => navigate(`/timeline/${t.id}`)} onKeyDown={e => { if (e.key === 'Enter') navigate(`/timeline/${t.id}`); }} style={{ background: 'var(--surface)', borderRadius: '24px', overflow: 'hidden', marginBottom: '12px', cursor: 'pointer' }}>
          {t.cover && <img src={t.cover} alt="" loading="lazy" referrerPolicy="no-referrer" style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' }} />}
          <div style={{ padding: '14px 16px 16px' }}>
            <div style={{ fontSize: '16px', lineHeight: 1.4 }}>{t.title}</div>
            <div style={{ fontSize: '12px', color: UI.textMute, marginTop: '6px' }}>{t.items.length} update</div>
          </div>
        </div>
      ))}
      </div>
    </div>
  );
};

export default Timelines;

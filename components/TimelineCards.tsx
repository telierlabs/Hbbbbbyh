import React from 'react';
import { useNavigate } from 'react-router-dom';
import { NewsArticle } from '../types';
import { getTimelines, dayLabel } from '../timeline';
import { UI, TX } from '../theme';

// Kartu News Timeline: sengaja beda dari kartu berita (judul di atas foto + 3 update terakhir).
// Semua timeline tampil, yang terakhir diperbarui di depan. Kalau belum ada, section ini hilang.
const TimelineCards: React.FC<{ articles: NewsArticle[]; excludeId?: string; title?: string; inline?: boolean }> = ({ articles, excludeId, title = 'News Timeline', inline = false }) => {
  const navigate = useNavigate();
  const list = getTimelines(articles).filter(t => t.id !== excludeId).slice(0, 6);
  if (list.length === 0) return null;
  const pad = inline ? '0px' : '20px'; // inline = dipakai di halaman yang sudah punya padding
  const font = { fontFamily: UI.font };

  return (
    <div style={inline ? { marginBottom: '36px' } : { background: 'var(--bg)', paddingTop: '24px', paddingBottom: '24px' }}>
      <div className="tn-container" style={{ padding: `0 ${pad} 14px`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="tn-sec-header" style={TX.sec}>{title}</span>
        <button type="button" onClick={() => navigate('/timeline')} style={{ ...TX.action, background: 'none', border: 'none', padding: '6px 0', cursor: 'pointer' }}>Lihat semua</button>
      </div>
      <div className="tn-container">
        <div className="tn-story-row" style={{ display: 'flex', gap: '12px', padding: `0 ${pad}`, scrollPadding: `0 ${pad}`, overflowX: 'auto', scrollSnapType: 'x mandatory', scrollbarWidth: 'none' }}>
          {list.map(tl => {
            const live = Date.now() - new Date(tl.lastAt).getTime() < 6 * 3600 * 1000;
            const recent = tl.items.slice(-3).reverse();
            return (
              <div key={tl.id} className="tn-story-card" onClick={() => navigate(`/timeline/${tl.id}`)}
                style={{ ...font, flex: list.length === 1 ? '0 0 100%' : '0 0 min(86%, 360px)', minWidth: 0, scrollSnapAlign: 'start', background: 'var(--surface)', borderRadius: '28px', overflow: 'hidden', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}>
                <div style={{ position: 'relative', aspectRatio: '4 / 3', background: 'var(--surface2)' }}>
                  {tl.cover && <img src={tl.cover} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.1) 70%)' }} />
                  <span style={{ position: 'absolute', top: '12px', left: '12px', display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', color: '#fff', background: 'rgba(0,0,0,0.65)', padding: '6px 12px', borderRadius: '999px' }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#3dff8b' }} />
                    {live ? 'Live, ' : ''}{tl.items.length} update
                  </span>
                  <div style={{ position: 'absolute', left: '16px', right: '16px', bottom: '14px', fontSize: '20px', lineHeight: 1.3, color: '#fff' }}>{tl.title}</div>
                </div>
                <div style={{ padding: '14px 14px 16px', display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
                  {recent.map(it => (
                    <div key={it.key} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ flexShrink: 0, width: '62px', textAlign: 'center', fontSize: '11px', lineHeight: 1.3, color: 'var(--text)', background: 'var(--surface2)', borderRadius: '999px', padding: '7px 4px' }}>{dayLabel(it.at).replace(/ \d{4}$/, '')}</span>
                      <span style={{ fontSize: '13px', lineHeight: 1.45, color: UI.textDim, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{it.title}</span>
                    </div>
                  ))}
                  <span style={{ marginTop: 'auto', textAlign: 'center', fontSize: '13px', background: 'var(--text)', color: 'var(--bg)', borderRadius: '999px', padding: '11px 18px' }}>Buka lini masa</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TimelineCards;

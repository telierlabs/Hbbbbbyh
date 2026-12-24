import React from 'react';
import { useNavigate } from 'react-router-dom';
import { NewsArticle } from '../types';
import { getActiveTimelines, formatClock, dayLabel } from '../timeline';
import { UI, TX } from '../theme';

// Baris kartu "Sedang Berkembang" di Home. Satu kartu = satu News Timeline (digeser ke samping).
// Hanya timeline yang diperbarui dalam 48 jam terakhir yang tampil; kalau tidak ada, section ini hilang.
const TimelineCards: React.FC<{ articles: NewsArticle[]; excludeId?: string; title?: string; hours?: number; inline?: boolean }> = ({ articles, excludeId, title = 'Sedang Berkembang', hours = 48, inline = false }) => {
  const navigate = useNavigate();
  const active = getActiveTimelines(articles, hours).filter(t => t.id !== excludeId);
  if (active.length === 0) return null;
  const pad = inline ? '0' : '20px'; // inline = dipakai di dalam halaman yang sudah punya padding sendiri

  return (
    <div style={inline ? { marginBottom: '36px' } : { background: 'var(--bg)', paddingTop: '24px', paddingBottom: '24px', borderBottom: '1px solid var(--line)' }}>
      <div className="tn-container" style={{ padding: `0 ${pad} 12px` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="tn-sec-header" style={TX.sec}>{title}</span>
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#3dff8b', animation: 'tn-pulse 2s ease-in-out infinite' }} />
        </div>
      </div>
      <div className="tn-container">
        <div className="tn-story-row" style={{ display: 'flex', gap: '10px', padding: `0 ${pad}`, overflowX: 'auto', scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch', msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
          {active.map(tl => {
            const last = tl.items[tl.items.length - 1];
            const live = Date.now() - new Date(tl.lastAt).getTime() < 6 * 3600 * 1000;
            const when = dayLabel(tl.lastAt) === 'Hari ini' ? formatClock(tl.lastAt) : dayLabel(tl.lastAt);
            return (
              <div
                key={tl.id}
                className="tn-story-card"
                onClick={() => navigate(`/timeline/${tl.id}`)}
                style={{ flexShrink: 0, scrollSnapAlign: 'start', width: '280px', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: '12px', overflow: 'hidden', cursor: 'pointer', transition: 'border-color 0.2s', display: 'flex', flexDirection: 'column' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--line)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--line)')}
              >
                <div style={{ position: 'relative', aspectRatio: '16/10', background: 'var(--surface)' }}>
                  {tl.cover && <img src={tl.cover} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
                  <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.25)', pointerEvents: 'none' }} />
                  <span style={{ ...TX.tag, position: 'absolute', top: '10px', left: '10px', display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(0,0,0,0.7)', border: '1px solid rgba(255,255,255,0.3)', padding: '4px 10px', borderRadius: '6px' }}>
                    {live && <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#3dff8b', animation: 'tn-pulse 2s ease-in-out infinite' }} />}
                    {live ? 'Live · ' : ''}{tl.items.length} update
                  </span>
                </div>
                <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                  <div style={{ ...TX.title, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{tl.title}</div>
                  <div style={{ ...TX.desc, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    <span style={{ ...TX.num, color: UI.text, marginRight: '6px' }}>{when}</span>{last.title}
                  </div>
                  <span style={{ ...TX.action, color: UI.text, marginTop: 'auto' }}>Buka lini masa →</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <style>{`
        @media (min-width: 900px) {
          .tn-story-row { display: grid !important; grid-template-columns: repeat(3, 1fr) !important; gap: 14px !important; overflow: visible !important; }
          .tn-story-card { width: 100% !important; }
        }
      `}</style>
    </div>
  );
};

export default TimelineCards;

import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NewsArticle } from '../types';
import { getTimelines, dayLabel, Timeline } from '../timeline';
import { UI, TX } from '../theme';

// Satu kartu = satu cerita. Geser foto (atau daftarnya) ke kiri/kanan: foto dan judul ganti ke update lain.
const Card: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const navigate = useNavigate();
  const items = [...tl.items].reverse(); // terbaru dulu
  const [active, setActive] = useState(0);
  const slider = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);

  const go = (i: number) => {
    const n = Math.max(0, Math.min(items.length - 1, i));
    setActive(n);
    slider.current?.scrollTo({ left: n * slider.current.clientWidth, behavior: 'smooth' });
  };
  const start = Math.max(0, Math.min(active - 1, items.length - 3));
  const shown = items.slice(start, start + 3);

  return (
    <div style={{ background: 'var(--surface)', borderRadius: '28px', overflow: 'hidden', fontFamily: UI.font }}>
      <div style={{ position: 'relative' }}>
        <div ref={slider} onScroll={e => { const el = e.currentTarget; const n = Math.round(el.scrollLeft / (el.clientWidth || 1)); if (n !== active) setActive(n); }}
          style={{ display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory', overscrollBehaviorX: 'contain' }}>
          {items.map(it => (
            <div key={it.key} onClick={() => navigate(`/news/${it.articleId}`)} style={{ flex: '0 0 100%', scrollSnapAlign: 'start', scrollSnapStop: 'always', position: 'relative', aspectRatio: '4 / 3', background: 'var(--surface2)', cursor: 'pointer' }}>
              {it.imageUrl && <img src={it.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.05) 65%)' }} />
              <div style={{ position: 'absolute', left: '16px', right: '16px', bottom: '14px', fontSize: '19px', lineHeight: 1.35, color: '#fff', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{it.title}</div>
            </div>
          ))}
        </div>
        <span style={{ position: 'absolute', top: '12px', left: '12px', fontSize: '12px', color: '#fff', background: 'rgba(0,0,0,0.65)', padding: '6px 12px', borderRadius: '999px', pointerEvents: 'none' }}>
          {items.length > 1 ? `Update ${items.length - active} dari ${items.length}` : '1 update'}
        </span>
      </div>

      <div style={{ padding: '14px 14px 16px' }}>
        <div style={{ position: 'relative' }}
          onTouchStart={e => { touch.current = e.touches[0].clientX; }}
          onTouchEnd={e => { if (touch.current === null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1)); }}>
          {shown.length > 1 && <div aria-hidden="true" style={{ position: 'absolute', left: '30px', top: '24px', bottom: '24px', width: '2px', background: 'var(--mute)', opacity: 0.45 }} />}
          {shown.map((it, i) => {
            const on = start + i === active;
            return (
              <div key={it.key} role="button" tabIndex={0} onClick={() => (on ? navigate(`/news/${it.articleId}`) : go(start + i))} onKeyDown={e => { if (e.key === 'Enter') go(start + i); }}
                style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '12px', minHeight: '54px', padding: '4px 0', cursor: 'pointer' }}>
                <span style={{ flexShrink: 0, width: '62px', textAlign: 'center', fontSize: '11px', lineHeight: 1.3, color: on ? 'var(--bg)' : 'var(--text)', background: on ? 'var(--text)' : 'var(--surface2)', borderRadius: '999px', padding: '8px 4px' }}>{dayLabel(it.at).replace(/ \d{4}$/, '')}</span>
                <span style={{ fontSize: '13px', lineHeight: 1.45, color: on ? UI.text : UI.textMute, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{it.title}</span>
              </div>
            );
          })}
        </div>
        <button type="button" onClick={() => navigate(`/timeline/${tl.id}`)} style={{ display: 'block', width: '100%', marginTop: '10px', fontFamily: UI.font, fontSize: '13px', background: 'var(--text)', color: 'var(--bg)', border: 'none', borderRadius: '999px', padding: '13px 18px', cursor: 'pointer' }}>Buka lini masa</button>
      </div>
    </div>
  );
};

const TimelineCards: React.FC<{ articles: NewsArticle[]; excludeId?: string; title?: string; inline?: boolean }> = ({ articles, excludeId, title = 'News Timeline', inline = false }) => {
  const navigate = useNavigate();
  const list = getTimelines(articles).filter(t => t.id !== excludeId).slice(0, 3);
  if (list.length === 0) return null;
  const pad = inline ? '0px' : '20px'; // inline = dipakai di halaman yang sudah punya padding

  return (
    <div style={inline ? { marginBottom: '36px' } : { background: 'var(--bg)', paddingTop: '24px', paddingBottom: '24px' }}>
      <div className="tn-container" style={{ padding: `0 ${pad} 14px`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="tn-sec-header" style={TX.sec}>{title}</span>
        <button type="button" onClick={() => navigate('/timeline')} style={{ ...TX.action, background: 'none', border: 'none', padding: '6px 0', cursor: 'pointer' }}>Lihat semua</button>
      </div>
      <div className="tn-container">
        <div className="tn-tl-list" style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: `0 ${pad}` }}>
          {list.map(tl => <Card key={tl.id} tl={tl} />)}
        </div>
      </div>
    </div>
  );
};

export default TimelineCards;

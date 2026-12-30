import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NewsArticle } from '../types';
import { getTimelines, dayLabel, Timeline } from '../timeline';
import { UI, TX } from '../theme';

// Satu kartu = satu cerita. Geser daftar teksnya ke atas/bawah (satu geseran = satu berita): foto dan judul kartu ikut ganti.
const ROW = 64;
const Card: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const navigate = useNavigate();
  const items = [...tl.items].reverse(); // terbaru di atas: geser ke atas = berita sebelumnya
  const [active, setActive] = useState(0);
  const touch = useRef<number | null>(null);
  const last = items.length - 1;
  const current = items[Math.min(active, last)];
  const many = items.length > 1;
  const go = (i: number) => setActive(Math.max(0, Math.min(last, i)));
  const start = Math.max(0, Math.min(active, items.length - 2)); // selalu dua baris terlihat
  // di ujung daftar, arah yang sudah mentok diteruskan ke halaman supaya tetap bisa di-scroll
  const action = !many ? 'auto' : active === 0 ? 'pan-up' : active === last ? 'pan-down' : 'none';

  return (
    <div className="tn-tl-card" style={{ background: 'var(--surface)', borderRadius: '28px', overflow: 'hidden', fontFamily: UI.font }}>
      <div className="tn-tl-photo" onClick={() => navigate(`/news/${current.articleId}`)} style={{ position: 'relative', aspectRatio: '4 / 3', background: 'var(--surface2)', cursor: 'pointer' }}>
        {items.map((it, i) => it.imageUrl && (
          <img key={it.key} src={it.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: i === active ? 1 : 0, transition: 'opacity .28s ease' }} />
        ))}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.05) 65%)' }} />
        <div style={{ position: 'absolute', left: '16px', right: '16px', bottom: '14px', fontSize: '19px', lineHeight: 1.35, color: '#fff', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{current.title}</div>
        <span style={{ position: 'absolute', top: '12px', left: '12px', fontSize: '12px', color: '#fff', background: 'rgba(0,0,0,0.65)', padding: '6px 12px', borderRadius: '999px' }}>
          {many ? `Update ${items.length - active} dari ${items.length}` : '1 update'}
        </span>
      </div>

      <div className="tn-tl-body" style={{ padding: '10px 14px 16px' }}>
        <div
          onTouchStart={e => { touch.current = e.touches[0].clientY; }}
          onTouchCancel={() => { touch.current = null; }}
          onTouchEnd={e => { if (touch.current === null) return; const dy = e.changedTouches[0].clientY - touch.current; touch.current = null; if (Math.abs(dy) > 28) go(active + (dy < 0 ? 1 : -1)); }}
          onWheel={e => { if (Math.abs(e.deltaY) > 20) go(active + (e.deltaY > 0 ? 1 : -1)); }}
          style={{ height: many ? ROW * 2 : ROW, overflow: 'hidden', touchAction: action }}>
          <div style={{ position: 'relative', transform: `translateY(${-start * ROW}px)`, transition: 'transform .28s ease' }}>
            {many && <div aria-hidden="true" style={{ position: 'absolute', left: '30px', top: ROW / 2, height: last * ROW, width: '2px', background: 'var(--mute)', opacity: 0.45 }} />}
            {items.map((it, i) => {
              const on = i === active;
              return (
                <div key={it.key} role="button" tabIndex={0} onClick={() => (on ? navigate(`/news/${it.articleId}`) : go(i))} onKeyDown={e => { if (e.key === 'Enter') go(i); }}
                  style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '12px', height: ROW, cursor: 'pointer' }}>
                  <span style={{ flexShrink: 0, width: '62px', textAlign: 'center', fontSize: '11px', lineHeight: 1.3, color: on ? 'var(--bg)' : 'var(--text)', background: on ? 'var(--text)' : 'var(--surface2)', borderRadius: '999px', padding: '8px 4px' }}>{dayLabel(it.at).replace(/ \d{4}$/, '')}</span>
                  <span style={{ fontSize: '13px', lineHeight: 1.45, color: on ? UI.text : UI.textMute, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{it.title}</span>
                </div>
              );
            })}
          </div>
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

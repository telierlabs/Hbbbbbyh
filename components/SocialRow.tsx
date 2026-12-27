import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { fetchByType } from '../services/productService';
import { CARD_WIDTH, SocialInfo, SocialPost, parseSocial } from '../services/social';
import { TX, UI } from '../theme';

type Item = SocialPost & { info: SocialInfo };

const Player: React.FC<{ item: Item; onClose: () => void }> = ({ item, onClose }) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
  }, [onClose]);
  const ratio = item.ratio || item.info.ratio;
  const wide = ratio === '16:9';
  const pill: React.CSSProperties = { fontFamily: UI.font, height: 42, padding: '0 20px', borderRadius: 999, border: 'none', fontSize: 13, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', textDecoration: 'none' };
  return createPortal(
    <div role="dialog" aria-label={item.title || item.info.platform} onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.92)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 14 }}>
      <div onClick={e => e.stopPropagation()} style={{ width: wide ? 'min(100%, 880px)' : 'min(100%, 400px)', height: wide ? 'auto' : 'min(78vh, 720px)', aspectRatio: wide ? '16 / 9' : undefined, borderRadius: 20, overflow: 'hidden', background: item.info.platform === 'Instagram' ? '#fff' : '#000' }}>
        <iframe src={item.info.embed} title={item.title || item.info.platform} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen style={{ width: '100%', height: '100%', border: 0 }} />
      </div>
      <div onClick={e => e.stopPropagation()} style={{ display: 'flex', gap: 8 }}>
        <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ ...pill, background: 'rgba(255,255,255,0.14)', color: '#fff' }}>Buka di {item.info.platform}</a>
        <button type="button" onClick={onClose} style={{ ...pill, background: '#fff', color: '#111' }}>Tutup</button>
      </div>
    </div>,
    document.getElementById('root') || document.body,
  );
};

// Kartu konten media sosial Telier. Hilang sendiri kalau admin belum mengisi.
const SocialRow: React.FC = () => {
  const [items, setItems] = useState<Item[]>([]);
  const [open, setOpen] = useState<Item | null>(null);
  useEffect(() => {
    let alive = true;
    fetchByType('social').then(list => {
      if (!alive) return;
      setItems((list as SocialPost[]).map(p => ({ ...p, info: parseSocial(p.url) as SocialInfo })).filter(p => p.info).slice(0, 12));
    });
    return () => { alive = false; };
  }, []);
  if (!items.length) return null;

  return (
    <div style={{ background: 'var(--bg)', padding: '8px 0 24px', fontFamily: UI.font }}>
      <div className="tn-container" style={{ padding: '0 20px 14px' }}><span style={TX.sec}>Dari media sosial</span></div>
      <div className="tn-container">
        <div className="tn-social" style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '0 20px', overflowX: 'auto', scrollSnapType: 'x proximity', scrollPadding: '0 20px' }}>
          {items.map(p => {
            const ratio = p.ratio || p.info.ratio;
            const img = p.thumb || p.info.thumb;
            return (
              <button key={p.id} type="button" onClick={() => (p.info.embed ? setOpen(p) : window.open(p.url, '_blank', 'noopener,noreferrer'))}
                style={{ flex: '0 0 auto', width: `calc(${CARD_WIDTH[ratio]}px * var(--social-scale, 1))`, maxWidth: '82vw', scrollSnapAlign: 'start', border: 'none', background: 'none', padding: 0, textAlign: 'left', cursor: 'pointer', fontFamily: UI.font, color: UI.text }}>
                <span style={{ display: 'block', position: 'relative', width: '100%', aspectRatio: ratio.replace(':', ' / '), borderRadius: 20, overflow: 'hidden', background: 'linear-gradient(150deg,#2b2f3a,#0d0d10)' }}>
                  {img && <img src={img} alt="" loading="lazy" referrerPolicy="no-referrer" onError={e => { e.currentTarget.style.display = 'none'; }} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
                  <span style={{ position: 'absolute', left: 8, top: 8, padding: '4px 10px', borderRadius: 999, background: 'rgba(0,0,0,0.65)', color: '#fff', fontSize: 11 }}>{p.info.platform}</span>
                  {p.info.video && (
                    <span aria-hidden="true" style={{ position: 'absolute', right: 8, bottom: 8, width: 32, height: 32, borderRadius: '50%', background: 'rgba(255,255,255,0.92)', color: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                    </span>
                  )}
                </span>
                {p.title && <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: 13, lineHeight: 1.45, marginTop: 8 }}>{p.title}</span>}
              </button>
            );
          })}
        </div>
      </div>
      {open && <Player item={open} onClose={() => setOpen(null)} />}
    </div>
  );
};

export default SocialRow;

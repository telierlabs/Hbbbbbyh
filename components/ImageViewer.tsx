import React, { useEffect, useRef, useState } from 'react';

export interface MediaItem {
  type: 'image' | 'video';
  url: string;
  caption?: string;
}

interface ImageViewerProps {
  items: MediaItem[];
  startIndex?: number;
  onClose: () => void;
}

const ImageViewer: React.FC<ImageViewerProps> = ({ items, startIndex = 0, onClose }) => {
  const [idx, setIdx] = useState(startIndex);
  // Zoom hanya dengan cubit dua jari (tanpa ikon zoom, tanpa ketuk). Saat diperbesar, satu jari menggeser foto.
  const [z, setZ] = useState({ s: 1, x: 0, y: 0 });
  const zoomed = z.s > 1.01;
  const pinch = useRef({ d: 0, s: 1, px: 0, py: 0, x: 0, y: 0, multi: false });
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);

  const current = items[idx];
  const [saving, setSaving] = useState(false);

  // Tombol back HP menutup foto, bukan pindah halaman
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!window.history.state?.tnViewer) window.history.pushState({ ...window.history.state, tnViewer: true }, '');
    const pop = () => closeRef.current();
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);
  const close = () => window.history.back();

  const download = async () => {
    if (saving) return; setSaving(true);
    try {
      const res = await fetch(current.url, { referrerPolicy: 'no-referrer' });
      if (!res.ok) throw new Error('gagal');
      const blob = await res.blob();
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const ext = (blob.type.split('/')[1] || (current.type === 'video' ? 'mp4' : 'jpg')).replace('jpeg', 'jpg');
      link.href = href; link.download = `teliernews-${Date.now()}.${ext}`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 4000);
    } catch {
      // server gambar menolak diunduh langsung: buka file aslinya, simpan dari sana
      window.open(current.url, '_blank', 'noopener');
    } finally { setSaving(false); }
  };

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [idx]);

  const reset = () => setZ({ s: 1, x: 0, y: 0 });
  const dist = (t: React.TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const onStart = (e: React.TouchEvent) => {
    const p = pinch.current, t = e.touches[0];
    if (e.touches.length === 1) { p.multi = false; touchStartX.current = t.clientX; touchStartY.current = t.clientY; }
    if (current.type !== 'image') return;
    if (e.touches.length === 2) { p.multi = true; p.d = dist(e.touches); p.s = z.s; }
    p.px = t.clientX; p.py = t.clientY; p.x = z.x; p.y = z.y;
  };
  const onMove = (e: React.TouchEvent) => {
    if (current.type !== 'image') return;
    const p = pinch.current, t = e.touches[0];
    const limit = (v: number, s: number, size: number) => Math.max(-size * (s - 1) / 2, Math.min(size * (s - 1) / 2, v));
    const w = e.currentTarget.clientWidth, h = e.currentTarget.clientHeight;
    if (e.touches.length === 2 && p.d) {
      const s = Math.max(1, Math.min(5, p.s * dist(e.touches) / p.d));
      setZ(o => ({ s, x: limit(o.x, s, w), y: limit(o.y, s, h) }));
    } else if (zoomed) {
      const dx = t.clientX - p.px, dy = t.clientY - p.py;
      setZ(o => ({ s: o.s, x: limit(p.x + dx, o.s, w), y: limit(p.y + dy, o.s, h) }));
    }
  };
  const onEnd = (e: React.TouchEvent) => {
    const p = pinch.current;
    if (e.touches.length === 1) { p.px = e.touches[0].clientX; p.py = e.touches[0].clientY; p.x = z.x; p.y = z.y; return; }
    if (p.multi || zoomed) { if (z.s <= 1.01) reset(); return; }
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    if (Math.abs(dx) > 50 && Math.abs(dy) < 80) go(dx < 0 ? 1 : -1);
    else if (dy > 100 && Math.abs(dx) < 50) close();
  };

  const go = (dir: number) => {
    reset();
    setIdx(prev => Math.max(0, Math.min(items.length - 1, prev + dir)));
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(0,0,0,0.97)',
        display: 'flex', flexDirection: 'column',
        animation: 'iv-in 0.2s ease',
      }}
      onClick={e => { e.stopPropagation(); if (!zoomed) close(); }}
    >
      <style>{`
        @keyframes iv-in { from{opacity:0} to{opacity:1} }
        @keyframes iv-img { from{transform:scale(0.95);opacity:0} to{transform:scale(1);opacity:1} }
      `}</style>

      {/* TOP BAR */}
      <div
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', flexShrink: 0, zIndex: 2 }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {items.length > 1 && (
            <span style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '10px', color: 'rgba(255,255,255,0.4)', letterSpacing: '0.15em' }}>
              {idx + 1} / {items.length}
            </span>
          )}
          {current.caption && (
            <span style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '10px', color: 'rgba(255,255,255,0.35)', letterSpacing: '0.1em', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {current.caption}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button type="button" aria-label="Unduh" onClick={download}
            style={{ height: '36px', padding: '0 16px', borderRadius: '999px', background: '#fff', border: 'none', color: '#111', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontFamily: "'Montserrat', sans-serif" }}>
            <svg width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>
            {saving ? 'Mengunduh' : 'Unduh'}
          </button>
          <button
            aria-label="Tutup" onClick={close}
            style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
      </div>

      {/* MEDIA */}
      <div
        style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative', touchAction: 'none' }}
        onClick={e => e.stopPropagation()}
        onTouchStart={onStart}
        onTouchMove={onMove}
        onTouchEnd={onEnd}
      >
        {current.type === 'image' ? (
          <img
            key={idx}
            src={current.url}
            alt={current.caption || ''}
            referrerPolicy="no-referrer"
            draggable={false}
            style={{
              maxWidth: '100%', maxHeight: '100%',
              objectFit: 'contain',
              transform: `translate(${z.x}px, ${z.y}px) scale(${z.s})`,
              userSelect: 'none',
            }}
          />
        ) : (
          <video
            key={idx}
            src={current.url}
            controls
            autoPlay
            style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: '8px', animation: 'iv-img 0.2s ease' }}
            onClick={e => e.stopPropagation()}
          />
        )}
      </div>

      {/* NAV ARROWS */}
      {items.length > 1 && (
        <>
          {idx > 0 && (
            <button
              onClick={e => { e.stopPropagation(); go(-1); }}
              style={{ position: 'absolute', top: '50%', left: '12px', transform: 'translateY(-50%)', width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10 }}
            >
              <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
            </button>
          )}
          {idx < items.length - 1 && (
            <button
              onClick={e => { e.stopPropagation(); go(1); }}
              style={{ position: 'absolute', top: '50%', right: '12px', transform: 'translateY(-50%)', width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10 }}
            >
              <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
            </button>
          )}
        </>
      )}

      {/* DOTS */}
      {items.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '5px', padding: '14px 0', flexShrink: 0 }} onClick={e => e.stopPropagation()}>
          {items.map((_, i) => (
            <div key={i} onClick={() => { setIdx(i); reset(); }}
              style={{ width: i === idx ? '16px' : '5px', height: '5px', borderRadius: i === idx ? '3px' : '50%', background: i === idx ? '#fff' : 'rgba(255,255,255,0.2)', transition: 'all 0.2s', cursor: 'pointer' }} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageViewer;

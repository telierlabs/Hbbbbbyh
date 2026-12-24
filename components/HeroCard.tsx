import React from 'react';
import { useNavigate } from 'react-router-dom';
import { UI, TX } from '../theme';

// Hero gambar PENUH: foto dari paling atas layar (di belakang header yang transparan),
// ujung ke ujung tanpa kartu. Judul + deskripsi singkat berita terbaru menempel di atas gambar,
// bagian bawahnya melengkung menyatu ke area hitam. Ada tombol kembali.
// Dipakai di halaman Kategori, Deep Dive, dan News Timeline.
interface HeroCardProps {
  image?: string;
  alt?: string;
  tags: string[];
  eyebrow?: string;
  title: string;
  summary?: string;
  cta: string;
  meta?: string;
  backLabel?: string;
  onClick: () => void;
}

const HeroCard: React.FC<HeroCardProps> = ({ image, alt, tags, eyebrow, title, summary, cta, meta, backLabel = 'Kembali', onClick }) => {
  const navigate = useNavigate();
  const goBack = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.history.length > 1) navigate(-1); else navigate('/');
  };

  return (
    <>
      <div className="hc" onClick={onClick} role="link" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') onClick(); }}>
        {image && <img src={image} alt={alt || title} referrerPolicy="no-referrer" decoding="async" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
        {/* peredup gambar: lapisan gelap biasa (lebih ringan daripada filter brightness) */}
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'rgba(0,0,0,0.3)' }} />
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,0,0,0.05) 3px,rgba(0,0,0,0.05) 4px)' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top,rgba(0,0,0,0.92) 0%,rgba(0,0,0,0.4) 55%,rgba(0,0,0,0.1) 100%)' }} />

        <button type="button" className="hc-back" onClick={goBack} aria-label="Kembali">
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          <span style={{ ...TX.action, color: UI.text }}>{backLabel}</span>
        </button>

        <div className="hc-body">
          <div className="hc-tags">
            {tags.map(t => (
              <span key={t} style={{ ...TX.tag, padding: '4px 10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(0,0,0,0.7)', whiteSpace: 'nowrap' }}>{t}</span>
            ))}
          </div>
          {eyebrow && <span className="hc-eye" style={{ ...TX.meta }}>{eyebrow}</span>}
          <h1 className="hc-title" style={{ fontFamily: UI.font, fontWeight: 600, lineHeight: 1.25, letterSpacing: '-0.01em', color: UI.text, margin: 0 }}>{title}</h1>
          {summary && <p className="hc-sum" style={{ fontFamily: UI.font, color: UI.textSoft, lineHeight: 1.55, margin: 0 }}>{summary}</p>}
          <div className="hc-foot">
            <span style={{ fontFamily: UI.font, background: 'var(--text)', color: 'var(--bg)', fontSize: '14px', fontWeight: 600, padding: '10px 16px', borderRadius: '8px' }}>{cta}</span>
            {meta && <span style={{ ...TX.meta }}>{meta}</span>}
          </div>
        </div>

        {/* lengkung hitam di dasar gambar */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: '-1px', lineHeight: 0 }}>
          <svg viewBox="0 0 1440 140" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: 'block', width: '100%', height: '36px' }}>
            <path d="M0,140 L0,35 L700,35 Q780,35 820,8 Q850,0 1440,0 L1440,140 Z" fill="#000" />
          </svg>
        </div>
      </div>
      <style>{`
        .hc { --hh: 64px; --pad: 20px; position: relative; overflow: hidden; cursor: pointer; background: var(--surface); width: 100%; box-sizing: border-box;
              height: calc(var(--hh) + 56.25vw); min-height: 440px; max-height: 88vh; }
        .hc-back { position: absolute; top: calc(var(--hh) + 6px); left: var(--pad); display: inline-flex; align-items: center; gap: 6px; color: var(--text); background: rgba(0,0,0,0.55); border: 1px solid rgba(255,255,255,0.3); border-radius: 999px; padding: 8px 14px 8px 10px; cursor: pointer; min-height: 40px; }
        .hc-body { position: absolute; left: var(--pad); right: var(--pad); bottom: 44px; display: flex; flex-direction: column; gap: 10px; }
        .hc-tags { display: flex; gap: 6px; flex-wrap: wrap; }
        .hc-eye { display: none; }
        .hc-title { font-size: clamp(24px, 6.5vw, 44px); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        .hc-sum { font-size: 15px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; max-width: 720px; }
        .hc-foot { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 2px; }
        @media (min-width: 768px) {
          .hc { --hh: 80px; --pad: 40px; }
          .hc-body { bottom: 52px; gap: 12px; }
          .hc-eye { display: block; }
          .hc-sum { font-size: 16px; -webkit-line-clamp: 3; }
        }
        @media (min-width: 1024px) {
          .hc { --hh: 96px; --pad: 56px; }
          .hc-body { bottom: 60px; gap: 14px; }
          .hc-sum { font-size: 18px; }
        }
      `}</style>
    </>
  );
};

export default HeroCard;

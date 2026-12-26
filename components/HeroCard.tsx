import React from 'react';
import { UI } from '../theme';
import BackPill from './BackPill';
import { ViewsBadge } from './NewsCard';

// Pembuka halaman Kategori, Deep Dive, News Timeline, dan Newsletter:
// foto penuh selebar layar, judul dan tombol di tengah-bawah foto.
interface HeroCardProps {
  image?: string;
  alt?: string;
  tags?: string[];
  eyebrow?: string;
  title: string;
  summary?: string;
  cta: string;
  meta?: string;
  articleId?: string;    // tampilkan ikon mata + jumlah pembaca
  backLabel?: string;
  onClick: () => void;
  topGap?: boolean;      // beri jarak setinggi header
  ctaActive?: boolean;   // tombol berubah gaya (mis. sudah "Diikuti")
}

const HeroCard: React.FC<HeroCardProps> = ({ image, alt, tags = [], title, summary, cta, meta, articleId, backLabel = 'Kembali', onClick, topGap = true, ctaActive }) => (
  <div className="tn-hero" style={{ position: 'relative', maxWidth: '720px', margin: '0 auto 24px', paddingTop: topGap ? 'calc(64px + env(safe-area-inset-top, 0px))' : 0 }}>
    <div className="tn-hero-media" style={{ position: 'relative', minHeight: 'min(72vh, 620px)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', textAlign: 'center', overflow: 'hidden', background: '#151515' }}>
      {image && <img src={image} alt={alt || title} referrerPolicy="no-referrer" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0.1) 75%)' }} />
      <div style={{ position: 'absolute', top: '12px', left: '16px' }}><BackPill label={backLabel} overlay /></div>
      <div style={{ position: 'relative', width: '100%', boxSizing: 'border-box', padding: '80px 24px 28px', fontFamily: UI.font, color: '#fff' }}>
        {tags.length > 0 && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '12px' }}>
            {tags.map(t => <span key={t} style={{ fontSize: '12px', padding: '6px 12px', borderRadius: '999px', background: 'rgba(0,0,0,0.6)' }}>{t}</span>)}
          </div>
        )}
        <h1 style={{ fontSize: '23px', lineHeight: 1.35, margin: '0 0 8px', display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{title}</h1>
        {summary && <p style={{ fontSize: '14px', lineHeight: 1.6, color: 'rgba(255,255,255,0.8)', margin: '0 0 16px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{summary}</p>}
        <button type="button" onClick={onClick} aria-pressed={ctaActive} style={{ fontFamily: UI.font, border: 'none', borderRadius: '999px', cursor: 'pointer', height: '46px', padding: '0 30px', fontSize: '14px', background: ctaActive ? 'rgba(255,255,255,0.22)' : '#fff', color: ctaActive ? '#fff' : '#111' }}>{cta}</button>
        {(meta || articleId) && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', fontSize: '12px', color: 'rgba(255,255,255,0.7)', marginTop: '12px' }}>
            {meta && <span>{meta}</span>}
            {articleId && <ViewsBadge articleId={articleId} color="rgba(255,255,255,0.7)" />}
          </div>
        )}
      </div>
    </div>
  </div>
);

export default HeroCard;

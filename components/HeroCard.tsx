import React from 'react';
import { useNavigate } from 'react-router-dom';
import { UI, TX } from '../theme';

// Pembuka halaman Kategori, Deep Dive, dan News Timeline:
// gambar utuh (tidak ditimpa teks), judul berukuran wajar di bawahnya.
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

const HeroCard: React.FC<HeroCardProps> = ({ image, alt, tags, title, summary, cta, meta, backLabel = 'Kembali', onClick }) => {
  const navigate = useNavigate();
  const goBack = () => { if (window.history.length > 1) navigate(-1); else navigate('/'); };
  const pill: React.CSSProperties = { fontFamily: UI.font, border: 'none', borderRadius: '999px', cursor: 'pointer' };

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto', boxSizing: 'border-box', padding: 'calc(72px + env(safe-area-inset-top, 0px)) 20px 28px' }}>
      <button type="button" onClick={goBack} style={{ ...pill, minHeight: '40px', padding: '0 16px', background: 'var(--surface)', color: UI.text, fontSize: '13px', marginBottom: '14px' }}>← {backLabel}</button>
      <div onClick={onClick} role="link" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') onClick(); }} style={{ cursor: 'pointer' }}>
        {image && <img src={image} alt={alt || title} referrerPolicy="no-referrer" decoding="async" style={{ display: 'block', width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: '24px', background: 'var(--surface)' }} />}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', margin: '14px 0 10px' }}>
          {tags.map(t => <span key={t} style={{ ...TX.meta, padding: '5px 12px', borderRadius: '999px', background: 'var(--surface)', color: UI.textDim }}>{t}</span>)}
        </div>
        <h1 style={{ fontFamily: UI.font, fontSize: '21px', lineHeight: 1.35, color: UI.text, margin: '0 0 8px' }}>{title}</h1>
        {summary && <p style={{ fontFamily: UI.font, fontSize: '14px', lineHeight: 1.6, color: UI.textDim, margin: '0 0 14px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{summary}</p>}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span style={{ ...pill, background: 'var(--text)', color: 'var(--bg)', fontSize: '13px', padding: '10px 18px' }}>{cta}</span>
          {meta && <span style={TX.meta}>{meta}</span>}
        </div>
      </div>
    </div>
  );
};

export default HeroCard;

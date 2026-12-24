import React from 'react';
import { useNavigate } from 'react-router-dom';
import { NewsArticle } from '../types';
import { BmBtn } from './NewsCard';
import { UI, TX } from '../theme';

const formatDate = (dateStr: string) => {
  const d = new Date(dateStr);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d.getDate().toString().padStart(2, '0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
};

// Judul section seragam
export const ExploreTitle: React.FC<{ label: string; right?: string; onRight?: () => void }> = ({ label, right, onRight }) => (
  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '14px' }}>
    <span className="ex-sec" style={TX.sec}>{label}</span>
    {right && (
      <span onClick={onRight} style={{ ...TX.action, cursor: onRight ? 'pointer' : 'default', padding: '6px 0' }}>{right}</span>
    )}
  </div>
);

// Pilih Top Stories dari seluruh berita biasa: paling banyak dibaca dulu, lalu yang terbaru.
export const pickTopStories = (articles: NewsArticle[], excludeIds: string[] = [], limit = 6): NewsArticle[] =>
  articles
    .filter(a => a.articleType !== 'deepdive' && !excludeIds.includes(a.id))
    .sort((a, b) => ((b.views || 0) - (a.views || 0)) || (new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()))
    .slice(0, limit);

// Baris kartu Top Stories (geser ke samping)
export const TopStoriesRow: React.FC<{ items: NewsArticle[]; title?: string; showAll?: boolean }> = ({ items, title = 'Top Stories', showAll = true }) => {
  const navigate = useNavigate();
  if (items.length === 0) return null;
  return (
    <div style={{ marginBottom: '36px' }}>
      <ExploreTitle label={title} right={showAll ? 'Lihat semua →' : undefined} onRight={() => navigate('/top-stories')} />
      <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch', msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
        {items.map(a => (
          <div
            key={a.id}
            onClick={() => navigate(`/news/${a.id}`)}
            style={{ flexShrink: 0, scrollSnapAlign: 'start', width: '260px', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: '12px', overflow: 'hidden', cursor: 'pointer' }}
          >
            <div style={{ position: 'relative', paddingTop: '60%', background: 'var(--surface)' }}>
              <img src={a.imageUrl} alt={a.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.25)', pointerEvents: 'none' }} />
            </div>
            <div style={{ padding: '14px' }}>
              <div style={{ ...TX.title, display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden', marginBottom: '12px' }}>{a.title}</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={TX.meta}>{formatDate(a.publishedAt)}</span>
                <BmBtn article={a} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Chip kategori + jumlah berita; klik = ke halaman kategori
export const CategoryChips: React.FC<{ articles: NewsArticle[]; skipKey?: string; title?: string }> = ({ articles, skipKey, title = 'Kategori' }) => {
  const navigate = useNavigate();
  const slug = (s: string) => (s || '').toLowerCase().replace(/\s+/g, '');
  const counts = new Map<string, number>();
  articles.forEach(a => { if (a.category && slug(a.category) !== skipKey) counts.set(a.category, (counts.get(a.category) || 0) + 1); });
  const list = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  if (list.length === 0) return null;
  return (
    <div style={{ marginBottom: '36px' }}>
      <ExploreTitle label={title} />
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px', WebkitOverflowScrolling: 'touch', msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
        {list.map(([cat, n]) => (
          <button
            key={cat}
            type="button"
            onClick={() => navigate(`/category/${encodeURIComponent(cat)}`)}
            style={{ fontFamily: UI.font, flexShrink: 0, minHeight: '40px', padding: '0 16px', borderRadius: '999px', border: '1px solid var(--line)', background: 'transparent', color: UI.textDim, fontSize: '14px', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            {cat} · <span style={{ fontVariantNumeric: 'tabular-nums' }}>{n}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

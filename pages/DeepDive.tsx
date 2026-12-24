import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NewsArticle } from '../types';
import { BmBtn } from '../components/NewsCard';
import HeroCard from '../components/HeroCard';
import { TopStoriesRow, pickTopStories } from '../components/ExploreRows';
import TimelineCards from '../components/TimelineCards';
import NewsletterStrip from '../components/NewsletterStrip';
import { UI, TX } from '../theme';

interface DeepDiveProps { articles: NewsArticle[]; }

const ALL = 'Semua';

const scanline: React.CSSProperties = {
  position: 'absolute', inset: 0, pointerEvents: 'none',
  background: 'repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,0,0,0.04) 3px,rgba(0,0,0,0.04) 4px)',
};

// Estimasi waktu baca (200 kata/menit)
const readMinutes = (a: NewsArticle): number =>
  Math.max(1, Math.round((a.content || '').split(/\s+/).filter(Boolean).length / 200));

const formatDate = (dateStr: string) => {
  const d = new Date(dateStr);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d.getDate().toString().padStart(2, '0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
};

const Tag: React.FC<{ label: string }> = ({ label }) => (
  <span style={{ ...TX.tag, display: 'inline-block', padding: '4px 10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(0,0,0,0.7)' }}>
    {label}
  </span>
);

// ── Kartu artikel Deep Dive (untuk daftar) ──
const DDCard: React.FC<{ article: NewsArticle }> = ({ article }) => {
  const navigate = useNavigate();
  return (
    <div
      onClick={() => navigate(`/news/${article.id}`)}
      style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: '14px', overflow: 'hidden', cursor: 'pointer', transition: 'border-color 0.25s', display: 'flex', flexDirection: 'column', height: '100%' }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--line)')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--line)')}
    >
      <div style={{ position: 'relative', width: '100%', paddingTop: '58%', overflow: 'hidden', background: 'var(--surface)' }}>
        <img
          src={article.imageUrl}
          alt={article.title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.28)', pointerEvents: 'none' }} />
        <div style={scanline} />
        <div style={{ position: 'absolute', top: '10px', left: '10px' }}><Tag label="Deep Dive" /></div>
        <span style={{ ...TX.tag, position: 'absolute', bottom: '10px', right: '10px', background: 'rgba(0,0,0,0.7)', padding: '4px 10px', borderRadius: '6px' }}>
          {readMinutes(article)} mnt baca
        </span>
      </div>
      <div style={{ padding: '14px 16px 14px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
        <span style={TX.meta}>{article.category}</span>
        <div style={{ ...TX.title, fontSize: '17px', display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{article.title}</div>
        <div style={{ ...TX.desc, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{article.summary}</div>
        <div style={{ height: '1px', background: 'var(--surface2)', marginTop: 'auto' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <span style={{ ...TX.meta, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {article.author} · {formatDate(article.publishedAt)}
          </span>
          <BmBtn article={article} />
        </div>
      </div>
    </div>
  );
};

const DeepDive: React.FC<DeepDiveProps> = ({ articles }) => {
  const navigate = useNavigate();
  const [activeCat, setActiveCat] = useState<string>(ALL);

  useEffect(() => { window.scrollTo(0, 0); }, []);

  // Semua artikel Deep Dive, terbaru dulu
  const deepDives = useMemo(
    () =>
      articles
        .filter(a => a.articleType === 'deepdive')
        .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()),
    [articles]
  );

  const hero = deepDives[0];
  const topStories = useMemo(() => pickTopStories(articles), [articles]);

  // Kategori yang ada di Deep Dive + jumlahnya (terbanyak dulu)
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    deepDives.forEach(a => counts.set(a.category, (counts.get(a.category) || 0) + 1));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [deepDives]);

  // "Semua" = tanpa artikel hero (sudah tampil di atas). Kategori tertentu = semua artikel kategori itu.
  const list = activeCat === ALL ? deepDives.slice(1) : deepDives.filter(a => a.category === activeCat);

  const chip = (active: boolean): React.CSSProperties => ({
    fontFamily: UI.font,
    flexShrink: 0,
    minHeight: '40px',
    padding: '0 16px',
    borderRadius: '999px',
    border: `1px solid ${active ? '#fff' : 'var(--line)'}`,
    background: active ? 'var(--text)' : 'transparent',
    color: active ? 'var(--bg)' : UI.textDim,
    fontSize: '14px',
    fontWeight: active ? 600 : 500,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.2s',
  });

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;900&family=Share+Tech+Mono&display=swap" rel="stylesheet" />
      <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>

        {/* HERO PENUH */}
        {hero ? (
          <HeroCard
            image={hero.imageUrl}
            tags={['Deep Dive Terbaru', `${readMinutes(hero)} mnt baca`]}
            eyebrow={hero.category}
            title={hero.title}
            summary={hero.summary}
            cta="Baca Deep Dive →"
            meta={`${hero.author} · ${formatDate(hero.publishedAt)}`}
            backLabel="Beranda"
            onClick={() => navigate(`/news/${hero.id}`)}
          />
        ) : (
          <div style={{ padding: '120px 20px 32px', textAlign: 'center' }}>
            <p style={{ ...TX.desc, fontSize: '16px', margin: '0 0 14px' }}>Belum ada artikel Deep Dive.</p>
            <button type="button" onClick={() => navigate('/')} style={{ fontFamily: UI.font, background: 'var(--text)', color: 'var(--bg)', border: 'none', borderRadius: '10px', padding: '12px 18px', fontSize: '15px', fontWeight: 600, cursor: 'pointer' }}>← Kembali ke Home</button>
          </div>
        )}

        {deepDives.length > 0 && (
          <div style={{ background: 'var(--bg)', padding: '8px 20px 80px', position: 'relative', zIndex: 2 }}>
            <div className="ddp-container">

              {/* JELAJAHI: Top Stories + timeline yang sedang berkembang */}
              <TopStoriesRow items={topStories} />
              <TimelineCards articles={articles} inline />

              {/* KATEGORI */}
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '14px' }}>
                <span className="ddp-sec" style={TX.sec}>Kategori</span>
              </div>
              <div className="ddp-chips" style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px', WebkitOverflowScrolling: 'touch', msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
                <button type="button" onClick={() => setActiveCat(ALL)} style={chip(activeCat === ALL)}>Semua · {deepDives.length}</button>
                {categories.map(([cat, count]) => (
                  <button key={cat} type="button" onClick={() => setActiveCat(cat)} style={chip(activeCat === cat)}>{cat} · {count}</button>
                ))}
              </div>

              {/* DAFTAR */}
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', margin: '26px 0 14px' }}>
                <span className="ddp-sec" style={TX.sec}>
                  {activeCat === ALL ? 'Semua Deep Dive' : activeCat}
                </span>
                <span style={TX.meta}>{list.length} artikel</span>
              </div>

              {list.length === 0 ? (
                <div style={{ padding: '50px 0', textAlign: 'center' }}>
                  <p style={{ ...TX.desc, fontSize: '16px' }}>
                    {activeCat === ALL ? 'Deep Dive lainnya segera hadir.' : 'Belum ada Deep Dive di kategori ini.'}
                  </p>
                </div>
              ) : (
                <div className="ddp-grid">
                  {list.map(article => <DDCard key={article.id} article={article} />)}
                </div>
              )}

              <div style={{ marginTop: '36px' }}><NewsletterStrip /></div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes tn-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        div::-webkit-scrollbar { display: none; }

        .ddp-container { max-width: 600px; margin: 0 auto; width: 100%; box-sizing: border-box; }
        @media (min-width: 640px) { .ddp-container { max-width: 100%; } }
        @media (min-width: 2000px) { .ddp-container { max-width: 1900px; } }

        .ddp-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }

        @media (min-width: 640px) {
          .ddp-grid { grid-template-columns: repeat(2, 1fr); gap: 14px; }
        }
        @media (min-width: 1024px) {
          .ddp-sec { font-size: 22px !important; }
          .ex-sec { font-size: 22px !important; }
          .ddp-grid { grid-template-columns: repeat(3, 1fr); gap: 16px; }
        }
        @media (min-width: 1440px) {
          .ddp-sec { font-size: 24px !important; }
        }
        @media (min-width: 1600px) {
          .ddp-grid { grid-template-columns: repeat(4, 1fr); }
        }
      `}</style>
    </>
  );
};

export default DeepDive;

import { useAuthorName } from '../services/author';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { NewsArticle } from '../types';
import AutoMore from '../components/AutoMore';
import ArticleFeed from '../components/ArticleFeed';
import NewsCard from '../components/NewsCard';
import HeroCard from '../components/HeroCard';
import { TopStoriesRow, CategoryChips } from '../components/ExploreRows';
import TimelineCards from '../components/TimelineCards';
import { useTopStories } from '../services/topStories';
import { ProductStrip, AdSlot } from '../components/Promo';
import NewsletterStrip from '../components/NewsletterStrip';
import { UI, TX } from '../theme';

interface CategoryProps { articles: NewsArticle[]; }

// Jumlah berita per "Muat lebih banyak"
const PAGE = 7;

const slug = (s: string) => (s || '').toLowerCase().replace(/\s+/g, '');
const readMinutes = (a: NewsArticle): number =>
  Math.max(1, Math.round((a.content || '').split(/\s+/).filter(Boolean).length / 200));
const formatDate = (dateStr: string) => {
  const d = new Date(dateStr);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d.getDate().toString().padStart(2, '0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
};
const byNewest = (a: NewsArticle, b: NewsArticle) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();

const SecTitle: React.FC<{ label: string; right?: string }> = ({ label, right }) => (
  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '10px', marginBottom: '14px' }}>
    <span className="cat-sec" style={{ ...TX.sec, whiteSpace: 'normal' }}>{label}</span>
    {right && <span style={{ ...TX.meta, flexShrink: 0 }}>{right}</span>}
  </div>
);

// Halaman "home" tiap kategori: hero berita terbaru kategori itu, Top Stories, Berita Terbaru, Deep Dive, kategori lain.
const Category: React.FC<CategoryProps> = ({ articles }) => {
  const authorName = useAuthorName();
  const navigate = useNavigate();
  const { categoryName } = useParams<{ categoryName: string }>();
  const key = slug(decodeURIComponent(categoryName || ''));
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => { window.scrollTo(0, 0); setLimit(PAGE); }, [key]);

  const inCat = useMemo(() => articles.filter(a => slug(a.category) === key).sort(byNewest), [articles, key]);
  const regular = useMemo(() => inCat.filter(a => a.articleType !== 'deepdive'), [inCat]);
  const deepDives = useMemo(() => inCat.filter(a => a.articleType === 'deepdive'), [inCat]);

  // Nama tampilan: pakai penulisan asli dari artikel; kalau kosong, dari URL
  const displayName = inCat[0]?.category || decodeURIComponent(categoryName || '').replace(/-/g, ' ');

  const hero = regular[0] || deepDives[0];

  // Judul halaman per kategori (dipakai Google). Kategori yang memang kosong tidak diindeks.
  const reallyEmpty = articles.length > 0 && inCat.length === 0;
  useEffect(() => {
    const robots = document.querySelector('meta[name="robots"]');
    const before = robots?.getAttribute('content') ?? null;
    const desc = document.querySelector('meta[name="description"]');
    const descBefore = desc?.getAttribute('content') ?? null;
    document.title = `Berita ${displayName} - TelierNews`;
    desc?.setAttribute('content', `Berita ${displayName} terbaru di TelierNews.`);
    if (reallyEmpty) robots?.setAttribute('content', 'noindex, follow');
    return () => {
      document.title = 'TelierNews - Informasi Terpercaya';
      if (before !== null) robots?.setAttribute('content', before);
      if (descBefore !== null) desc?.setAttribute('content', descBefore);
    };
  }, [displayName, reallyEmpty]);
  const topStories = useTopStories(regular, hero ? [hero.id] : [], 5);
  const feed = regular.slice(hero && regular[0] ? 1 : 0);

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;900&family=Share+Tech+Mono&display=swap" rel="stylesheet" />
      <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>

        {/* HERO PENUH */}
        {hero ? (
          <HeroCard
            image={hero.imageUrl}
            tags={[`${displayName} Terbaru`, `${readMinutes(hero)} mnt baca`]}
            eyebrow={hero.category}
            title={hero.title}
            summary={hero.summary}
            cta="Baca Berita"
            articleId={hero.id}
            meta={`${authorName(hero.author)}, ${formatDate(hero.publishedAt)}`}
            backLabel="Beranda"
            onClick={() => navigate(`/news/${hero.id}`)}
          />
        ) : (
          <div data-nosnippet="" style={{ padding: '120px 20px 32px', textAlign: 'center' }}>
            <p style={{ ...TX.desc, fontSize: '16px', margin: '0 0 14px' }}>Belum ada berita untuk kategori {displayName}.</p>
            <button type="button" onClick={() => navigate('/')} style={{ fontFamily: UI.font, background: 'var(--text)', color: 'var(--bg)', border: 'none', borderRadius: '10px', padding: '12px 18px', fontSize: '15px', fontWeight: 600, cursor: 'pointer' }}>← Kembali ke Beranda</button>
          </div>
        )}

        <div style={{ background: 'var(--bg)', padding: '8px 20px 80px', position: 'relative', zIndex: 2 }}>
          <div className="cat-container">

            {/* JELAJAHI: Top Stories, kategori lain, timeline yang sedang berkembang */}
            <TopStoriesRow items={topStories} showAll={false} />
            <CategoryChips articles={articles} skipKey={key} title="Jelajahi Kategori" />
            <ProductStrip category={displayName} />
            <AdSlot place={displayName} />
            <TimelineCards articles={articles} inline />

            {/* BERITA TERBARU kategori */}
            <SecTitle label={`Berita ${displayName}`} right={regular.length > 0 ? `${regular.length} berita` : undefined} />
            {feed.length === 0 ? (
              <div style={{ padding: '40px 0 48px', textAlign: 'center', background: 'var(--surface)', borderRadius: '24px', marginBottom: '32px' }}>
                <p style={{ ...TX.desc, fontSize: '15px', margin: 0 }}>Belum ada berita lain di kategori ini.</p>
              </div>
            ) : (
              <>
                <ArticleFeed items={feed.slice(0, 3)} />
                <div style={{ margin: '20px 0 28px' }}><NewsletterStrip /></div>
                <ArticleFeed items={feed.slice(3, limit)} />
                {feed.length > limit && <AutoMore onMore={() => setLimit(n => n + PAGE)} />}
              </>
            )}

            {/* DEEP DIVE kategori */}
            {deepDives.length > 0 && (
              <div style={{ marginTop: '36px' }}>
                <SecTitle label={`Deep Dive ${displayName}`} right={`${deepDives.length} artikel`} />
                <div className="cat-dd">
                  {deepDives.map(a => <NewsCard key={a.id} article={a} variant="horizontal" />)}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      <style>{`
        @keyframes tn-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        div::-webkit-scrollbar { display: none; }
        .cat-container { max-width: 600px; margin: 0 auto; width: 100%; box-sizing: border-box; }
        @media (min-width: 640px) { .cat-container { max-width: 720px; } }


      `}</style>
    </>
  );
};

export default Category;

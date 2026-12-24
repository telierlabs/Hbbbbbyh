import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { NewsArticle } from '../types';
import NewsCard, { BmBtn, Person, metaStyle } from '../components/NewsCard';
import { formatViews } from '../services/articleService';
import { getArticleCountry } from '../countries';
import Globe from '../components/Globe';
import WorldClock from '../components/WorldClock';
import WorldQuiz from '../components/WorldQuiz';
import TimelineCards from '../components/TimelineCards';
import NewsletterStrip from '../components/NewsletterStrip';
import { timeAgo } from '../timeline';
import { UI, TX } from '../theme';

interface HomeProps { articles: NewsArticle[]; searchQuery?: string; }

const m: React.CSSProperties = { fontFamily: UI.font };

const SecHeader: React.FC<{ label: string; pulse?: boolean; actionLabel?: string; onAction?: () => void }> = ({ label, actionLabel, onAction }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: actionLabel ? 'space-between' : 'flex-start', marginBottom: '14px' }}>
    <span className="tn-sec-header" style={{ ...m, fontSize: '15px', letterSpacing: '0.06em', textTransform: 'uppercase', color: UI.text, whiteSpace: 'nowrap' }}>{label}</span>
    {actionLabel && (
      <button
        type="button"
        onClick={onAction}
        style={{ ...m, background: 'none', border: 'none', padding: '8px 0', fontSize: '14px', fontWeight: 500, color: UI.textDim, cursor: 'pointer' }}
      >
        {actionLabel} →
      </button>
    )}
  </div>
);

const SectionLabel: React.FC<{ label: string }> = ({ label }) => (
  <div style={{ display: 'flex', alignItems: 'center', margin: '24px 0 14px' }}>
    <span className="tn-sec-header" style={{ ...m, fontSize: '17px', fontWeight: 600, letterSpacing: '0.03em', textTransform: 'uppercase', color: UI.text, whiteSpace: 'nowrap' }}>{label}</span>
  </div>
);

// Susunan Home: berita dan fitur selang-seling.
// HOME_LATEST_COUNT = jumlah berita di "Berita Terbaru" (selalu di atas, tidak tergeser).
// HOME_LIST_COUNT   = jumlah berita di daftar ringkas "Latest" sesudah lini masa.
// HOME_FEED_PAGE    = jumlah berita per klik "Muat lebih banyak" di "Berita Sebelumnya".
// Berita sisanya dibagi ke strip kategori yang diselipkan di antara fitur.
const HOME_LATEST_COUNT = 5;
const HOME_LIST_COUNT = 5;
const HOME_FEED_PAGE = 10;
const STRIP_COUNT = 4;

// Estimasi waktu baca (200 kata/menit)
const readMinutes = (a: NewsArticle): number =>
  Math.max(1, Math.round((a.content || '').split(/\s+/).filter(Boolean).length / 200));

const Home: React.FC<HomeProps> = ({ articles, searchQuery = '' }) => {
  // ✅ Filter topik dari Profile — [] = semua, ['Tech','AI'] = filter aktif
  const [activeTopics, setActiveTopics] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('tn_topics');
      if (!saved) return [];
      return JSON.parse(saved);
    } catch { return []; }
  });

  // Sync saat user ubah topik di Profile (tanpa reload)
  useEffect(() => {
    const onTopicsUpdate = () => {
      try {
        const saved = localStorage.getItem('tn_topics');
        setActiveTopics(saved ? JSON.parse(saved) : []);
      } catch { setActiveTopics([]); }
    };
    window.addEventListener('topics-updated', onTopicsUpdate);
    return () => window.removeEventListener('topics-updated', onTopicsUpdate);
  }, []);

  const { categoryName } = useParams<{ categoryName?: string }>();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [clock, setClock] = useState('');
  const [olderLimit, setOlderLimit] = useState(HOME_FEED_PAGE);

  useEffect(() => { window.scrollTo(0, 0); }, [categoryName]);

  // Jam hanya menampilkan jam:menit, jadi cek tiap 10 detik sudah cukup (setState yang sama tidak me-render ulang)
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClock(`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`);
    };
    tick();
    const interval = setInterval(tick, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleSubscribe = () => {
    if (!email.trim() || !email.includes('@')) return;
    setSubscribed(true); setEmail('');
  };

  const isSearching = searchQuery.trim().length > 0;

  // Deep Dive TERPISAH dari berita biasa (Top Stories, Berita Terbaru, kategori).
  // Saat search, semua artikel tetap ikut dicari.
  const regularArticles = useMemo(() => articles.filter(a => a.articleType !== 'deepdive'), [articles]);
  const deepDiveArticles = useMemo(() => articles.filter(a => a.articleType === 'deepdive').slice(0, 6), [articles]);
    const worldCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    regularArticles.forEach(a => { const code = getArticleCountry(a); if (code) counts[code] = (counts[code] || 0) + 1; });
    return counts;
  }, [regularArticles]);

  const trendingArticles = useMemo(() => regularArticles.slice(0, 5), [regularArticles]);

  const filteredArticles = useMemo(() => (isSearching ? articles : regularArticles).filter(article => {
    const matchCategory = categoryName
      ? article.category.toLowerCase().replace(/\s+/g, '') === categoryName.toLowerCase().replace(/\s+/g, '')
      : true;
    const matchSearch = searchQuery.trim()
      ? article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.category.toLowerCase().includes(searchQuery.toLowerCase())
      : true;
    // ✅ Filter topik dari preferensi user ([] = semua)
    const matchTopic = activeTopics.length === 0
      ? true
      : activeTopics.some(t => article.category.toLowerCase() === t.toLowerCase());
    return matchCategory && matchSearch && matchTopic;
  }), [articles, regularArticles, isSearching, categoryName, searchQuery, activeTopics]);

  // Home: Berita Terbaru -> daftar Latest -> strip kategori -> Berita Sebelumnya
  const topLatest = filteredArticles.slice(0, HOME_LATEST_COUNT);
  const listLatest = filteredArticles.slice(HOME_LATEST_COUNT, HOME_LATEST_COUNT + HOME_LIST_COUNT);
  const rest = filteredArticles.slice(HOME_LATEST_COUNT + HOME_LIST_COUNT);

  // Strip kategori: maksimal 3 kategori terbanyak (minimal 2 berita) dari sisa berita
  const catMap = new Map<string, NewsArticle[]>();
  rest.forEach(a => catMap.set(a.category, [...(catMap.get(a.category) || []), a]));
  const strips = Array.from(catMap.entries())
    .filter(([, list]) => list.length >= 2)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 3)
    .map(([cat, list]) => ({ cat, items: list.slice(0, STRIP_COUNT) }));
  const stripIds = new Set(strips.flatMap(s => s.items.map(a => a.id)));
  const olderArticles = rest.filter(a => !stripIds.has(a.id));

  const renderStrip = (idx: number) => {
    const s = strips[idx];
    if (!s) return null;
    return (
      <div key={`strip-${s.cat}`} style={{ background: 'var(--bg)', padding: '24px 20px' }}>
        <div className="tn-container">
          <SecHeader label={s.cat} actionLabel="Lihat semua" onAction={() => navigate(`/category/${encodeURIComponent(s.cat)}`)} />
          <div className="tn-strip-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {s.items.map(a => <NewsCard key={a.id} article={a} variant="small" />)}
          </div>
        </div>
      </div>
    );
  };

  const renderMixedFeed = (items: NewsArticle[]) => {
    const result: React.ReactNode[] = [];
    let i = 0, blockIndex = 0, lastCategoryLabel = '';
    const maybeShowLabel = (cat: string, key: string) => {
      let count = 0;
      for (let j = i; j < items.length && j < i + 4; j++) { if (items[j].category === cat) count++; else break; }
      if (count >= 2 && cat !== lastCategoryLabel) { lastCategoryLabel = cat; result.push(<SectionLabel key={`label-${key}`} label={cat} />); }
      else if (count < 2) lastCategoryLabel = '';
    };
    while (i < items.length) {
      const pattern = blockIndex % 3;
      if (pattern === 0) {
        maybeShowLabel(items[i].category, `f-${i}`);
        result.push(<NewsCard key={items[i].id} article={items[i]} variant="featured" />); i++;
        if (i + 1 < items.length) {
          const cat2 = items[i].category, cat3 = items[i+1].category;
          if (cat2 === cat3 && cat2 !== lastCategoryLabel) { result.push(<SectionLabel key={`label-d-${i}`} label={cat2} />); lastCategoryLabel = cat2; }
          result.push(<div key={`double-${i}`} className="tn-pair-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}><NewsCard article={items[i]} variant="small" /><NewsCard article={items[i+1]} variant="small" /></div>);
          i += 2;
        }
      } else if (pattern === 1) {
        const end = Math.min(i + 3, items.length), groupCat = items[i].category;
        const allSame = items.slice(i, end).every(a => a.category === groupCat);
        if (allSame && groupCat !== lastCategoryLabel) { result.push(<SectionLabel key={`label-h-${i}`} label={groupCat} />); lastCategoryLabel = groupCat; }
        else if (!allSame) lastCategoryLabel = '';
        for (let j = i; j < end; j++) result.push(<NewsCard key={items[j].id} article={items[j]} variant="horizontal" />);
        i = end;
      } else {
        if (i + 1 < items.length) {
          const cat2 = items[i].category, cat3 = items[i+1].category;
          if (cat2 === cat3 && cat2 !== lastCategoryLabel) { result.push(<SectionLabel key={`label-d2-${i}`} label={cat2} />); lastCategoryLabel = cat2; }
          result.push(<div key={`double2-${i}`} className="tn-pair-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}><NewsCard article={items[i]} variant="small" /><NewsCard article={items[i+1]} variant="small" /></div>);
          i += 2;
        } else { result.push(<NewsCard key={items[i].id} article={items[i]} variant="horizontal" />); i++; }
        if (i < items.length) { maybeShowLabel(items[i].category, `f2-${i}`); result.push(<NewsCard key={items[i].id} article={items[i]} variant="featured" />); i++; }
      }
      blockIndex++;
    }
    return result;
  };

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;900&family=Share+Tech+Mono&display=swap" rel="stylesheet" />
      <div style={{ background: 'var(--bg)' }}>

        {!categoryName && !isSearching && (
          <>
            {/* HERO */}
            <div className="tn-hero-bg" style={{ background: '#f5f5f7', backgroundImage: `linear-gradient(rgba(0,0,0,0.07) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,0.07) 1px,transparent 1px)`, backgroundSize: '40px 40px', paddingTop: '100px', paddingBottom: '16px', paddingLeft: '20px', paddingRight: '0', overflow: 'hidden' }}>
              <div className="tn-container tn-hero-row" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                <div className="tn-hero-text" style={{ paddingBottom: '16px', flex: '1 1 auto' }}>
                  <p className="tn-hero-label" style={{ ...TX.lightLabel, fontSize: '9px', letterSpacing: '2px', marginBottom: '14px', display: 'block' }}>Cyberpunk Newsroom</p>
                  <h1 className="tn-hero-title" style={{ ...m, fontSize: 'clamp(28px,8vw,52px)', fontWeight: 500, lineHeight: 1.05, letterSpacing: '-0.01em', color: '#000', margin: 0 }}>
                    FU<span style={{ position: 'relative', display: 'inline-block' }}>TURE
                      <svg viewBox="0 0 80 46" fill="none" style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%) rotate(-8deg)', width: '115%', height: '140%', pointerEvents: 'none' }}>
                        <ellipse cx="40" cy="23" rx="36" ry="19" stroke="#111" strokeWidth="1.4" opacity="0.3" />
                      </svg>
                    </span><br />NEWS<br />DIMENSION
                  </h1>
                </div>

                {/* VR IMAGE — tetap nempel bawah (flex-end), TIDAK di-override jadi center */}
                <img
                  className="tn-hero-img"
                  src="/104411-removebg-preview.png"
                  alt="Cylen"
                  style={{
                    height: 'clamp(220px,48vw,340px)',
                    width: 'auto',
                    objectFit: 'contain',
                    flexShrink: 0,
                    mixBlendMode: 'multiply',
                    marginBottom: '-16px',
                    marginRight: '-10px',
                  }}
                />
              </div>
            </div>

            {/* DIVIDER */}
            <div style={{ background: '#f5f5f7', lineHeight: 0 }}>
              <svg viewBox="0 0 1440 140" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: 'block', width: '100%', height: '65px' }}>
                <path d="M0,140 L0,35 L700,35 Q780,35 820,8 Q850,0 1440,0 L1440,140 Z" fill="var(--bg)" />
              </svg>
            </div>

            {/* STATS + EMAIL */}
            <div style={{ background: 'var(--bg)' }}>
              <div className="tn-container">
                <div className="tn-stats-row" style={{ padding: '16px 20px 0', marginTop: '-52px', position: 'relative', zIndex: 2 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px' }}>
                    <div style={{ flex: 1 }}>
                      {!subscribed ? (
                        <div className="tn-subscribe-box" style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}>
                          <span aria-hidden="true" style={{ ...m, visibility: 'hidden', height: 0, overflow: 'hidden', marginBottom: '-8px', fontSize: 'clamp(28px,8vw,52px)', letterSpacing: '-0.01em', lineHeight: 1 }}>DIMENSION</span>
                          <input className="tn-subscribe-input" type="email" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') handleSubscribe(); }} placeholder="Masukkan email kamu..."
                            style={{ width: 0, minWidth: '100%', height: '40px', padding: '0 12px', background: 'var(--surface)', border: 'none', borderRadius: '8px', fontSize: '12px', color: UI.text, fontFamily: UI.font, outline: 'none' }} />
                          <button className="tn-subscribe-btn" onClick={handleSubscribe} style={{ width: 'fit-content', height: '32px', padding: '0 14px', background: 'var(--text)', color: 'var(--bg)', border: 'none', borderRadius: '8px', fontSize: '11px', cursor: 'pointer', fontFamily: UI.font }}>Langganan</button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <svg width="12" height="12" fill="none" stroke={UI.textDim} viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                          </div>
                          <span style={metaStyle}>Terima kasih! Kamu sudah terdaftar.</span>
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0, textAlign: 'right', paddingTop: '2px' }}>
                      <div>
                        <span className="tn-stat-number" style={{ ...TX.num, fontSize: '24px', color: UI.text, letterSpacing: '-0.01em', display: 'block', lineHeight: 1 }}>{articles.length || '—'}</span>
                        <span className="tn-stat-label" style={{ ...m, fontSize: '11px', color: UI.textDim, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Artikel</span>
                      </div>
                      <div style={{ height: '4px' }} />
                      <div>
                        <span className="tn-stat-number" style={{ ...TX.num, fontSize: '24px', color: UI.text, letterSpacing: '-0.01em', display: 'block', lineHeight: 1 }}>{clock}</span>
                        <span className="tn-stat-label" style={{ ...m, fontSize: '11px', color: UI.textDim, letterSpacing: '0.08em', textTransform: 'uppercase' }}>WIB</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* EXPLORE */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', padding: '24px 20px 12px' }}>
                  <h2 style={{ ...m, margin: 0, alignSelf: 'start', fontSize: '13px', lineHeight: 1.4, background: 'linear-gradient(90deg,var(--mute) 0%,var(--text) 34%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>EXPLORE THE FUTURE OF DIGITAL NEWS</h2>
                  <p style={{ ...m, margin: 0, color: UI.textDim, fontSize: '12px', lineHeight: 1.6 }}>Teknologi, geopolitik, dan masa depan — dalam satu tempat.</p>
                </div>
              </div>
            </div>

            {/* TRENDING — pakai BmBtn (Firebase-aware) */}
            {trendingArticles.length > 0 && (
              <div style={{ background: 'var(--bg)', paddingTop: '20px', paddingBottom: '20px' }}>
                <div className="tn-container" style={{ padding: '0 20px 12px' }}>
                  <SecHeader label="Top Stories" />
                </div>
                <div className="tn-container">
                  <div className="tn-scroll-row" style={{ display: 'flex', gap: '12px', padding: '0 20px', scrollPadding: '0 20px', overflowX: 'auto', scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch', msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
                    {trendingArticles.map((article, idx) => {
                      const viewCount = formatViews(article.views ?? 0);
                      return (
                        <div
                          key={article.id}
                          onClick={() => navigate(`/news/${article.id}`)}
                          style={{ flexShrink: 0, scrollSnapAlign: 'start', width: '250px', background: 'var(--surface)', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', cursor: 'pointer' }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ ...m, fontSize: '18px', color: 'var(--mute)' }}>{idx + 1}</span>
                            <BmBtn article={article} />
                          </div>
                          <div style={{ ...m, fontSize: '13px', color: UI.text, lineHeight: 1.55, minHeight: '61px', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{article.title}</div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginTop: 'auto' }}>
                            <Person name={article.author} />
                            <span style={{ ...m, display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mute)' }}>
                              <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 15a3 3 0 100-6 3 3 0 000 6z"/></svg>
                              {viewCount}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* BERITA TERBARU */}
            <div style={{ background: 'var(--bg)', padding: '24px 20px 28px' }}>
              <div className="tn-container">
                <SecHeader label="Berita Terbaru" />
                {activeTopics.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
                    <span style={metaStyle}>Filter aktif:</span>
                    {activeTopics.map(t => (
                      <span key={t} style={{ ...m, fontSize: '12px', fontWeight: 600, color: UI.text, padding: '4px 10px', background: 'var(--surface2)', borderRadius: '6px', border: '1px solid var(--line)' }}>{t}</span>
                    ))}
                  </div>
                )}
                {filteredArticles.length === 0 ? (
                  <div style={{ padding: '60px 0', textAlign: 'center' }}>
                    <p style={{ ...m, color: UI.textDim, fontSize: '16px' }}>Belum ada berita untuk saat ini.</p>
                  </div>
                ) : (
                  <div className="tn-feed-columns">
                    {renderMixedFeed(topLatest)}
                  </div>
                )}
              </div>
            </div>

            {/* SEDANG BERKEMBANG (lini masa) — hilang sendiri kalau tidak ada cerita aktif */}
            <TimelineCards articles={articles} />

            {/* LATEST — daftar ringkas */}
            {listLatest.length > 0 && (
              <div style={{ background: 'var(--bg)', padding: '24px 20px' }}>
                <div className="tn-container">
                  <SecHeader label="Latest" />
                  <div className="tn-latest-list">
                    {listLatest.map(a => (
                      <div
                        key={a.id}
                        onClick={() => navigate(`/news/${a.id}`)}
                        style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '12px', marginBottom: '10px', borderRadius: '20px', background: 'var(--surface)', cursor: 'pointer' }}
                      >
                        <span style={{ ...m, width: '52px', height: '56px', flexShrink: 0, borderRadius: '14px', background: 'var(--surface2)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: '10px', color: 'var(--mute)' }}>
                          <span style={{ fontSize: '18px', color: 'var(--text)' }}>{timeAgo(a.publishedAt).split(' ')[0]}</span>
                          {timeAgo(a.publishedAt).split(' ')[1]}
                        </span>
                        <span style={{ ...m, fontSize: '13px', color: UI.text, lineHeight: 1.5 }}>{a.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* THE WORLD RIGHT NOW */}
            <div style={{ padding: '24px 16px' }}>
              <div className="tn-container">
                <Globe counts={worldCounts} />
              </div>
            </div>

            {renderStrip(0)}

            {/* DEEP DIVE */}
            {deepDiveArticles.length > 0 && (
              <div style={{ background: 'var(--bg)', paddingTop: '24px', paddingBottom: '24px' }}>
                <div className="tn-container" style={{ padding: '0 20px' }}>
                  <SecHeader label="Deep Dive" actionLabel="Lihat semua" onAction={() => navigate('/deep-dive')} />
                </div>
                <div className="tn-container">
                  <div className="tn-dd-row" style={{ display: 'flex', gap: '12px', padding: '0 20px', scrollPadding: '0 20px', overflowX: 'auto', scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch', msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
                    {deepDiveArticles.map(article => (
                      <div
                        key={article.id}
                        className="tn-dd-card"
                        onClick={() => navigate(`/news/${article.id}`)}
                        style={{ flexShrink: 0, scrollSnapAlign: 'start', width: '280px', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: '12px', overflow: 'hidden', cursor: 'pointer', transition: 'border-color 0.2s', display: 'flex', flexDirection: 'column' }}
                        onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--line)')}
                        onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--line)')}
                      >
                        <div style={{ position: 'relative', aspectRatio: '16/10', background: 'var(--surface)' }}>
                          <img src={article.imageUrl} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                          <span style={{ ...m, position: 'absolute', top: '10px', left: '10px', fontSize: '12px', fontWeight: 600, color: UI.text, background: 'rgba(0,0,0,0.7)', border: '1px solid rgba(255,255,255,0.3)', padding: '4px 10px', borderRadius: '6px' }}>Deep Dive</span>
                          <span style={{ ...m, position: 'absolute', bottom: '10px', right: '10px', fontSize: '12px', fontWeight: 500, color: UI.text, background: 'rgba(0,0,0,0.7)', padding: '4px 10px', borderRadius: '6px' }}>{readMinutes(article)} mnt baca</span>
                        </div>
                        <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                          <span style={metaStyle}>{article.category}</span>
                          <div className="tn-dd-title" style={{ ...m, fontSize: '16px', fontWeight: 600, color: UI.text, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{article.title}</div>
                          <div style={{ ...m, fontSize: '14px', color: UI.textDim, lineHeight: 1.6, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{article.summary}</div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginTop: 'auto', paddingTop: '6px' }}>
                            <span style={{ ...metaStyle, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{article.author}</span>
                            <BmBtn article={article} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {renderStrip(1)}

            <WorldClock />

            {renderStrip(2)}

            <WorldQuiz />

            {/* NEWSLETTER */}
            <div style={{ background: 'var(--bg)' }}>
              <div className="tn-container" style={{ padding: olderArticles.length > 0 ? '24px 20px 28px' : '24px 20px 80px' }}>
                <NewsletterStrip flush={false} />
              </div>
            </div>

            {/* BERITA SEBELUMNYA — berita lama, di bawah Newsletter */}
            {olderArticles.length > 0 && (
              <div style={{ background: 'var(--bg)', padding: '28px 20px 80px', borderTop: '1px solid var(--line)' }}>
                <div className="tn-container">
                  <SecHeader label="Berita Sebelumnya" />
                  <div className="tn-feed-columns">
                    {renderMixedFeed(olderArticles.slice(0, olderLimit))}
                  </div>
                  {olderArticles.length > olderLimit && (
                    <div style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
                      <button
                        type="button"
                        onClick={() => setOlderLimit(n => n + HOME_FEED_PAGE)}
                        style={{ ...m, background: 'transparent', color: UI.text, border: '1px solid var(--line)', borderRadius: '10px', padding: '13px 24px', fontSize: '15px', fontWeight: 500, cursor: 'pointer' }}
                      >
                        Muat lebih banyak ({olderArticles.length - olderLimit})
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* FEED (kategori & pencarian saja) */}
        {(categoryName || isSearching) && (
        <div style={{ background: 'var(--bg)', padding: '0 20px 80px' }}>
          <div className="tn-container" style={{ paddingTop: '28px' }}>

            {categoryName && !isSearching && (
              <>
                <NewsletterStrip flush={false} />
                <div style={{ borderTop: '1px solid var(--line)', paddingTop: '24px', marginBottom: '20px' }}>
                  <h1 style={{ ...m, color: UI.text, fontSize: 'clamp(24px,5vw,34px)', fontWeight: 600, textTransform: 'capitalize', marginBottom: '6px' }}>
                    {categoryName.replace(/%20/g, ' ')}
                  </h1>
                  <p style={{ ...metaStyle, margin: 0 }}>{filteredArticles.length} artikel ditemukan</p>
                </div>
                {filteredArticles.length === 0 ? (
                  <div style={{ padding: '60px 0', textAlign: 'center' }}>
                    <p style={{ ...m, color: UI.textDim, fontSize: '16px' }}>Belum ada berita untuk kategori ini.</p>
                  </div>
                ) : (
                  <div className="tn-feed-columns" style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                    {filteredArticles.map(article => <NewsCard key={article.id} article={article} variant="horizontal" />)}
                  </div>
                )}
              </>
            )}

            {isSearching && (
              <>
                <div style={{ marginBottom: '24px' }}>
                  <p style={{ ...metaStyle, margin: '0 0 6px' }}>Hasil pencarian</p>
                  <h1 style={{ ...m, color: UI.text, fontSize: 'clamp(22px,5vw,32px)', fontWeight: 600, margin: 0 }}>"{searchQuery}"</h1>
                  <p style={{ ...metaStyle, margin: '6px 0 0' }}>{filteredArticles.length} berita ditemukan</p>
                </div>
                {filteredArticles.length === 0 ? (
                  <div style={{ padding: '60px 0', textAlign: 'center' }}>
                    <p style={{ ...m, color: UI.textDim, fontSize: '16px' }}>Tidak ada berita untuk "{searchQuery}".</p>
                  </div>
                ) : (
                  <div className="tn-feed-columns" style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                    {filteredArticles.map(article => <NewsCard key={article.id} article={article} variant="horizontal" />)}
                  </div>
                )}
              </>
            )}

          </div>
        </div>
        )}

      </div>

      <style>{`
        @keyframes tn-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        div::-webkit-scrollbar { display: none; }

        /* =====================================================================
           CONTAINER — FLUID. Nggak ada plafon max-width sampai layar >2000px.
           Jadi di laptop/desktop biasa (1280–1920px), konten ngisi hampir
           seluruh lebar layar. Padding kiri-kanan tiap section sudah diatur
           sendiri lewat inline style (biar ga dobel padding).
        ===================================================================== */
        .tn-container {
          max-width: 600px;
          margin: 0 auto;
          width: 100%;
        }
        @media (min-width: 640px) {
          .tn-container { max-width: 100%; }
        }
        @media (min-width: 2000px) {
          .tn-container { max-width: 1900px; }
        }

        /* ===== HERO — lega di desktop, gambar TETAP nempel bawah (flex-end) ===== */
        @media (min-width: 1024px) {
          .tn-hero-bg { padding-top: 130px !important; padding-bottom: 32px !important; padding-right: 40px !important; }
          .tn-hero-row { gap: 48px !important; align-items: flex-end !important; }
          .tn-hero-label { font-size: 14px !important; margin-bottom: 20px !important; }
          .tn-hero-title { font-size: 68px !important; }
          .tn-hero-img { height: 420px !important; }
        }
        @media (min-width: 1440px) {
          .tn-hero-bg { padding-top: 150px !important; padding-bottom: 40px !important; padding-right: 60px !important; }
          .tn-hero-title { font-size: 84px !important; }
          .tn-hero-img { height: 480px !important; }
        }
        @media (min-width: 1920px) {
          .tn-hero-title { font-size: 96px !important; }
          .tn-hero-img { height: 540px !important; }
        }

        /* ===== STATS / SUBSCRIBE / EXPLORE — teks membesar di desktop, BUKAN mengecil ===== */
        @media (min-width: 1024px) {
          .tn-sec-header { font-size: 22px !important; }
          .tn-stat-number { font-size: 40px !important; }
          .tn-stat-label { font-size: 14px !important; }
          .tn-subscribe-box { max-width: 340px !important; }
          .tn-subscribe-input { font-size: 16px !important; padding: 14px 16px !important; }
          .tn-subscribe-btn { font-size: 15px !important; padding: 11px 22px !important; }
          .tn-explore-title { font-size: 28px !important; }
          .tn-explore-desc { font-size: 17px !important; max-width: 420px; }
        }
        @media (min-width: 1440px) {
          .tn-sec-header { font-size: 24px !important; }
          .tn-stat-number { font-size: 48px !important; }
          .tn-explore-title { font-size: 32px !important; }
          .tn-explore-desc { font-size: 18px !important; max-width: 480px; }
        }

        /* ===== TOP STORIES — grid di desktop, bukan scroll sempit ===== */
        @media (min-width: 900px) {
          .tn-scroll-row {
            display: grid !important;
            grid-template-columns: repeat(3, 1fr) !important;
            overflow: visible !important;
            padding: 0 !important;
          }
          .tn-trending-card { width: 100% !important; padding: 20px !important; }
          .tn-trending-title { font-size: 17px !important; }
          .tn-trending-num { font-size: 30px !important; }
          .tn-trending-views { font-size: 14px !important; }
        }
        @media (min-width: 1280px) {
          .tn-scroll-row { grid-template-columns: repeat(5, 1fr) !important; }
        }

        /* ===== DEEP DIVE + WORLD — desktop ===== */
        @media (min-width: 900px) {
          .tn-dd-row {
            display: grid !important;
            grid-template-columns: repeat(3, 1fr) !important;
            gap: 14px !important;
            overflow: visible !important;
          }
          .tn-dd-card { width: 100% !important; }
          .tn-dd-title { font-size: 18px !important; }
          .tn-world-card { padding: 28px 32px 22px !important; }
          .tn-world-title { font-size: 40px !important; }
          .tn-world-map { padding: 10px 8px !important; }
        }

        /* ===== STRIP KATEGORI + LATEST — desktop ===== */
        @media (min-width: 900px) {
          .tn-strip-grid { grid-template-columns: repeat(4, 1fr) !important; gap: 14px !important; }
          .tn-latest-list { display: grid; grid-template-columns: 1fr 1fr; column-gap: 40px; }
        }

        /* ===== FEED — 2 kolom di layar sangat lebar ===== */
        @media (min-width: 1440px) {
          .tn-feed-columns {
            column-count: 2;
            column-gap: 32px;
          }
          .tn-feed-columns > * {
            break-inside: avoid;
            -webkit-column-break-inside: avoid;
            margin-bottom: 4px;
          }
        }
      `}</style>
    </>
  );
};

export default Home;

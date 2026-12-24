import React, { useEffect, useMemo } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { NewsArticle } from '../types';
import HeroCard from '../components/HeroCard';
import { TopStoriesRow, CategoryChips, ExploreTitle, pickTopStories } from '../components/ExploreRows';
import TimelineCards from '../components/TimelineCards';
import NewsletterStrip from '../components/NewsletterStrip';
import { getTimeline, dayLabel, formatClock, TimelineItem } from '../timeline';
import { UI, TX } from '../theme';

interface TimelinePageProps { articles: NewsArticle[]; }

// Halaman News Timeline: /timeline/:id — judul-judul update dari awal sampai sekarang.
// Klik judul = buka artikel lengkap (gambar, judul, isi, dan semua fitur baca).
const TimelinePage: React.FC<TimelinePageProps> = ({ articles }) => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const timeline = useMemo(() => getTimeline(articles, id), [articles, id]);

  useEffect(() => { window.scrollTo(0, 0); }, [id]);

  if (!timeline) return <Navigate to="/" replace />;

  // Terbaru di ATAS, awal di bawah — biar timeline panjang nggak perlu scroll jauh buat lihat update terakhir
  const items = [...timeline.items].reverse();
  const latest = items[0];
  const topStories = pickTopStories(articles, items.map(i => i.articleId));
  const lastKey = latest.key;
  const firstKey = items[items.length - 1].key;

  // Kelompok per hari (urutan terbaru -> awal)
  const groups: { day: string; list: TimelineItem[] }[] = [];
  items.forEach(it => {
    const d = dayLabel(it.at);
    const g = groups[groups.length - 1];
    if (g && g.day === d) g.list.push(it); else groups.push({ day: d, list: [it] });
  });

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;900&family=Share+Tech+Mono&display=swap" rel="stylesheet" />
      <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>

        {/* HERO PENUH */}
        <HeroCard
          image={latest.imageUrl}
          tags={['News Timeline', `${items.length} update`]}
          eyebrow={timeline.title}
          title={latest.title}
          summary={latest.summary}
          cta="Baca Berita Terbaru →"
          meta={`${dayLabel(latest.at) === 'Hari ini' ? 'Hari ini' : dayLabel(latest.at)} · ${formatClock(latest.at)}`}
          backLabel="Beranda"
          onClick={() => navigate(`/news/${latest.articleId}`)}
        />

        <div style={{ background: 'var(--bg)', padding: '8px 20px 80px', position: 'relative', zIndex: 2 }}>
          <div className="sp-container">
            <TopStoriesRow items={topStories} />
            <CategoryChips articles={articles} />

            <ExploreTitle label={`Kronologi · ${items.length} update`} />
            {groups.map(g => (
              <div key={g.day} style={{ marginBottom: '28px' }}>
                <div style={{ ...TX.title, fontSize: '15px', paddingBottom: '8px', marginBottom: '16px', borderBottom: '1px solid var(--line)' }}>{g.day}</div>
                <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {g.list.map((it, idx) => {
                    const isLast = it.key === lastKey;
                    const lastInGroup = idx === g.list.length - 1;
                    return (
                      <li key={it.key} style={{ position: 'relative', padding: `0 0 ${lastInGroup ? 0 : 24}px 30px` }}>
                        {!lastInGroup && <span style={{ position: 'absolute', left: '5px', top: '16px', bottom: '-2px', width: '1px', background: '#2a2a2a' }} />}
                        <span style={{ position: 'absolute', left: 0, top: '4px', width: '11px', height: '11px', borderRadius: '50%', border: `1px solid ${isLast ? '#3dff8b' : '#777'}`, background: isLast ? '#3dff8b' : '#777', boxShadow: isLast ? '0 0 0 4px rgba(61,255,139,0.15)' : 'none', animation: isLast ? 'tn-pulse 2s ease-in-out infinite' : 'none' }} />
                        <time style={{ ...TX.meta, ...TX.num, fontWeight: 500, display: 'block', color: isLast ? '#3dff8b' : UI.textDim, marginBottom: '4px' }}>{formatClock(it.at)}{isLast ? ' · Terbaru' : it.key === firstKey ? ' · Awal' : ''}</time>
                        <div onClick={() => navigate(`/news/${it.articleId}`)} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', cursor: 'pointer' }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <span style={{ ...TX.meta, display: 'block', marginBottom: '4px' }}>{it.category}</span>
                            <span style={{ ...TX.title, display: 'block' }}>{it.title}</span>
                            <span style={{ ...TX.action, display: 'block', marginTop: '8px' }}>Baca artikel →</span>
                          </div>
                          {it.imageUrl && <img src={it.imageUrl} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" style={{ width: '88px', height: '66px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }} />}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}

            <div style={{ marginTop: '36px' }}>
              <TimelineCards articles={articles} excludeId={timeline.id} title="Timeline Lain" hours={24 * 365} inline />
            </div>

            <NewsletterStrip />
          </div>
        </div>
      </div>

      <style>{`
        @keyframes tn-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        .sp-container { max-width: 680px; margin: 0 auto; width: 100%; box-sizing: border-box; }
        @media (min-width: 1024px) {
          .ex-sec { font-size: 22px !important; }
        }
      `}</style>
    </>
  );
};

export default TimelinePage;

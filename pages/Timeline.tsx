import React, { useEffect, useMemo } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { NewsArticle } from '../types';
import HeroCard from '../components/HeroCard';
import { TopStoriesRow, CategoryChips, ExploreTitle } from '../components/ExploreRows';
import TimelineCards from '../components/TimelineCards';
import { useTopStories } from '../services/topStories';
import CompactList from '../components/CompactList';
import NewsletterStrip from '../components/NewsletterStrip';
import { getTimeline, dayLabel, formatClock, TimelineItem } from '../timeline';
import { UI } from '../theme';
import { ViewsBadge } from '../components/NewsCard';

interface TimelinePageProps { articles: NewsArticle[]; }

// Halaman News Timeline: /timeline/:id — judul-judul update dari awal sampai sekarang.
// Klik judul = buka artikel lengkap (gambar, judul, isi, dan semua fitur baca).
const TimelinePage: React.FC<TimelinePageProps> = ({ articles }) => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const timeline = useMemo(() => getTimeline(articles, id), [articles, id]);

  useEffect(() => { window.scrollTo(0, 0); }, [id]);
  const skipIds = timeline ? timeline.items.map(i => i.articleId) : [];
  const topStories = useTopStories(articles, skipIds);

  if (!timeline) return <Navigate to="/" replace />;

  // Terbaru di ATAS, awal di bawah — biar timeline panjang nggak perlu scroll jauh buat lihat update terakhir
  const items = [...timeline.items].reverse();
  const latest = items[0];
  const others = articles.filter(a => a.articleType !== 'deepdive' && !items.some(i => i.articleId === a.id)).slice(0, 5);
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
          cta="Baca Berita Terbaru"
          articleId={latest.articleId}
          meta={`${dayLabel(latest.at) === 'Hari ini' ? 'Hari ini' : dayLabel(latest.at)}, ${formatClock(latest.at)}`}
          backLabel="Beranda"
          onClick={() => navigate(`/news/${latest.articleId}`)}
        />

        <div style={{ background: 'var(--bg)', padding: '8px 20px 80px', position: 'relative', zIndex: 2 }}>
          <div className="sp-container">
            <TopStoriesRow items={topStories} />
            <CategoryChips articles={articles} />

            <ExploreTitle label={`Kronologi, ${items.length} update`} />
            <div style={{ position: 'relative', fontFamily: UI.font, marginBottom: '32px' }}>
              <div aria-hidden="true" style={{ position: 'absolute', left: '25px', top: '12px', bottom: '40px', width: '2px', background: 'var(--mute)', opacity: 0.45 }} />
              {groups.map(g => (
                <div key={g.day}>
                  <span style={{ position: 'relative', display: 'inline-block', fontSize: '13px', color: 'var(--bg)', background: 'var(--text)', borderRadius: '999px', padding: '8px 16px', marginBottom: '14px' }}>{g.day}</span>
                  {g.list.map(it => (
                    <div key={it.key} style={{ position: 'relative', display: 'grid', gridTemplateColumns: '52px minmax(0,1fr)', gap: '10px', paddingBottom: '16px' }}>
                      <span style={{ alignSelf: 'start', marginTop: '14px', textAlign: 'center', fontSize: '11px', color: UI.text, background: 'var(--surface2)', borderRadius: '999px', padding: '7px 0', fontVariantNumeric: 'tabular-nums' }}>{formatClock(it.at)}</span>
                      <div onClick={() => navigate(`/news/${it.articleId}`)} role="link" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') navigate(`/news/${it.articleId}`); }} style={{ background: 'var(--surface)', borderRadius: '24px', overflow: 'hidden', cursor: 'pointer' }}>
                        {it.imageUrl && <img src={it.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' }} />}
                        <div style={{ padding: '12px 14px 14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px', color: UI.textMute, marginBottom: '8px' }}>
                            <span>{it.key === lastKey ? 'Terbaru' : it.key === firstKey ? 'Awal' : it.category}</span>
                            <span style={{ marginLeft: 'auto' }}><ViewsBadge articleId={it.articleId} /></span>
                          </div>
                          <div style={{ fontSize: '15px', lineHeight: 1.45, color: UI.text }}>{it.title}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <NewsletterStrip />

            <div style={{ marginTop: '36px' }}>
              <TimelineCards articles={articles} excludeId={timeline.id} title="Timeline Lain" inline />
            </div>
            {others.length > 0 && (
              <>
                <ExploreTitle label="Berita Lainnya" />
                <CompactList articles={others} />
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes tn-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        .sp-container { max-width: 680px; margin: 0 auto; width: 100%; box-sizing: border-box; }

      `}</style>
    </>
  );
};

export default TimelinePage;

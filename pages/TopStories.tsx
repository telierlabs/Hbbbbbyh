import { ViewsBadge } from '../components/NewsCard';
import BackPill from '../components/BackPill';
import React from 'react';
import { Link } from 'react-router-dom';
import { NewsArticle } from '../types';

interface TopStoriesPageProps { articles: NewsArticle[]; }

// Halaman ini berlatar PUTIH, jadi teksnya memakai abu GELAP (bukan abu muda yang sulit dibaca)
const THEME = { text: 'var(--text)', muted: 'var(--dim)', faint: 'var(--mute)', border: 'var(--line)' };
const m: React.CSSProperties = { fontFamily: "'Montserrat', sans-serif" };

const getRelativeTime = (dateStr: string): string => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000), hours = Math.floor(mins / 60), days = Math.floor(hours / 24);
  if (mins < 1) return 'Baru saja';
  if (mins < 60) return `${mins} menit lalu`;
  if (hours < 24) return `${hours} jam lalu`;
  if (days === 1) return 'Kemarin';
  return `${days} hari lalu`;
};

// Halaman "Lihat Semua" dari Top Stories — dibuka lewat link di Home.tsx
const TopStoriesPage: React.FC<TopStoriesPageProps> = ({ articles }) => {
  // Artikel pertama (index 0) dipakai sebagai hero di Home, jadi di sini mulai dari index 1
  const items = articles.slice(1);

  return (
    <div className="tn-wide" style={{ maxWidth: '720px', margin: '0 auto', padding: '24px 20px 80px', background: 'var(--bg)', minHeight: '100vh' }}>
      <div style={{ marginBottom: '14px' }}><BackPill /></div>
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;900&family=Share+Tech+Mono&display=swap" rel="stylesheet" />
      <h1 style={{ ...m, fontSize: '24px', fontWeight: 600, color: THEME.text, marginBottom: '20px' }}>Top Stories</h1>

      {items.length === 0 ? (
        <div style={{ padding: '80px 0', textAlign: 'center' }}>
          <p style={{ ...m, color: THEME.muted, fontSize: '16px' }}>Belum ada berita.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '20px 12px' }}>
          {items.map(article => (
            <Link key={article.id} to={`/news/${article.id}`} style={{ textDecoration: 'none' }}>
              <div>
                <div style={{ position: 'relative', width: '100%', paddingTop: '72%', borderRadius: '20px', overflow: 'hidden', marginBottom: '10px', background: 'var(--surface)' }}>
                  <img
                    src={article.imageUrl}
                    alt={article.title}
                    loading="lazy"
                   
                    referrerPolicy="no-referrer"
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                <span style={{ ...m, fontSize: '13px', fontWeight: 500, color: THEME.faint }}>{article.category}</span>
                <p style={{ ...m, fontSize: '14px', fontWeight: 600, color: THEME.text, lineHeight: 1.4, margin: '4px 0 0', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {article.title}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px' }}>
                  <span style={{ ...m, fontSize: '13px', color: THEME.faint }}>{getRelativeTime(article.publishedAt)}</span>
                  <ViewsBadge articleId={article.id} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default TopStoriesPage;

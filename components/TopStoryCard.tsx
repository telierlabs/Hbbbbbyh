import React from 'react';
import { useNavigate } from 'react-router-dom';
import { NewsArticle } from '../types';
import { CardActions, Person, ViewsBadge } from './NewsCard';
import { UI } from '../theme';

const m: React.CSSProperties = { fontFamily: "'Montserrat', sans-serif" };

// Kartu Top Stories yang sama di semua halaman.
const TopStoryCard: React.FC<{ article: NewsArticle; rank: number }> = ({ article, rank }) => {
  const navigate = useNavigate();
  return (
    <div onClick={() => navigate(`/news/${article.id}`)}
      style={{ flexShrink: 0, scrollSnapAlign: 'start', width: '250px', background: 'var(--surface)', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', cursor: 'pointer' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ ...m, fontSize: '18px', color: 'var(--mute)' }}>{rank}</span>
        <CardActions article={article} />
      </div>
      <div style={{ ...m, fontSize: '13px', color: UI.text, lineHeight: 1.55, minHeight: '61px', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{article.title}</div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginTop: 'auto' }}>
        <Person name={article.author} />
        <ViewsBadge articleId={article.id} />
      </div>
    </div>
  );
};

export default TopStoryCard;

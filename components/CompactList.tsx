import React from 'react';
import { useNavigate } from 'react-router-dom';
import { NewsArticle } from '../types';
import { CardActions, ViewsBadge } from './NewsCard';
import { timeAgo } from '../timeline';
import { UI } from '../theme';

// Daftar ringkas (Latest): judul + foto kecil dalam satu bungkus, jauh lebih hemat tempat daripada kartu besar.
const CompactList: React.FC<{ articles: NewsArticle[] }> = ({ articles }) => {
  const navigate = useNavigate();
  return (
    <div className="tn-compact" style={{ background: 'var(--surface)', borderRadius: '24px', padding: '6px 14px', fontFamily: UI.font }}>
      {articles.map(a => (
        <div key={a.id} role="link" tabIndex={0} onClick={() => navigate(`/news/${a.id}`)} onKeyDown={e => { if (e.key === 'Enter') navigate(`/news/${a.id}`); }}
          style={{ padding: '12px 0', cursor: 'pointer' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '12px', color: UI.textMute, marginBottom: '5px' }}>{a.category}, {timeAgo(a.publishedAt)} lalu</div>
              <div style={{ fontSize: '14px', lineHeight: 1.45, color: UI.text, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{a.title}</div>
            </div>
            <img src={a.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" style={{ width: '76px', height: '76px', borderRadius: '18px', objectFit: 'cover', background: 'var(--surface2)', flexShrink: 0 }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }} onClick={e => e.stopPropagation()}>
            <ViewsBadge articleId={a.id} />
            <CardActions article={a} />
          </div>
        </div>
      ))}
    </div>
  );
};

export default CompactList;

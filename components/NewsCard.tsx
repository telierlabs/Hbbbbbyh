import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ListenIcon, ShareIconButton } from './ArticleActions';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
import { NewsArticle } from '../types';
import { fetchViews, formatViews, saveBookmark, removeBookmark, isBookmarked, BookmarkItem } from '../services/articleService';

export type CardVariant = 'featured' | 'small' | 'horizontal' | 'feed' | 'default';
interface NewsCardProps { article: NewsArticle; variant?: CardVariant; }

const m: React.CSSProperties = { fontFamily: "'Montserrat', sans-serif" };
export const metaStyle: React.CSSProperties = { ...m, fontSize: '13px', fontWeight: 500, color: 'var(--dim)' };

const getRelativeTime = (dateStr: string): string => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000), hours = Math.floor(mins / 60), days = Math.floor(hours / 24);
  if (mins < 60) return `${mins} menit lalu`;
  if (hours < 24) return `${hours} jam lalu`;
  if (days === 1) return 'Kemarin';
  return `${days} hari lalu`;
};

const formatDate = (dateStr: string) => {
  const d = new Date(dateStr);
  const months = ['JAN','FEB','MAR','APR','MEI','JUN','JUL','AGS','SEP','OKT','NOV','DES'];
  return `${d.getDate().toString().padStart(2,'0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
};

export const Person: React.FC<{ name: string }> = ({ name }) => (
  <span style={{ ...m, display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--mute)', minWidth: 0 }}>
    <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8} style={{ flexShrink: 0 }}><path strokeLinecap="round" d="M12 11a4 4 0 100-8 4 4 0 000 8zM5 21a7 7 0 0114 0" /></svg>
    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
  </span>
);

const Badge: React.FC<{ cat: string }> = ({ cat }) => (
  <span style={{ ...m, fontSize: '10px', color: '#fff', padding: '5px 10px', borderRadius: '999px', background: 'rgba(0,0,0,0.65)', display: 'inline-block', maxWidth: '100%', boxSizing: 'border-box', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
    {cat}
  </span>
);

export const ViewsBadge: React.FC<{ articleId: string; color?: string }> = ({ articleId, color = 'var(--mute)' }) => {
  const [views, setViews] = useState<number | null>(null);
  useEffect(() => { fetchViews(articleId).then(setViews); }, [articleId]);
  if (views === null) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      <svg width="12" height="12" fill="none" stroke={color} viewBox="0 0 24 24" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
      </svg>
      <span style={{ ...m, fontSize: '11px', color }}>{formatViews(views)}</span>
    </div>
  );
};

export const BmBtn: React.FC<{ article: NewsArticle; style?: React.CSSProperties }> = ({ article, style }) => {
  const [saved, setSaved] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setUserId(user?.uid || null);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    isBookmarked(userId, article.id).then(setSaved);
  }, [userId, article.id]);

  useEffect(() => {
    const sync = () => {
      if (!userId) isBookmarked(null, article.id).then(setSaved);
    };
    window.addEventListener('bookmarks-updated', sync);
    return () => window.removeEventListener('bookmarks-updated', sync);
  }, [userId, article.id]);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (loading) return;

    const prevSaved = saved;
    setSaved(!saved);
    setLoading(true);

    try {
      if (prevSaved) {
        await removeBookmark(userId, article.id);
      } else {
        const item: BookmarkItem = {
          id: article.id,
          title: article.title,
          category: article.category,
          imageUrl: article.imageUrl,
          publishedAt: article.publishedAt,
          author: article.author,
          savedAt: Date.now(),
        };
        await saveBookmark(userId, item);
      }
      window.dispatchEvent(new Event('bookmarks-updated'));
    } catch (err) {
      setSaved(prevSaved);
      console.error('Bookmark toggle error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={toggle}
      disabled={loading}
      style={{
        width: '36px', height: '36px', borderRadius: '50%', margin: '-6px -8px -6px 0',
        border: 'none',
        background: saved ? 'var(--surface2)' : 'transparent',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: loading ? 'wait' : 'pointer',
        color: saved ? 'var(--text)' : 'var(--mute)',
        transition: 'all 0.2s', flexShrink: 0,
        opacity: loading ? 0.6 : 1,
        ...style,
      }}
    >
      <svg width="17" height="17" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    </button>
  );
};

// Dengarkan + bagikan + simpan.
// spread = baris sendiri (kartu sempit): dua ikon di kiri, simpan di kanan.
export const CardActions: React.FC<{ article: NewsArticle; spread?: boolean }> = ({ article, spread }) => {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0, ...(spread ? { margin: '6px -8px -6px -9px' } : { margin: '-6px -8px -6px 0' }) }}>
      <ListenIcon article={article} />
      <ShareIconButton article={article} />
      <BmBtn article={article} style={{ margin: spread ? '0 0 0 auto' : 0 }} />
    </div>
  );
};

const SmallCard: React.FC<{ article: NewsArticle }> = ({ article }) => (
  <Link to={`/news/${article.id}`} style={{ textDecoration: 'none', display: 'block', height: '100%' }} className="group">
    <div style={{ background: 'var(--surface)', borderRadius: '20px', overflow: 'hidden', transition: 'border-color 0.25s', height: '100%' }}>
      <div style={{ position: 'relative', width: '100%', paddingTop: '68%', overflow: 'hidden' }}>
        <img src={article.imageUrl} alt={article.title} referrerPolicy="no-referrer"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s' }}
          className="group-hover:scale-[1.05]" />
        <div style={{ position: 'absolute', top: '8px', left: '8px', right: '8px' }}><Badge cat={article.category} /></div>
      </div>
      <div style={{ padding: '10px 12px 12px' }}>
        <div style={{ ...m, fontSize: '13px', fontWeight: 600, color: 'var(--text)', lineHeight: 1.4, marginBottom: '10px', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{article.title}</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ ...m, fontSize: '11px', color: 'var(--mute)' }}>{getRelativeTime(article.publishedAt)}</span>
            <ViewsBadge articleId={article.id} />
          </div>
          <CardActions article={article} spread />
        </div>
      </div>
    </div>
  </Link>
);

// Kartu besar (Berita Lainnya): foto, judul, penulis, tanggal, lalu baris ikon.
const FeedCard: React.FC<{ article: NewsArticle }> = ({ article }) => (
  <Link to={`/news/${article.id}`} style={{ textDecoration: 'none', display: 'block', height: '100%', background: 'var(--surface)', borderRadius: '24px', overflow: 'hidden' }}>
    <div style={{ position: 'relative' }}>
      <img src={article.imageUrl} alt={article.title} referrerPolicy="no-referrer" loading="lazy" decoding="async" style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' }} />
      <div style={{ position: 'absolute', top: '12px', left: '12px' }}><Badge cat={article.articleType === 'deepdive' ? 'Deep Dive' : article.category} /></div>
    </div>
    <div style={{ padding: '14px 16px 12px' }}>
      <div style={{ ...m, fontSize: '16px', color: 'var(--text)', lineHeight: 1.45, marginBottom: '12px', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{article.title}</div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        <Person name={article.author} />
        <span style={{ ...m, fontSize: '11px', color: 'var(--mute)', whiteSpace: 'nowrap' }}>{formatDate(article.publishedAt)}, {new Date(article.publishedAt).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '8px' }}>
        <ViewsBadge articleId={article.id} />
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: 'auto', marginRight: '-8px' }}>
          <ListenIcon article={article} />
          <ShareIconButton article={article} />
          <BmBtn article={article} style={{ margin: 0 }} />
        </div>
      </div>
    </div>
  </Link>
);

const NewsCard: React.FC<NewsCardProps> = ({ article, variant = 'default' }) => {
  if (variant === 'small') return <SmallCard article={article} />;
  return <div style={{ marginBottom: '12px', height: variant === 'feed' ? '100%' : undefined }}><FeedCard article={article} /></div>;
};

export default NewsCard;

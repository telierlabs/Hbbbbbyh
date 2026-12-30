import React, { useState } from 'react';
import { NewsArticle } from '../types';
import NewsCard from './NewsCard';
import AutoMore from './AutoMore';
import NewsletterStrip from './NewsletterStrip';
import { CategoryChips } from './ExploreRows';
import { TX } from '../theme';

const Title: React.FC<{ label: string }> = ({ label }) => <div style={{ marginBottom: '14px' }}><span style={TX.sec}>{label}</span></div>;
const Cards: React.FC<{ items: NewsArticle[] }> = ({ items }) => (
  <div className="tn-cards" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
    {items.map(a => <NewsCard key={a.id} article={a} variant="horizontal" />)}
  </div>
);

// Urutan halaman peta: 3 terbaru, (pilih negara), kategori, beberapa berita, newsletter, sisanya.
const MixedFeed: React.FC<{ items: NewsArticle[]; title: string; all: NewsArticle[]; middle?: React.ReactNode; empty: string }> = ({ items, title, all, middle, empty }) => {
  const [limit, setLimit] = useState(8);
  // berita negara ini habis? sambung dengan berita lain supaya halaman tidak buntu
  const ids = new Set(items.map(a => a.id));
  const extra = all.filter(a => a.articleType !== 'deepdive' && !ids.has(a.id));
  const top = items.slice(0, 3);
  const rest = [...items.slice(3), ...extra];
  const some = rest.slice(0, 3);
  const later = rest.slice(3);
  return (
    <>
      <div style={{ marginTop: '28px' }}>
        <Title label={title} />
        {top.length ? <Cards items={top} /> : <p style={{ ...TX.desc, background: 'var(--surface)', borderRadius: '24px', padding: '28px 16px', textAlign: 'center', margin: 0 }}>{empty}</p>}
      </div>
      {middle}
      <CategoryChips articles={all} />
      {some.length > 0 && (<div style={{ marginBottom: '32px' }}><Title label="Berita Lainnya" /><Cards items={some} /></div>)}
      <NewsletterStrip />
      {later.length > 0 && (
        <div style={{ marginTop: '32px' }}>
          <Cards items={later.slice(0, limit)} />
          {later.length > limit && <AutoMore onMore={() => setLimit(n => n + 8)} />}
        </div>
      )}
    </>
  );
};

export default MixedFeed;

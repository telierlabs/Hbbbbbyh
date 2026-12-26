import BackPill from '../components/BackPill';
import React, { useEffect, useMemo, useState } from 'react';
import { NewsArticle } from '../types';
import { getArticleCountry } from '../countries';
import Globe from '../components/Globe';
import MixedFeed from '../components/MixedFeed';
import CountryRow from '../components/CountryRow';

interface WorldProps { articles: NewsArticle[]; }

const World: React.FC<WorldProps> = ({ articles }) => {

  useEffect(() => { window.scrollTo(0, 0); }, []);

  // Jumlah berita per negara: tag dari Admin, atau terdeteksi otomatis dari judul/ringkasan
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    articles.forEach(a => {
      const code = getArticleCountry(a);
      if (code) c[code] = (c[code] || 0) + 1;
    });
    return c;
  }, [articles]);

  // Berita terbaru dunia = semua berita (Deep Dive punya halamannya sendiri)
  const latest = useMemo(() => articles.filter(a => a.articleType !== 'deepdive'), [articles]);

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;900&family=Share+Tech+Mono&display=swap" rel="stylesheet" />
      <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>

        <div className="tn-split">
        <div className="wd-container tn-split-side" style={{ padding: 'calc(72px + env(safe-area-inset-top, 0px)) 12px 28px' }}>
      <div style={{ marginBottom: '14px' }}><BackPill /></div>
          <Globe counts={counts} title="Global News Map" />
        </div>

        <div className="tn-split-main" style={{ background: 'var(--bg)', padding: '0 20px 80px', position: 'relative', zIndex: 2 }}>
          <div className="wd-container">

            <MixedFeed title="Berita Terbaru" items={latest.slice(0, 3)} all={latest} empty="Belum ada berita." middle={<CountryRow counts={counts} />} />
          </div>
        </div>
        </div>
      </div>

      <style>{`
        @keyframes tn-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        div::-webkit-scrollbar { display: none; }

        .wd-container { max-width: 600px; margin: 0 auto; width: 100%; box-sizing: border-box; }
        @media (min-width: 640px) { .wd-container { max-width: 720px; } }


        .wd-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
        @media (min-width: 640px) { .wd-grid { grid-template-columns: repeat(3, 1fr); gap: 12px; } }


      `}</style>
    </>
  );
};

export default World;

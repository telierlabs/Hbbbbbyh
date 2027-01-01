import React, { useEffect, useMemo, useState } from 'react';
import { NewsArticle } from '../types';
import { COUNTRIES, getArticleCountry } from '../countries';
import Globe from '../components/Globe';
import NewsCard from '../components/NewsCard';
import TopStoryCard from '../components/TopStoryCard';
import CountryShape from '../components/CountryShape';
import AutoMore from '../components/AutoMore';
import BackPill from '../components/BackPill';
import { useNavigate } from 'react-router-dom';
import { useTopStories } from '../services/topStories';
import { UI, TX } from '../theme';

const Title: React.FC<{ label: string }> = ({ label }) => <div style={{ margin: '28px 0 14px' }}><span style={TX.sec}>{label}</span></div>;

const World: React.FC<{ articles: NewsArticle[] }> = ({ articles }) => {
  const navigate = useNavigate();
  const [limit, setLimit] = useState(6);
  useEffect(() => { window.scrollTo(0, 0); }, []);

  // Jumlah berita per negara: tag dari Admin, atau terdeteksi otomatis dari judul/ringkasan
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    articles.forEach(a => { const code = getArticleCountry(a); if (code) c[code] = (c[code] || 0) + 1; });
    return c;
  }, [articles]);
  const latest = useMemo(() => articles.filter(a => a.articleType !== 'deepdive'), [articles]);
  const top = useTopStories(latest, [], 5);
  const countries = [...COUNTRIES].sort((a, b) => (counts[b.code] || 0) - (counts[a.code] || 0));
  const rest = latest.slice(3);

  return (
    <div className="tn-wide" style={{ maxWidth: 720, margin: '0 auto', boxSizing: 'border-box', padding: 'calc(72px + env(safe-area-inset-top, 0px)) 14px 48px', fontFamily: UI.font, color: UI.text }}>
      <div style={{ marginBottom: 14 }}><BackPill /></div>
      <Globe counts={counts} title="Peta Dunia" />

      {top.length > 0 && (<>
        <Title label="Top News" />
        <div style={{ display: 'flex', gap: 12, overflowX: 'auto', scrollSnapType: 'x proximity' }}>
          {top.map((a, i) => <TopStoryCard key={a.id} article={a} rank={i + 1} />)}
        </div>
      </>)}

      <Title label="Berita Terbaru" />
      {latest.length === 0 && <p style={{ ...TX.desc, background: 'var(--surface)', borderRadius: 24, padding: 24, textAlign: 'center', margin: 0 }}>Belum ada berita.</p>}
      <div className="tn-cards" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {latest.slice(0, 3).map(a => <NewsCard key={a.id} article={a} variant="horizontal" />)}
      </div>

      <Title label="Pilih Negara" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 10 }}>
        {countries.map(c => (
          <button key={c.code} type="button" onClick={() => navigate(`/world/${c.code}`)}
            style={{ minWidth: 0, textAlign: 'left', border: 'none', borderRadius: 24, background: 'var(--surface)', padding: 16, cursor: 'pointer', fontFamily: UI.font, color: UI.text }}>
            <CountryShape code={c.code} height={64} />
            <span style={{ display: 'block', fontSize: 14, marginTop: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</span>
            <span style={{ display: 'block', fontSize: 12, color: UI.textMute, marginTop: 4 }}>{counts[c.code] ? `${counts[c.code]} berita` : 'Belum ada berita'}</span>
          </button>
        ))}
      </div>

      {rest.length > 0 && (<>
        <Title label="Berita Lainnya" />
        <div className="tn-cards" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {rest.slice(0, limit).map(a => <NewsCard key={a.id} article={a} variant="horizontal" />)}
        </div>
        {rest.length > limit && <AutoMore onMore={() => setLimit(n => n + 8)} />}
      </>)}
    </div>
  );
};

export default World;

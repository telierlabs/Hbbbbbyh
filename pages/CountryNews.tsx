import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { NewsArticle } from '../types';
import { getCountry, getArticleCountry } from '../countries';
import Globe from '../components/Globe';
import TopStoryCard from '../components/TopStoryCard';
import AutoMore from '../components/AutoMore';
import { useTopStories } from '../services/topStories';
import CountryRow from '../components/CountryRow';
import { goTo } from '../services/nav';
import NewsCard from '../components/NewsCard';
import { UI, TX } from '../theme';

interface CountryNewsProps { articles: NewsArticle[]; }

const m: React.CSSProperties = { fontFamily: UI.font };

const pill: React.CSSProperties = { ...m, background: 'var(--surface)', border: 'none', borderRadius: '999px', minHeight: '40px', padding: '0 18px', fontSize: '13px', color: UI.text, cursor: 'pointer' };

const SecTitle: React.FC<{ label: string }> = ({ label }) => (
  <div style={{ marginBottom: '14px' }}><span style={TX.sec}>{label}</span></div>
);

const CountryNews: React.FC<CountryNewsProps> = ({ articles }) => {
  const navigate = useNavigate();
  const { countryCode } = useParams<{ countryCode: string }>();
  const country = getCountry(countryCode);

  useEffect(() => { window.scrollTo(0, 0); }, [countryCode]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    articles.forEach(a => { const code = getArticleCountry(a); if (code) c[code] = (c[code] || 0) + 1; });
    return c;
  }, [articles]);

  const inCountry = useMemo(() => articles.filter(a => !!country && getArticleCountry(a) === country.code), [articles, country]);
  const regular = useMemo(() => inCountry.filter(a => a.articleType !== 'deepdive'), [inCountry]);
  const deepDives = inCountry.filter(a => a.articleType === 'deepdive');

  const top = useTopStories(regular, [], 5);
  const [limit, setLimit] = useState(6);
  useEffect(() => { setLimit(6); }, [countryCode]);

  if (!country) return <Navigate to="/world" replace />;

  return (
    <div className="tn-narrow tn-split" style={{ maxWidth: '720px', margin: '0 auto', boxSizing: 'border-box', padding: 'calc(72px + env(safe-area-inset-top, 0px)) 14px 40px' }}>
      <div className="tn-split-side">
      <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
        <button type="button" onClick={() => goTo(navigate, '/')} style={pill}>Beranda</button>
        <button type="button" onClick={() => goTo(navigate, '/world')} style={pill}>Peta dunia</button>
      </div>
      <Globe key={country.code} counts={counts} focus={country.code} title={country.name}
        onSame={() => document.getElementById('cn-news')?.scrollIntoView({ behavior: 'smooth' })} />
      </div>
      <div className="tn-split-main">
      <p id="cn-news" style={{ ...m, fontSize: '13px', color: UI.textMute, margin: '16px 0 0', scrollMarginTop: '80px' }}>Khusus berita {country.name}: {regular.length} berita, {deepDives.length} deep dive</p>

      {inCountry.length === 0 && <p style={{ ...TX.desc, background: 'var(--surface)', borderRadius: '24px', padding: '28px 16px', textAlign: 'center' }}>Belum ada berita untuk {country.name}.</p>}
      {top.length > 1 && (
        <div style={{ marginTop: '28px' }}>
          <SecTitle label="Top News" />
          <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', scrollSnapType: 'x proximity' }}>
            {top.map((a, i) => <TopStoryCard key={a.id} article={a} rank={i + 1} />)}
          </div>
        </div>
      )}
      {regular.length > 0 && (
        <div style={{ marginTop: '28px' }}>
          <SecTitle label="Berita Terbaru" />
          <div className="tn-cards" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {regular.slice(0, limit).map(a => <NewsCard key={a.id} article={a} variant="horizontal" />)}
          </div>
          {regular.length > limit && <AutoMore onMore={() => setLimit(n => n + 8)} />}
        </div>
      )}
      {deepDives.length > 0 && (
        <div style={{ marginTop: '32px' }}>
          <SecTitle label={`Deep Dive ${country.name}`} />
          <div className="tn-cards" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {deepDives.map(a => <NewsCard key={a.id} article={a} variant="horizontal" />)}
          </div>
        </div>
      )}
      <CountryRow counts={counts} skip={country.code} title="Negara Lain" />
      </div>
    </div>
  );
};

export default CountryNews;

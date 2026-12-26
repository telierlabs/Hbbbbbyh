import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { NewsArticle } from '../types';
import { COUNTRIES, getCountry, getArticleCountry } from '../countries';
import Globe from '../components/Globe';
import ArticleFeed from '../components/ArticleFeed';
import NewsCard from '../components/NewsCard';
import AutoMore from '../components/AutoMore';
import { UI, TX } from '../theme';

interface CountryNewsProps { articles: NewsArticle[]; }

const PAGE = 8;
const m: React.CSSProperties = { fontFamily: UI.font };

const pill: React.CSSProperties = { ...m, background: 'var(--surface)', border: 'none', borderRadius: '999px', minHeight: '40px', padding: '0 18px', fontSize: '13px', color: UI.text, cursor: 'pointer' };

const SecTitle: React.FC<{ label: string }> = ({ label }) => (
  <div style={{ marginBottom: '14px' }}><span style={TX.sec}>{label}</span></div>
);

const CountryNews: React.FC<CountryNewsProps> = ({ articles }) => {
  const navigate = useNavigate();
  const { countryCode } = useParams<{ countryCode: string }>();
  const country = getCountry(countryCode);
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => { window.scrollTo(0, 0); setLimit(PAGE); }, [countryCode]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    articles.forEach(a => { const code = getArticleCountry(a); if (code) c[code] = (c[code] || 0) + 1; });
    return c;
  }, [articles]);

  const inCountry = useMemo(() => articles.filter(a => !!country && getArticleCountry(a) === country.code), [articles, country]);
  const regular = inCountry.filter(a => a.articleType !== 'deepdive');
  const deepDives = inCountry.filter(a => a.articleType === 'deepdive');

  if (!country) return <Navigate to="/world" replace />;

  const others = COUNTRIES.filter(c => c.code !== country.code).sort((a, b) => (counts[b.code] || 0) - (counts[a.code] || 0));

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto', boxSizing: 'border-box', padding: 'calc(72px + env(safe-area-inset-top, 0px)) 14px 40px' }}>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
        <button type="button" onClick={() => navigate('/')} style={pill}>← Beranda</button>
        <button type="button" onClick={() => navigate('/world')} style={pill}>Peta dunia</button>
      </div>
      <Globe key={country.code} counts={counts} focus={country.code} title={country.name}
        onSame={() => document.getElementById('cn-news')?.scrollIntoView({ behavior: 'smooth' })} />
      <p id="cn-news" style={{ ...m, fontSize: '13px', color: UI.textMute, margin: '16px 0 0', scrollMarginTop: '80px' }}>{regular.length} berita, {deepDives.length} deep dive</p>

      <div style={{ marginTop: '28px' }}>
        <SecTitle label={`Berita ${country.name}`} />
        {regular.length === 0 ? (
          <p style={{ ...TX.desc, background: 'var(--surface)', borderRadius: '24px', padding: '28px 16px', textAlign: 'center', margin: 0 }}>Belum ada berita untuk {country.name}.</p>
        ) : (
          <>
            <ArticleFeed items={regular.slice(0, limit)} />
            {regular.length > limit && <AutoMore onMore={() => setLimit(n => n + PAGE)} />}
          </>
        )}
      </div>

      {deepDives.length > 0 && (
        <div style={{ marginTop: '32px' }}>
          <SecTitle label={`Deep Dive ${country.name}`} />
          {deepDives.map(a => <NewsCard key={a.id} article={a} variant="horizontal" />)}
        </div>
      )}

      <div style={{ marginTop: '32px' }}>
        <SecTitle label="Negara Lain" />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {others.map(c => (
            <button key={c.code} type="button" onClick={() => navigate(`/world/${c.code}`)} style={{ ...m, minHeight: '40px', padding: '0 16px', border: 'none', borderRadius: '999px', background: 'var(--surface)', color: UI.text, fontSize: '14px', cursor: 'pointer' }}>
              {c.name} <span style={{ color: UI.textMute }}>{counts[c.code] || 0}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CountryNews;

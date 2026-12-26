import React, { useEffect, useMemo } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { NewsArticle } from '../types';
import { getCountry, getArticleCountry } from '../countries';
import Globe from '../components/Globe';
import MixedFeed from '../components/MixedFeed';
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
  const regular = inCountry.filter(a => a.articleType !== 'deepdive');
  const deepDives = inCountry.filter(a => a.articleType === 'deepdive');

  if (!country) return <Navigate to="/world" replace />;

  return (
    <div className="tn-narrow tn-split" style={{ maxWidth: '720px', margin: '0 auto', boxSizing: 'border-box', padding: 'calc(72px + env(safe-area-inset-top, 0px)) 14px 40px' }}>
      <div className="tn-split-side">
      <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
        <button type="button" onClick={() => goTo(navigate, '/')} style={pill}>← Beranda</button>
        <button type="button" onClick={() => goTo(navigate, '/world')} style={pill}>Peta dunia</button>
      </div>
      <Globe key={country.code} counts={counts} focus={country.code} title={country.name}
        onSame={() => document.getElementById('cn-news')?.scrollIntoView({ behavior: 'smooth' })} />
      </div>
      <div className="tn-split-main">
      <p id="cn-news" style={{ ...m, fontSize: '13px', color: UI.textMute, margin: '16px 0 0', scrollMarginTop: '80px' }}>{regular.length} berita, {deepDives.length} deep dive</p>

      <MixedFeed key={country.code} title={`Berita ${country.name}`} items={regular} all={articles} empty={`Belum ada berita untuk ${country.name}.`}
        middle={<>
          {deepDives.length > 0 && (
            <div style={{ marginTop: '32px' }}>
              <SecTitle label={`Deep Dive ${country.name}`} />
              {deepDives.map(a => <NewsCard key={a.id} article={a} variant="horizontal" />)}
            </div>
          )}
          <CountryRow counts={counts} skip={country.code} title="Negara Lain" />
        </>} />
      </div>
    </div>
  );
};

export default CountryNews;

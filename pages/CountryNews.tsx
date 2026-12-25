import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { NewsArticle } from '../types';
import { COUNTRIES, getCountry, getArticleCountry } from '../countries';
import Globe from '../components/Globe';
import ArticleFeed from '../components/ArticleFeed';
import NewsCard from '../components/NewsCard';

interface CountryNewsProps { articles: NewsArticle[]; }

const m: React.CSSProperties = { fontFamily: "'Montserrat', sans-serif" };
const mono: React.CSSProperties = { fontFamily: "'Share Tech Mono', monospace" };

// Jumlah berita yang tampil per "Muat lebih banyak"
const PAGE = 7;

const SecTitle: React.FC<{ label: string; right?: string }> = ({ label, right }) => (
  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '14px' }}>
    <span className="cn-sec" style={{ ...m, fontSize: '16px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text)' }}>{label}</span>
    {right && <span style={{ ...mono, fontSize: '11px', color: 'var(--dim)', letterSpacing: '0.1em' }}>{right}</span>}
  </div>
);

const CountryNews: React.FC<CountryNewsProps> = ({ articles }) => {
  const navigate = useNavigate();
  const { countryCode } = useParams<{ countryCode: string }>();
  const country = getCountry(countryCode);
  const [limit, setLimit] = useState(PAGE);

  // Pindah negara / buka halaman: balik ke atas
  useEffect(() => { window.scrollTo(0, 0); setLimit(PAGE); }, [countryCode]);

  // Hitungan berita per negara (untuk marker peta + chip negara lain)
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    articles.forEach(a => { const code = getArticleCountry(a); if (code) c[code] = (c[code] || 0) + 1; });
    return c;
  }, [articles]);

  const inCountry = useMemo(
    () => articles.filter(a => !!country && getArticleCountry(a) === country.code),
    [articles, country]
  );
  const regular = useMemo(() => inCountry.filter(a => a.articleType !== 'deepdive'), [inCountry]);
  const deepDives = useMemo(() => inCountry.filter(a => a.articleType === 'deepdive'), [inCountry]);

  const others = useMemo(
    () => COUNTRIES.filter(c => c.code !== country?.code).sort((a, b) => (counts[b.code] || 0) - (counts[a.code] || 0)),
    [country, counts]
  );

  // Kode negara tidak dikenal -> balik ke halaman World
  if (!country) return <Navigate to="/world" replace />;

  const chip: React.CSSProperties = {
    ...mono, flexShrink: 0, padding: '8px 14px', borderRadius: '999px', border: 'none',
    background: 'transparent', color: 'var(--dim)', fontSize: '11px', letterSpacing: '0.1em',
    textTransform: 'uppercase', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.2s',
  };

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;900&family=Share+Tech+Mono&display=swap" rel="stylesheet" />
      <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>

        <div className="cn-container" style={{ padding: 'calc(72px + env(safe-area-inset-top, 0px)) 20px 0' }}>
          <button type="button" onClick={() => navigate('/world')} style={{ ...m, background: 'var(--surface)', border: 'none', borderRadius: '999px', minHeight: '40px', padding: '0 16px', fontSize: '13px', color: 'var(--text)', cursor: 'pointer' }}>← Peta dunia</button>
          <h1 style={{ ...m, fontSize: '28px', lineHeight: 1.2, color: 'var(--text)', margin: '18px 0 6px' }}>{country.name}</h1>
          <p style={{ ...m, fontSize: '13px', color: 'var(--mute)', margin: '0 0 16px' }}>{regular.length} berita, {deepDives.length} deep dive</p>
        </div>
        <div className="cn-container" style={{ padding: '0 12px 28px' }}>
          <Globe key={country.code} focus={country.code} counts={counts} title={`Peta ${country.name}`} />
        </div>

        <div style={{ background: 'var(--bg)', padding: '0 20px 80px', position: 'relative', zIndex: 2 }}>
          <div className="cn-container">

            {/* BERITA TERBARU {NEGARA} */}
            <SecTitle label={`Berita ${country.name}`} right={regular.length > 0 ? `${regular.length} BERITA` : undefined} />
            {regular.length === 0 ? (
              <div style={{ padding: '40px 0 48px', textAlign: 'center', border: '1px dashed var(--line)', borderRadius: '12px', marginBottom: '8px' }}>
                <p style={{ ...m, color: 'var(--dim)', fontSize: '13px', margin: 0, padding: '0 16px', lineHeight: 1.6 }}>
                  Belum ada berita untuk {country.name}.
                </p>
              </div>
            ) : (
              <>
                <ArticleFeed items={regular.slice(0, limit)} />
                {regular.length > limit && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setLimit(n => n + PAGE)}
                      style={{ ...mono, background: 'transparent', color: 'var(--text)', border: 'none', borderRadius: '10px', padding: '11px 22px', fontSize: '11px', letterSpacing: '0.15em', textTransform: 'uppercase', cursor: 'pointer' }}
                    >
                      Muat lebih banyak ({regular.length - limit})
                    </button>
                  </div>
                )}
              </>
            )}

            {/* DEEP DIVE {NEGARA} */}
            {deepDives.length > 0 && (
              <div style={{ marginTop: '36px' }}>
                <SecTitle label={`Deep Dive ${country.name}`} right={`${deepDives.length} ARTIKEL`} />
                <div className="cn-dd">
                  {deepDives.map(a => <NewsCard key={a.id} article={a} variant="horizontal" />)}
                </div>
              </div>
            )}

            {/* NEGARA LAIN */}
            <div style={{ marginTop: '36px' }}>
              <SecTitle label="Negara Lain" />
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px', WebkitOverflowScrolling: 'touch', msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
                {others.map(c => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => navigate(`/world/${c.code}`)}
                    style={chip}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#fff'; e.currentTarget.style.color = 'var(--text)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--line)'; e.currentTarget.style.color = 'var(--dim)'; }}
                  >
                    {c.name} {counts[c.code] || 0}
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>

      <style>{`
        @keyframes tn-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        div::-webkit-scrollbar { display: none; }

        .cn-container { max-width: 600px; margin: 0 auto; width: 100%; box-sizing: border-box; }
        @media (min-width: 640px) { .cn-container { max-width: 720px; } }





      `}</style>
    </>
  );
};

export default CountryNews;

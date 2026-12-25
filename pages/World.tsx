import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NewsArticle } from '../types';
import { COUNTRIES, getArticleCountry } from '../countries';
import Globe from '../components/Globe';
import ArticleFeed from '../components/ArticleFeed';
import NewsletterStrip from '../components/NewsletterStrip';
import { UI, TX } from '../theme';

interface WorldProps { articles: NewsArticle[]; }

// Jumlah berita yang tampil per "Muat lebih banyak"
const PAGE = 7;

const SecTitle: React.FC<{ label: string; right?: string }> = ({ label, right }) => (
  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '14px' }}>
    <span className="wd-sec" style={TX.sec}>{label}</span>
    {right && <span style={TX.meta}>{right}</span>}
  </div>
);

const World: React.FC<WorldProps> = ({ articles }) => {
  const navigate = useNavigate();
  const [limit, setLimit] = useState(PAGE);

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

  // Negara yang paling banyak beritanya di depan
  const countryCards = useMemo(
    () => [...COUNTRIES].sort((a, b) => (counts[b.code] || 0) - (counts[a.code] || 0)),
    [counts]
  );

  const activeCountries = COUNTRIES.filter(c => (counts[c.code] || 0) > 0).length;

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;900&family=Share+Tech+Mono&display=swap" rel="stylesheet" />
      <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>

        <div className="wd-container" style={{ padding: 'calc(72px + env(safe-area-inset-top, 0px)) 12px 28px' }}>
          <Globe counts={counts} title="Global News Map" />
        </div>

        <div style={{ background: 'var(--bg)', padding: '0 20px 80px', position: 'relative', zIndex: 2 }}>
          <div className="wd-container">

            {/* BERITA TERBARU (global) */}
            <SecTitle label="Berita Terbaru" right={latest.length > 0 ? `${latest.length} berita` : undefined} />
            {latest.length === 0 ? (
              <div style={{ padding: '40px 0 48px', textAlign: 'center', border: '1px dashed var(--line)', borderRadius: '12px', marginBottom: '8px' }}>
                <p style={{ ...TX.desc, margin: 0, padding: '0 16px', lineHeight: 1.6 }}>
                  Belum ada berita.
                </p>
              </div>
            ) : (
              <>
                <ArticleFeed items={latest.slice(0, limit)} />
                {latest.length > limit && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setLimit(n => n + PAGE)}
                      style={{ fontFamily: UI.font, background: 'var(--surface)', color: UI.text, border: 'none', borderRadius: '10px', padding: '13px 24px', fontSize: '15px', fontWeight: 500, cursor: 'pointer' }}
                    >
                      Muat lebih banyak ({latest.length - limit})
                    </button>
                  </div>
                )}
              </>
            )}

            {/* KARTU NEGARA */}
            <div style={{ marginTop: '36px' }}>
              <SecTitle label="Pilih Negara" right={`${COUNTRIES.length} negara`} />
              <div className="wd-grid">
                {countryCards.map(c => {
                  const n = counts[c.code] || 0;
                  return (
                    <div
                      key={c.code}
                      className="wd-card"
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/world/${c.code}`)}
                      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/world/${c.code}`); } }}
                      style={{ background: 'var(--surface)', border: 'none', borderRadius: '12px', padding: '16px', cursor: 'pointer', transition: 'border-color 0.2s', display: 'flex', flexDirection: 'column', gap: '16px', outline: 'none' }}
                      onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--line)')}
                      onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--line)')}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ ...TX.tag, border: 'none', padding: '3px 8px', borderRadius: '6px' }}>{c.code.toUpperCase()}</span>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: n > 0 ? '#3dff8b' : 'var(--surface2)' }} />
                      </div>
                      <div>
                        <div className="wd-card-name" style={{ ...TX.title, marginBottom: '6px' }}>{c.name}</div>
                        <div style={{ ...TX.meta, color: n > 0 ? UI.textDim : UI.textMute }}>{n > 0 ? `${n} berita →` : 'Belum ada berita'}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>


            <div style={{ marginTop: '36px' }}><NewsletterStrip /></div>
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

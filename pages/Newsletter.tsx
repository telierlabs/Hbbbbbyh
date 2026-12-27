import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { NewsArticle } from '../types';
import ArticleFeed from '../components/ArticleFeed';
import AutoMore from '../components/AutoMore';
import { NEWSLETTERS } from '../components/NewsletterStrip';
import { UI } from '../theme';
import HeroCard from '../components/HeroCard';
import Page, { card, pillStyle } from '../components/Page';

const DESC: Record<string, string> = {
  daily: 'Ringkasan berita penting setiap pagi.',
  tech: 'Perkembangan AI dan teknologi.',
  geo: 'Peta kekuatan dunia tiap minggu.',
  market: 'Sinyal pasar dan ekonomi.',
  space: 'Kabar sains dan antariksa.',
  cyber: 'Keamanan siber dan ancaman digital.',
};
// Berita yang masuk ke tiap newsletter
const has = (a: NewsArticle, ...c: string[]) => c.includes(a.category);
const PICK: Record<string, (a: NewsArticle) => boolean> = {
  daily: () => true,
  tech: a => has(a, 'Technology', 'Artificial Intelligence'),
  geo: a => has(a, 'Geopolitics', 'Politics'),
  market: a => has(a, 'Markets', 'Business', 'Wealth'),
  space: a => has(a, 'Science'),
  cyber: a => /siber|cyber|hacker|peretas|kebocoran data|malware|ransomware/i.test(`${a.title} ${a.summary}`),
};
const CAT: Record<string, string> = { daily: 'Berita', tech: 'Teknologi', geo: 'Dunia', market: 'Bisnis', space: 'Sains', cyber: 'Teknologi' };
const KEY = 'tn_newsletters';
const read = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

const Newsletter: React.FC<{ articles: NewsArticle[] }> = ({ articles }) => {
  const navigate = useNavigate();
  const { topic } = useParams<{ topic: string }>();
  const [limit, setLimit] = useState(8);
  const [on, setOn] = useState<string[]>(read);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Semua');
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(on)); } catch { /* abaikan */ } }, [on]);
  const toggle = (id: string) => setOn(v => (v.includes(id) ? v.filter(x => x !== id) : [...v, id]));

  const one = NEWSLETTERS.find(n => n.id === topic);
  if (one) {
    const active = on.includes(one.id);
    const items = articles.filter(PICK[one.id]).sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    return (
      <div style={{ fontFamily: UI.font, color: UI.text }}>
        <HeroCard topGap={false} image={one.icon} title={one.name} summary={DESC[one.id]} cta={active ? 'Diikuti' : 'Ikuti'} ctaActive={active} onClick={() => toggle(one.id)} />
        <div className="tn-wide" style={{ maxWidth: '720px', margin: '0 auto', padding: '0 20px 40px' }}>
        {items.length === 0
          ? <p style={{ fontSize: '14px', color: UI.textMute, textAlign: 'center' }}>Belum ada berita untuk topik ini.</p>
          : <ArticleFeed items={items.slice(0, limit)} />}
        {items.length > limit && <AutoMore onMore={() => setLimit(n => n + 8)} />}
        </div>
      </div>
    );
  }

  const word = q.trim().toLowerCase();
  const list = NEWSLETTERS.filter(n => (cat === 'Semua' || CAT[n.id] === cat) && `${n.name} ${n.short} ${DESC[n.id]}`.toLowerCase().includes(word));

  return (
    <Page title="Newsletter" desc="Pilih topik yang mau kamu ikuti." width={560} wide>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari newsletter..." aria-label="Cari newsletter"
        style={{ width: '100%', boxSizing: 'border-box', height: '46px', padding: '0 20px', borderRadius: '999px', border: 'none', outline: 'none', background: 'var(--surface)', color: UI.text, fontFamily: UI.font, fontSize: '16px', marginBottom: '10px' }} />
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '16px' }}>
        {['Semua', ...Array.from(new Set(Object.values(CAT)))].map(c => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} style={pillStyle(cat === c)}>{c}</button>)}
      </div>
      {list.length === 0 && <p style={{ fontSize: '14px', color: UI.textMute, textAlign: 'center' }}>Tidak ada newsletter yang cocok.</p>}
      <div className="tn-nlgrid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: '14px' }}>
        {list.map(n => {
          const active = on.includes(n.id);
          return (
            <div key={n.id} style={{ ...card, padding: '10px', minWidth: 0 }}>
              <img onClick={() => navigate(`/newsletter/${n.id}`)} src={n.icon} alt={n.name} loading="lazy" style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', borderRadius: '18px', objectFit: 'cover', cursor: 'pointer' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 6px 2px' }}>
                <div onClick={() => navigate(`/newsletter/${n.id}`)} style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}>
                  <div style={{ fontSize: '15px' }}>{n.name}</div>
                  <div style={{ fontSize: '12px', color: UI.textMute, marginTop: '4px' }}>{CAT[n.id]}</div>
                </div>
                <button type="button" aria-pressed={active} onClick={() => toggle(n.id)} style={{ ...pillStyle(!active), background: active ? 'var(--surface2)' : 'var(--text)' }}>{active ? 'Diikuti' : 'Ikuti'}</button>
              </div>
            </div>
          );
        })}
      </div>
    </Page>
  );
};

export default Newsletter;

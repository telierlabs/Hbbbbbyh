import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { NewsArticle } from '../types';
import ArticleFeed from '../components/ArticleFeed';
import AutoMore from '../components/AutoMore';
import { NEWSLETTERS } from '../components/NewsletterStrip';
import { UI } from '../theme';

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
const KEY = 'tn_newsletters';
const read = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

const Newsletter: React.FC<{ articles: NewsArticle[] }> = ({ articles }) => {
  const navigate = useNavigate();
  const { topic } = useParams<{ topic: string }>();
  const [limit, setLimit] = useState(8);
  const [on, setOn] = useState<string[]>(read);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(on)); } catch { /* abaikan */ } }, [on]);
  const toggle = (id: string) => setOn(v => (v.includes(id) ? v.filter(x => x !== id) : [...v, id]));

  const one = NEWSLETTERS.find(n => n.id === topic);
  if (one) {
    const active = on.includes(one.id);
    const items = articles.filter(PICK[one.id]).sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    return (
      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '20px 20px 40px', fontFamily: UI.font, color: UI.text }}>
        <div style={{ textAlign: 'center', padding: '24px 20px', borderRadius: '28px', background: 'var(--surface)', marginBottom: '24px' }}>
          <img src={one.icon} alt="" style={{ width: '168px', aspectRatio: '16 / 9', borderRadius: '16px', objectFit: 'cover', display: 'block', margin: '0 auto' }} />
          <h1 style={{ fontSize: '22px', margin: '14px 0 6px' }}>{one.name}</h1>
          <p style={{ fontSize: '13px', color: UI.textDim, lineHeight: 1.6, margin: '0 0 16px' }}>{DESC[one.id]}</p>
          <button type="button" aria-pressed={active} onClick={() => toggle(one.id)} style={{ fontFamily: UI.font, height: '40px', padding: '0 28px', border: 'none', borderRadius: '999px', fontSize: '13px', cursor: 'pointer', background: active ? 'var(--surface2)' : 'var(--text)', color: active ? UI.text : 'var(--bg)' }}>
            {active ? 'Diikuti' : 'Ikuti'}
          </button>
        </div>
        {items.length === 0
          ? <p style={{ fontSize: '14px', color: UI.textMute, textAlign: 'center' }}>Belum ada berita untuk topik ini.</p>
          : <ArticleFeed items={items.slice(0, limit)} />}
        {items.length > limit && <AutoMore onMore={() => setLimit(n => n + 8)} />}
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '560px', margin: '0 auto', padding: '20px 20px 40px', fontFamily: UI.font, color: UI.text }}>
      <h1 style={{ fontSize: '24px', margin: '0 0 8px' }}>Newsletter</h1>
      <p style={{ fontSize: '14px', color: UI.textDim, lineHeight: 1.6, margin: '0 0 20px' }}>Pilih topik yang mau kamu ikuti.</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px 12px' }}>
      {NEWSLETTERS.map(n => {
        const active = on.includes(n.id);
        return (
          <div key={n.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '8px', minWidth: 0 }}>
            <img onClick={() => navigate(`/newsletter/${n.id}`)} src={n.icon} alt={n.name} loading="lazy" decoding="async" style={{ width: '100%', aspectRatio: '16 / 9', borderRadius: '16px', objectFit: 'cover', cursor: 'pointer' }} />
            <div onClick={() => navigate(`/newsletter/${n.id}`)} style={{ fontSize: '14px', cursor: 'pointer' }}>{n.name}</div>
            <button type="button" aria-pressed={active} onClick={() => toggle(n.id)} style={{ fontFamily: UI.font, height: '34px', padding: '0 18px', border: 'none', borderRadius: '999px', fontSize: '12px', cursor: 'pointer', background: active ? 'var(--surface2)' : 'var(--text)', color: active ? UI.text : 'var(--bg)' }}>
              {active ? 'Diikuti' : 'Ikuti'}
            </button>
          </div>
        );
      })}
      </div>
    </div>
  );
};

export default Newsletter;

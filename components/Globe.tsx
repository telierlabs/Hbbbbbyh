import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { COUNTRIES } from '../countries';

// Nama negara di data peta yang beda dengan nama di countries.ts
const CODE: Record<string, string> = {
  Indonesia: 'id', 'United States of America': 'us', 'United States': 'us', China: 'cn', Japan: 'jp', Russia: 'ru',
  India: 'in', Korea: 'kr', 'United Kingdom': 'gb', Germany: 'de', Australia: 'au', Singapore: 'sg', Malaysia: 'my',
  'South Korea': 'kr', France: 'fr', Brazil: 'br', Ukraine: 'ua', 'Saudi Arabia': 'sa',
};

export const load = (src: string) => new Promise<void>((ok, fail) => {
  let s = document.querySelector(`script[src="${src}"]`) as HTMLScriptElement | null;
  if (s?.dataset.done) return ok();
  if (!s) { s = document.createElement('script'); s.src = src; s.async = false; document.head.appendChild(s); }
  s.addEventListener('load', () => { s!.dataset.done = '1'; ok(); });
  s.addEventListener('error', () => { s!.remove(); fail(new Error(src)); });
});

const boot3d = () => load('/globe/d3-array.min.js')
  .then(() => load('/globe/d3-geo.min.js'))
  .then(() => load('/globe/world.js'))
  .then(() => load('/globe/globe-engine.js?v=4'));

// Arah awal globe di halaman negara. Nama harus sama dengan data peta.
const FOCUS: Record<string, string> = {
  id: 'Indonesia', us: 'United States', cn: 'China', jp: 'Japan', ru: 'Russia', in: 'India',
  gb: 'United Kingdom', de: 'Germany', au: 'Australia', my: 'Malaysia', kr: 'Korea', fr: 'France',
  br: 'Brazil', ua: 'Ukraine', sa: 'Saudi Arabia', sg: 'Singapore',
};

const stars = Array.from({ length: 46 }, (_, i) => ({
  left: `${(i * 61.8) % 100}%`, top: `${(i * 37.3 + 7) % 100}%`, size: i % 7 === 0 ? 2 : 1,
  opacity: 0.3 + (i % 5) * 0.14, delay: `${(i % 9) * 0.45}s`,
}));

interface GlobeProps { counts: Record<string, number>; focus?: string; title?: string; onSame?: () => void; linkAll?: boolean; }

const Globe: React.FC<GlobeProps> = ({ counts, focus, title = 'Peta Dunia', onSame, linkAll }) => {
  const start = (focus && FOCUS[focus]) || 'Indonesia';
  const navigate = useNavigate();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [sel, setSel] = useState(start);
  const [now, setNow] = useState(Date.now());
  const [failed, setFailed] = useState(false);
  const [gen, setGen] = useState(0); // naik = bumi dibuat ulang (HP membuang grafisnya saat web ditinggal)

  // Disiapkan diam-diam sesaat setelah halaman tampil, jadi sudah jadi saat di-scroll
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let globe: { destroy: () => void } | null = null;
    let dead = false;
    let lost = false;
    const rebuild = () => { if (!dead && lost && !document.hidden) setGen(n => n + 1); };
    const onLost = (e: Event) => { e.preventDefault(); lost = true; window.setTimeout(rebuild, 300); };
    el.addEventListener('webglcontextlost', onLost);
    el.addEventListener('webglcontextrestored', rebuild);
    document.addEventListener('visibilitychange', rebuild);
    window.addEventListener('pageshow', rebuild);
    const wait = window.setTimeout(() => {
      boot3d()
        .then(() => { if (!dead) globe = (window as any).TNGlobe(el, { texture: '/globe/earth.jpg', selected: start, focus: focus ? { zoom: 1.08, point: focus === 'sg' ? [103.8, 1.35] : undefined } : undefined, time: () => Date.now(), onPick: setSel }); })
        .catch(() => { if (!dead) setFailed(true); });
    }, 500);
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => {
      el.removeEventListener('webglcontextlost', onLost); el.removeEventListener('webglcontextrestored', rebuild);
      document.removeEventListener('visibilitychange', rebuild); window.removeEventListener('pageshow', rebuild);
      dead = true; clearTimeout(wait); clearInterval(timer); globe?.destroy(); };
  }, [start, focus, gen]);

  const code = CODE[sel];
  const country = COUNTRIES.find(c => c.code === code);
  const name = country?.name || sel;
  const clock = country
    ? new Intl.DateTimeFormat('en-GB', { timeZone: country.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now)
    : '';
  const count = code ? counts[code] || 0 : 0;

  return (
    <div className="tn-globe" style={{ position: 'relative', overflow: 'hidden', borderRadius: 28, background: 'radial-gradient(120% 70% at 50% 40%, #0b1222, #020307 75%)', color: '#fff' }}>
      <style>{`
        @keyframes tnTw{50%{opacity:.15}}
        @keyframes tnFall{0%{transform:translate(60px,-42px) rotate(-35deg);opacity:0}8%{opacity:.8}35%,100%{transform:translate(-220px,154px) rotate(-35deg);opacity:0}}
        @media (prefers-reduced-motion: reduce){.tn-space{animation:none!important}}
      `}</style>
      {stars.map((s, i) => (
        <span key={i} aria-hidden="true" className="tn-space" style={{ position: 'absolute', left: s.left, top: s.top, width: s.size, height: s.size, borderRadius: '50%', background: '#fff', opacity: s.opacity, animation: `tnTw 4s ease-in-out ${s.delay} infinite` }} />
      ))}
      {[[80, 6, 0], [55, 2, 2.2], [94, 34, 4.1]].map(([l, t, d]) => (
        <span key={l} aria-hidden="true" className="tn-space" style={{ position: 'absolute', left: `${l}%`, top: `${t}%`, width: 70, height: 1, background: 'linear-gradient(90deg,#fff,rgba(255,255,255,0))', opacity: 0, animation: `tnFall 6s linear ${d}s infinite` }} />
      ))}
      <div className="tn-globe-head" style={{ position: 'relative', padding: '24px 20px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, margin: '0 0 8px' }}>
          <h2 style={{ margin: 0, fontSize: 21 }}>{title}</h2>
          {linkAll && <button type="button" onClick={() => navigate('/world')} style={{ pointerEvents: 'auto', flexShrink: 0, background: 'rgba(255,255,255,0.12)', color: '#fff', border: 'none', borderRadius: 999, height: 34, padding: '0 14px', fontSize: 12, cursor: 'pointer' }}>Lihat semua</button>}
        </div>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: '#b4b9c6' }}>{focus ? 'Geser bumi untuk memilih negara lain.' : 'Pilih negara, baca kabar terbarunya dari seluruh dunia.'}</p>
      </div>
      <canvas className="tn-globe-canvas" key={gen} ref={canvas} role="img" aria-label={`Globe dunia, ${name} dipilih`} style={{ position: 'relative', display: 'block', width: '100%', maxWidth: 520, margin: '0 auto', aspectRatio: '1 / 1.04', touchAction: 'pan-y', cursor: 'grab' }} />
      {failed && <p style={{ position: 'relative', textAlign: 'center', fontSize: 13, padding: '0 20px 12px' }}>Globe gagal dimuat.</p>}
      <button className="tn-globe-pill" type="button" onClick={() => { if (focus && code === focus && onSame) onSame(); else navigate(code ? `/world/${code}` : '/world'); }} style={{ position: 'relative', width: 'calc(100% - 24px)', margin: '0 12px 12px', display: 'flex', alignItems: 'center', gap: 12, padding: '14px 14px 14px 22px', borderRadius: 999, background: 'rgba(255,255,255,0.09)', border: 'none', color: '#fff', textAlign: 'left', cursor: 'pointer' }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 15 }}>Berita {name}</span>
          {country && <span style={{ display: 'block', fontSize: 12, color: '#b4b9c6', marginTop: 4 }}>{count} berita</span>}
        </span>
        <span style={{ fontSize: 20, fontVariantNumeric: 'tabular-nums' }}>{clock}</span>
        <span style={{ width: 44, height: 44, flexShrink: 0, borderRadius: '50%', background: '#fff', color: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </span>
      </button>
    </div>
  );
};

export default Globe;

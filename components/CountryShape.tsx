import React, { useEffect, useState } from 'react';
import { load } from './Globe';

// Bentuk peta negara kecil untuk kartu pilih negara. Data diambil dari data bumi (globe/world.js).
const NAMES: Record<string, string> = {
  id: 'Indonesia', us: 'United States', cn: 'China', jp: 'Japan', ru: 'Russia', in: 'India', gb: 'United Kingdom', de: 'Germany',
  au: 'Australia', sg: 'Singapore', my: 'Malaysia', kr: 'Korea', fr: 'France', br: 'Brazil', ua: 'Ukraine', sa: 'Saudi Arabia',
};

// pakai pemuat yang sama dengan bumi, supaya world.js tidak dimuat dua kali (kalau dobel, bumi tidak muncul)
const loadWorld = () => load('/globe/world.js')
  .then(() => ((window as any).TN_WORLD || []) as any[])
  .catch(() => [] as any[]);

const cache: Record<string, { d: string; box: string } | null> = {};

const build = (world: any[], code: string) => {
  if (code in cache) return cache[code];
  const f = world.find(x => x.properties.e === NAMES[code]);
  if (!f) return null;
  const polys: number[][][] = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
    .map((p: any) => p[0].map(([lon, lat]: number[]) => [code === 'ru' && lon < 0 ? lon + 360 : lon, lat]));
  const info = polys.map(p => {
    const xs = p.map(c => c[0]), ys = p.map(c => c[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return { p, area: (x1 - x0) * (y1 - y0), cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  });
  const main = info.reduce((a, b) => (b.area > a.area ? b : a));
  // pulau/wilayah yang sangat jauh dibuang supaya bentuk utamanya besar
  const near = info.filter(i => Math.hypot(i.cx - main.cx, i.cy - main.cy) < 32);
  const k = Math.cos((main.cy * Math.PI) / 180);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const d = near.map(i => i.p.map(([lon, lat], n) => {
    const x = lon * k, y = -lat;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    return `${n ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join('') + 'Z').join('');
  return (cache[code] = { d, box: `${minX} ${minY} ${maxX - minX} ${maxY - minY}` });
};

const CountryShape: React.FC<{ code: string; height?: number }> = ({ code, height = 74 }) => {
  const [shape, setShape] = useState(() => cache[code] || null);
  useEffect(() => { let on = true; loadWorld().then(w => { if (on) setShape(build(w, code)); }); return () => { on = false; }; }, [code]);
  return (
    <svg viewBox={shape ? shape.box : '0 0 10 10'} width="100%" height={height} preserveAspectRatio="xMidYMid meet" aria-hidden="true" style={{ display: 'block' }}>
      {shape ? <path d={shape.d} fill="var(--text)" opacity="0.9" /> : code === 'sg' && <path d="M1.5 5.2 4 3.8 7 4 8.8 5 7 6.2 3.5 6.4Z" fill="var(--text)" opacity="0.9" />}
    </svg>
  );
};

export default CountryShape;

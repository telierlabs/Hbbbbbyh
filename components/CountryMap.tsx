import React, { useEffect, useState } from 'react';
import { load } from './Globe';

// Nama di data peta. Singapura terlalu kecil untuk data ini, jadi ditampilkan sebagai titik.
const NAME: Record<string, string> = {
  id: 'Indonesia', us: 'United States', cn: 'China', jp: 'Japan', ru: 'Russia', in: 'India', gb: 'United Kingdom',
  de: 'Germany', au: 'Australia', my: 'Malaysia', kr: 'Korea', fr: 'France', br: 'Brazil', ua: 'Ukraine', sa: 'Saudi Arabia',
};
const W = 360, H = 240;

// Hanya wilayah negara yang dipilih (tanpa bumi penuh)
const CountryMap: React.FC<{ code: string; name: string }> = ({ code, name }) => {
  const [d, setD] = useState<string | null>(null);

  useEffect(() => {
    let dead = false;
    setD(null);
    load('/globe/d3-array.min.js')
      .then(() => load('/globe/d3-geo.min.js'))
      .then(() => load('/globe/world.js'))
      .then(() => {
        const { d3, TN_WORLD } = window as any;
        const f = TN_WORLD.find((x: any) => x.properties.e === NAME[code]);
        if (!f) { if (!dead) setD(''); return; }
        const g = f.geometry;
        const polys = (g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates])
          .map((c: any) => ({ type: 'Polygon', coordinates: c }));
        // buang wilayah seberang lautan yang jauh, supaya daratan utamanya besar
        const main = polys.reduce((a: any, b: any) => (d3.geoArea(b) > d3.geoArea(a) ? b : a));
        const mid = d3.geoCentroid(main);
        const near = { type: 'GeometryCollection', geometries: polys.filter((p: any) => d3.geoDistance(d3.geoCentroid(p), mid) < 0.75) };
        const proj = d3.geoMercator().rotate([-mid[0], 0]).fitExtent([[16, 16], [W - 16, H - 16]], near);
        if (!dead) setD(d3.geoPath(proj)(near) || '');
      })
      .catch(() => { if (!dead) setD(''); });
    return () => { dead = true; };
  }, [code]);

  return (
    <div style={{ background: 'var(--surface)', borderRadius: '24px', overflow: 'hidden' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Peta ${name}`} style={{ display: 'block', width: '100%' }}>
        {d ? <path d={d} fill="var(--text)" /> : d === '' ? <circle cx={W / 2} cy={H / 2} r="10" fill="var(--text)" /> : null}
      </svg>
    </div>
  );
};

export default CountryMap;

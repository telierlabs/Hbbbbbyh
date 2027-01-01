import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Product, Ad, fetchProducts, fetchAds, productShowsIn, rupiah, safeLink } from '../services/productService';
import { UI } from '../theme';
import { useMe } from '../services/userService';
import { trackClick } from '../services/track';

const label: React.CSSProperties = { display: 'block', fontSize: '11px', color: 'var(--mute)', margin: '0 0 8px' };

// Produk afiliasi: kartu foto yang digeser ke samping. category kosong = semua produk (Home).
// seed (id artikel): kalau produknya lebih dari limit, tiap artikel dapat giliran produk yang berbeda.
const SHAPE: Record<string, { ratio: string; width: string }> = {
  '16:9': { ratio: '16 / 9', width: '84%' }, '1:1': { ratio: '1 / 1', width: '66%' }, '3:4': { ratio: '3 / 4', width: '56%' },
};
const hash = (t: string) => Array.from(t).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

export const ProductStrip: React.FC<{ category?: string; seed?: string; limit?: number; style?: React.CSSProperties }> = ({ category, seed, limit = 6, style }) => {
  const [all, setAll] = useState<Product[]>([]);
  useEffect(() => { fetchProducts().then(setAll); }, []);
  // 'lama' = contoh cadangan saat database belum bisa dibaca; jangan dipasang sebagai rekomendasi
  const match = all.filter(p => p.id !== 'lama' && (!category || productShowsIn(p, category)));
  const from = seed && match.length > limit ? hash(seed) % match.length : 0;
  const list = [...match.slice(from), ...match.slice(0, from)].slice(0, limit);
  if (list.length === 0) return null;
  return (
    <div style={{ fontFamily: UI.font, margin: '0 0 28px', ...style }}>
      <span style={label}>Rekomendasi produk (afiliasi)</span>
      <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', scrollSnapType: 'x mandatory', alignItems: 'flex-start' }}>
        {list.map(p => {
          const shape = SHAPE[p.ratio || '1:1'] || SHAPE['1:1'];
          return (
            <Link key={p.id} to={`/shop/${p.id}`} style={{ flex: `0 0 ${list.length === 1 && p.ratio === '16:9' ? '100%' : shape.width}`, maxWidth: p.ratio === '16:9' ? '420px' : '280px', minWidth: 0, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', background: 'var(--surface)', borderRadius: '24px', overflow: 'hidden', textDecoration: 'none' }}>
              <span style={{ display: 'block', aspectRatio: shape.ratio, background: 'var(--surface2)' }}>
                <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '12px 14px 14px' }}>
                <span style={{ fontSize: '14px', lineHeight: 1.45, color: 'var(--text)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.name}</span>
                <span style={{ fontSize: '14px', color: 'var(--mute)', margin: '6px 0 12px' }}>{rupiah(p.price)}</span>
                <span style={{ marginTop: 'auto', textAlign: 'center', fontSize: '13px', background: 'var(--text)', color: 'var(--bg)', borderRadius: '999px', padding: '11px 14px' }}>Lihat produk</span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

const RATIO: Record<string, string> = { tipis: '4 / 1', sedang: '16 / 9', kotak: '1 / 1' };

// Iklan buatan sendiri, diatur dari Admin. place = 'home', 'artikel', atau nama kategori.
export const AdSlot: React.FC<{ place: string; style?: React.CSSProperties }> = ({ place, style }) => {
  const me = useMe();
  const [all, setAll] = useState<Ad[]>([]);
  useEffect(() => { fetchAds().then(setAll); }, []);
  const list = all.filter(a => a.active && safeLink(a.affiliateUrl) && a.placements.some(p => p.toLowerCase() === place.toLowerCase()));
  if (list.length === 0 || me?.plan === 'pro' || me?.plan === 'elite') return null; // pelanggan: tanpa banner iklan
  return (
    <div style={{ fontFamily: UI.font, margin: '0 0 24px', ...style }}>
      <span style={label}>Iklan</span>
      {list.map(a => (
        <a key={a.id} href={a.affiliateUrl} target="_blank" rel="noopener noreferrer sponsored" aria-label={a.name} onClick={() => trackClick(a.id!)}
          style={{ display: 'block', marginBottom: '10px', maxWidth: a.size === 'kotak' ? '360px' : undefined, marginLeft: 'auto', marginRight: 'auto', aspectRatio: RATIO[a.size] || RATIO.sedang, borderRadius: '22px', overflow: 'hidden', background: 'var(--surface)' }}>
          <img src={a.image} alt={a.name} loading="lazy" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        </a>
      ))}
    </div>
  );
};

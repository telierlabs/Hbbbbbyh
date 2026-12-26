import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Product, Ad, fetchProducts, fetchAds, productShowsIn, rupiah, safeLink } from '../services/productService';
import { UI } from '../theme';

const label: React.CSSProperties = { display: 'block', fontSize: '11px', color: 'var(--mute)', margin: '0 0 8px' };

// Produk afiliasi: baris kecil, tidak makan tempat. category kosong = semua produk (Home).
export const ProductStrip: React.FC<{ category?: string; style?: React.CSSProperties }> = ({ category, style }) => {
  const [all, setAll] = useState<Product[]>([]);
  useEffect(() => { fetchProducts().then(setAll); }, []);
  const list = (category ? all.filter(p => productShowsIn(p, category)) : all).slice(0, 6);
  if (list.length === 0) return null;
  return (
    <div style={{ fontFamily: UI.font, margin: '0 0 24px', ...style }}>
      <span style={label}>Rekomendasi produk (afiliasi)</span>
      <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', scrollSnapType: 'x mandatory' }}>
        {list.map(p => (
          <Link key={p.id} to={`/shop/${p.id}`} style={{ flex: list.length === 1 ? '0 0 100%' : '0 0 82%', minWidth: 0, boxSizing: 'border-box', scrollSnapAlign: 'start', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px', background: 'var(--surface)', borderRadius: '22px', textDecoration: 'none' }}>
            <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" style={{ width: '64px', height: '64px', borderRadius: '16px', objectFit: 'cover', background: 'var(--surface2)', flexShrink: 0 }} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: '13px', color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
              <span style={{ display: 'block', fontSize: '13px', color: 'var(--mute)', marginTop: '4px' }}>{rupiah(p.price)}</span>
            </span>
            <span style={{ flexShrink: 0, fontSize: '12px', background: 'var(--text)', color: 'var(--bg)', borderRadius: '999px', padding: '8px 14px' }}>Lihat</span>
          </Link>
        ))}
      </div>
    </div>
  );
};

const RATIO: Record<string, string> = { tipis: '4 / 1', sedang: '16 / 9', kotak: '1 / 1' };

// Iklan buatan sendiri, diatur dari Admin. place = 'home', 'artikel', atau nama kategori.
export const AdSlot: React.FC<{ place: string; style?: React.CSSProperties }> = ({ place, style }) => {
  const [all, setAll] = useState<Ad[]>([]);
  useEffect(() => { fetchAds().then(setAll); }, []);
  const list = all.filter(a => a.active && safeLink(a.affiliateUrl) && a.placements.some(p => p.toLowerCase() === place.toLowerCase()));
  if (list.length === 0) return null;
  return (
    <div style={{ fontFamily: UI.font, margin: '0 0 24px', ...style }}>
      <span style={label}>Iklan</span>
      {list.map(a => (
        <a key={a.id} href={a.affiliateUrl} target="_blank" rel="noopener noreferrer sponsored" aria-label={a.name}
          style={{ display: 'block', marginBottom: '10px', maxWidth: a.size === 'kotak' ? '360px' : undefined, marginLeft: 'auto', marginRight: 'auto', aspectRatio: RATIO[a.size] || RATIO.sedang, borderRadius: '22px', overflow: 'hidden', background: 'var(--surface)' }}>
          <img src={a.image} alt={a.name} loading="lazy" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        </a>
      ))}
    </div>
  );
};

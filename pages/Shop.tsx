import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Product, PRODUCT_CATEGORIES, fetchProducts, rupiah, discount } from '../services/productService';
import { UI, TX } from '../theme';

// Warna: ikut token bersama di theme.ts supaya konsisten dengan halaman lain
const C = {
  bg:     'var(--bg)',
  s1:     'var(--surface)',
  s2:     'var(--surface2)',
  border: 'var(--line)',
  text:   UI.text,
  sub:    UI.textDim,
  dim:    UI.textMute,
  red:    '#ff3b30',
};
const sans: React.CSSProperties = { fontFamily: UI.font };

// Foto produk: coba link asli, lalu lewat proxy, lalu tulisan pengganti
export const ProductImage: React.FC<{ src: string; alt: string; radius?: string }> = ({ src, alt, radius }) => {
  const [stage, setStage] = useState(0);
  useEffect(() => setStage(0), [src]);
  const url = stage === 0 ? src : `https://images.weserv.nl/?url=${encodeURIComponent(src.replace(/^https?:\/\//, ''))}&w=800&output=webp`;
  return (
    <div style={{ position: 'relative', width: '100%', aspectRatio: '1 / 1', background: C.s2, overflow: 'hidden', borderRadius: radius }}>
      {stage < 2
        ? <img key={stage} src={url} alt={alt} referrerPolicy="no-referrer" loading="lazy" decoding="async" onError={() => setStage(s => s + 1)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        : <span style={{ ...TX.meta, position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.dim }}>Gambar belum tersedia</span>}
    </div>
  );
};

export const PriceLine: React.FC<{ product: Product; big?: boolean }> = ({ product, big }) => {
  const off = discount(product);
  return (
    <div style={{ ...sans, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px 8px' }}>
      <span style={{ fontSize: big ? '28px' : '17px', color: C.text }}>{rupiah(product.price)}</span>
      {off > 0 && <span style={{ fontSize: big ? '14px' : '11px', color: C.dim, textDecoration: 'line-through' }}>{rupiah(product.priceOri!)}</span>}
      {off > 0 && <span style={{ fontSize: big ? '13px' : '11px', color: '#ff6b60', background: 'rgba(255,59,48,.14)', borderRadius: '999px', padding: '3px 8px' }}>-{off}%</span>}
    </div>
  );
};

export const FlashPill: React.FC = () => (
  <span style={{ ...sans, display: 'inline-block', padding: '5px 12px', borderRadius: '999px', background: C.red, color: '#fff', fontSize: '12px' }}>Flash sale</span>
);

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => (
  <Link to={`/shop/${product.id}`} style={{ display: 'block', textDecoration: 'none', background: C.s1, borderRadius: '20px', overflow: 'hidden' }}>
    <div style={{ position: 'relative' }}>
      <ProductImage src={product.image} alt={product.name} />
      {product.flashSale && <span style={{ position: 'absolute', top: '10px', left: '10px' }}><FlashPill /></span>}
    </div>
    <div style={{ padding: '10px 12px 14px' }}>
      <p style={{ ...sans, fontSize: '13px', lineHeight: 1.45, color: C.text, margin: '0 0 8px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '38px' }}>{product.name}</p>
      <PriceLine product={product} />
    </div>
  </Link>
);

// Kotak "Produk Terkait" di halaman artikel
export const AffiliateSection: React.FC<{ category: string }> = ({ category }) => {
  const [all, setAll] = useState<Product[]>([]);
  useEffect(() => { fetchProducts().then(setAll); }, []);
  const tech = ['technology', 'artificial intelligence', 'ai', 'tech'].includes(category.toLowerCase());
  const products = tech ? all.filter(p => p.category === 'Gadget' || p.category === 'AI Tools').slice(0, 4) : [];
  if (products.length === 0) return null;
  return (
    <div style={{ margin: '40px 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <span style={{ ...TX.title, fontSize: '17px', color: C.text }}>Produk Terkait</span>
        <Link to="/shop" style={{ ...TX.action, textDecoration: 'none' }}>Lihat semua</Link>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: '10px' }}>
        {products.map(p => <ProductCard key={p.id} product={p} />)}
      </div>
    </div>
  );
};

// ══════════════════════════════════════
//  HALAMAN SHOP — header sendiri (← Shop). Header Home disembunyikan oleh App.tsx.
// ══════════════════════════════════════
const Shop: React.FC = () => {
  const navigate = useNavigate();
  const [activeCat, setActiveCat] = useState('Semua');
  const [search,    setSearch]    = useState('');
  const [products,  setProducts]  = useState<Product[] | null>(null);
  useEffect(() => { fetchProducts().then(setProducts); }, []);

  // Header utama disembunyikan di /shop, jadi warna bar HP diatur dari sini (hitam)
  useEffect(() => {
    let meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.content = document.documentElement.dataset.theme === 'light' ? '#ffffff' : '#121212';
    document.documentElement.style.backgroundColor = 'var(--bg)';
    document.body.style.backgroundColor = 'var(--bg)';
    window.scrollTo(0, 0);
  }, []);

  // Geser mendatar di daftar produk = pindah kategori
  const touch = useRef({ x: 0, y: 0 });
  const onStart = (e: React.TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onEnd = (e: React.TouchEvent) => {
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const i = PRODUCT_CATEGORIES.indexOf(activeCat) + (dx < 0 ? 1 : -1);
    const next = PRODUCT_CATEGORIES[i];
    if (!next) return;
    setActiveCat(next);
    document.querySelectorAll('.shop-pills button')[i]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/');
  };

  const filtered = (products || []).filter(p => {
    const matchCat    = activeCat === 'Semua' || p.category === activeCat;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <style>{`
        .cat-pill{transition:all 0.15s;cursor:pointer}
        .cat-pill:active{transform:scale(0.96)}
        .shop-back:active{background:var(--surface2)}
        .shop-pills::-webkit-scrollbar{display:none}
        .shop-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
        @media (min-width:640px){.shop-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
        .shop-search::placeholder{color:${UI.textMute}}
      `}</style>

      <div style={{ minHeight: '100vh', background: C.bg, color: C.text, ...sans, paddingBottom: '80px' }}>

        {/* ── STICKY: header Shop + search + kategori (solid, tanpa blur supaya ringan) ── */}
        <div style={{
          position: 'sticky', top: 0, zIndex: 40,
          paddingTop: 'env(safe-area-inset-top, 0px)',
          background: 'var(--bg)',
        }}>
          <div style={{ maxWidth: '720px', margin: '0 auto', padding: '0 12px' }}>

            {/* Header: ←  Shop */}
            <div style={{ display: 'grid', gridTemplateColumns: '48px 1fr 48px', alignItems: 'center', height: '60px' }}>
              <button
                onClick={goBack}
                aria-label="Kembali"
                className="shop-back"
                style={{
                  width: '44px', height: '44px', borderRadius: '50%',
                  background: 'transparent', border: 'none', color: 'var(--text)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                }}
              >
                <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
              </button>
              <div style={{ textAlign: 'center', fontSize: '20px', fontWeight: 600, letterSpacing: '0.01em' }}>Shop</div>
              <div />
            </div>

            {/* Search */}
            <div style={{ position: 'relative', padding: '0 4px' }}>
              <svg width="18" height="18" fill="none" stroke={C.sub} viewBox="0 0 24 24" strokeWidth={2}
                style={{ position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                className="shop-search"
                type="text" value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Cari di store"
                style={{
                  width: '100%', height: '48px',
                  padding: '0 44px 0 46px',
                  background: 'var(--surface)',
                  border: 'none',
                  borderRadius: '100px',
                  color: C.text,
                  ...sans, fontSize: '16px', fontWeight: 500, outline: 'none',
                }}
              />
              {search && (
                <button onClick={() => setSearch('')} aria-label="Hapus pencarian" style={{
                  position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)',
                  width: '36px', height: '36px',
                  background: 'none', border: 'none', color: C.sub, cursor: 'pointer', fontSize: '22px', lineHeight: 1,
                }}>×</button>
              )}
            </div>

            {/* Kategori — pil */}
            <div className="shop-pills" style={{
              display: 'flex', gap: '8px', overflowX: 'auto',
              padding: '12px 4px 12px', scrollbarWidth: 'none',
            }}>
              {PRODUCT_CATEGORIES.map(cat => {
                const active = activeCat === cat;
                return (
                  <button key={cat} className="cat-pill"
                    onClick={() => setActiveCat(cat)}
                    style={{
                      flex: '0 0 auto',
                      height: '40px', padding: '0 18px', borderRadius: '100px',
                      background: active ? 'var(--text)' : 'var(--surface)',
                      border: 'none',
                      ...sans, fontSize: '14px', fontWeight: active ? 600 : 500,
                      color: active ? 'var(--bg)' : UI.textDim,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── GRID ── */}
        <div style={{ maxWidth: '720px', margin: '0 auto', padding: '14px 12px 0', minHeight: '65vh', touchAction: 'pan-y' }} onTouchStart={onStart} onTouchEnd={onEnd}>
          <p style={{ ...TX.meta, margin: '0 0 14px' }}>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>{filtered.length}</span> produk{activeCat !== 'Semua' ? `, ${activeCat}` : ''}
          </p>

          {products === null ? (
            <p style={{ ...TX.desc, textAlign: 'center', padding: '60px 0' }}>Memuat produk...</p>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 0' }}>
              <svg width="48" height="48" fill="none" stroke={C.dim} viewBox="0 0 24 24" strokeWidth={1.5}
                style={{ margin: '0 auto 14px', display: 'block' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 9h14l1 12H4L5 9z" />
              </svg>
              <p style={{ ...TX.title, margin: '0 0 4px' }}>Belum ada produk</p>
              <p style={{ ...TX.desc, margin: 0 }}>Coba kategori lain</p>
            </div>
          ) : (
            <div className="shop-grid" style={{ display: 'grid', gap: '10px' }}>
              {filtered.map(p => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Shop;

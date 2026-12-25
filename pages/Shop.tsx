import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UI, TX } from '../theme';

export interface ShopProduct {
  id:           string;
  name:         string;
  price:        string;
  priceOri?:    string;
  priceNum:     number;
  commission:   string;
  image:        string;
  affiliateUrl: string;
  categories:   string[];
  articleTags:  string[];
  badge?:       string;
  store:        string;
  rating:       number;
  sold:         string;
  platform:     'shopee' | 'tokopedia' | 'lazada' | 'other';
}

export const PRODUCT_CATEGORIES = ['Semua', 'Gadget', 'Fashion', 'Lifestyle', 'Buku', 'AI Tools', 'Sport'];

// ── proxy gambar Shopee ── copy url shopee → wrap proxyImg()
const proxyImg = (url: string) =>
  `https://images.weserv.nl/?url=${url.replace(/^https?:\/\//, '')}&w=400&output=webp`;

// Ambil URL asli dari URL proxy. Dipakai sebagai cadangan kalau proxy gagal memuat gambar.
const originalFromProxy = (u: string): string => {
  try {
    const p = new URL(u).searchParams.get('url');
    return p ? `https://${p}` : u;
  } catch {
    return u;
  }
};

export const SHOP_PRODUCTS: ShopProduct[] = [
  {
    id: 'tws-1',
    name: 'TWS Bluetooth 5.3 LED Display Noise Cancelling',
    price: 'Rp29.600',
    priceOri: 'Rp70.000',
    priceNum: 29600,
    commission: '5.5%',
    image: proxyImg('https://down-id.img.susercontent.com/file/sg-11134201-7rd5o-m0b2qk4z3lhz62'),
    affiliateUrl: 'https://s.shopee.co.id/2qRzG7QEYw',
    categories: ['Gadget'],
    articleTags: ['Tech', 'AI'],
    badge: 'FLASH SALE',
    store: 'FLIESTRONIC Official',
    rating: 4.8,
    sold: '10rb+',
    platform: 'shopee',
  },
  // ── tambah produk: image: proxyImg('https://url-shopee-kamu') ──
];

export const getProductsByArticleTag = (articleCategory: string): ShopProduct[] => {
  const cat = articleCategory.toLowerCase();
  return SHOP_PRODUCTS.filter(p =>
    p.articleTags.some(t =>
      t.toLowerCase() === cat ||
      (cat === 'ai' && t.toLowerCase() === 'artificial intelligence') ||
      (cat === 'artificial intelligence' && t.toLowerCase() === 'ai')
    )
  ).slice(0, 4);
};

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

export const ProductCard: React.FC<{ product: ShopProduct; compact?: boolean }> = ({ product, compact }) => {
  // 0 = lewat proxy, 1 = URL asli, 2 = gagal semua
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  const src = stage === 0 ? product.image : originalFromProxy(product.image);

  return (
    <a
      href={product.affiliateUrl}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: 'block', textDecoration: 'none',
        background: C.s1, borderRadius: '16px',
        border: 'none', overflow: 'hidden',
      }}
    >
      {/* Foto */}
      <div style={{ position: 'relative', width: '100%', paddingTop: '100%', background: C.s2, overflow: 'hidden' }}>
        {stage < 2 ? (
          <img
            key={stage}
            src={src}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={() => setStage(s => (s === 0 ? 1 : 2))}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexDirection: 'column', gap: '8px',
          }}>
            <svg width="30" height="30" fill="none" stroke={C.dim} viewBox="0 0 24 24" strokeWidth={1.5}>
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 15l-5-5L5 21" />
            </svg>
            <span style={{ ...TX.meta, color: C.dim }}>Gambar belum tersedia</span>
          </div>
        )}
        {product.badge && (
          <span style={{
            position: 'absolute', top: '10px', left: '10px',
            padding: '5px 10px', borderRadius: '6px',
            background: C.red, color: 'var(--text)',
            ...sans, fontSize: '12px', fontWeight: 600,
          }}>
            {product.badge}
          </span>
        )}
      </div>

      {/* Info */}
      <div style={{ padding: '10px 12px 14px' }}>
        <p style={{ ...sans, fontSize: '13px', lineHeight: 1.45, color: C.text, margin: '0 0 8px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '38px' }}>
          {product.name}
        </p>
        <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '2px 6px', marginBottom: '6px' }}>
          <span style={{ ...sans, fontSize: '17px', color: C.text }}>{product.price}</span>
          {product.priceOri && <span style={{ ...sans, fontSize: '11px', color: C.dim, textDecoration: 'line-through' }}>{product.priceOri}</span>}
        </div>
        <div style={{ ...sans, display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: C.sub }}>
          <span aria-hidden="true" style={{ color: '#facc15' }}>★</span>{product.rating}
          <span style={{ marginLeft: '8px' }}>{product.sold} terjual</span>
        </div>
      </div>
    </a>
  );
};

export const AffiliateSection: React.FC<{ category: string }> = ({ category }) => {
  const products = getProductsByArticleTag(category);
  if (products.length === 0) return null;
  return (
    <div style={{ margin: '40px 0', padding: '20px', background: C.s1, borderRadius: '16px', border: 'none' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <span style={{ ...TX.title, fontSize: '17px' }}>Produk Terkait</span>
        <a href="/shop" style={{ ...TX.action, textDecoration: 'none' }}>Lihat semua</a>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: '10px' }}>
        {products.map(p => <ProductCard key={p.id} product={p} compact />)}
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

  const filtered = SHOP_PRODUCTS.filter(p => {
    const matchCat    = activeCat === 'Semua' || p.categories.includes(activeCat);
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
                        p.store.toLowerCase().includes(search.toLowerCase());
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

          {filtered.length === 0 ? (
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

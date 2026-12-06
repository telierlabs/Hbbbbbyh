import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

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

const C = {
  bg:     '#000',
  s1:     '#111',
  s2:     '#181818',
  border: '#242424',
  text:   '#fff',
  sub:    '#9a9a9a',
  dim:    '#555',
  red:    '#ff3b30',
};
const sans: React.CSSProperties = { fontFamily: "'Montserrat', sans-serif" };

const Stars: React.FC<{ r: number }> = ({ r }) => (
  <span style={{ display: 'flex', gap: '1px' }}>
    {[1,2,3,4,5].map(i => (
      <svg key={i} width="12" height="12" viewBox="0 0 24 24"
        fill={i <= Math.round(r) ? '#facc15' : 'none'} stroke="#facc15" strokeWidth={2}>
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
    ))}
  </span>
);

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
        border: `1px solid ${C.border}`, overflow: 'hidden',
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
            onError={() => setStage(s => (s === 0 ? 1 : 2))}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexDirection: 'column', gap: '6px',
          }}>
            <svg width="28" height="28" fill="none" stroke={C.dim} viewBox="0 0 24 24" strokeWidth={1.5}>
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 15l-5-5L5 21" />
            </svg>
            <span style={{ ...sans, fontSize: '11px', color: C.dim }}>Gambar error</span>
          </div>
        )}
        {product.badge && (
          <span style={{
            position: 'absolute', top: '10px', left: '10px',
            padding: '4px 8px', borderRadius: '6px',
            background: C.red, color: '#fff',
            ...sans, fontSize: '11px', fontWeight: 800, letterSpacing: '0.04em',
          }}>
            {product.badge}
          </span>
        )}
      </div>

      {/* Info */}
      <div style={{ padding: compact ? '10px' : '12px' }}>
        <p style={{
          ...sans, fontSize: compact ? '13px' : '14px', fontWeight: 600,
          color: C.text, lineHeight: 1.4, marginBottom: '6px',
          display: '-webkit-box', WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>
          {product.name}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
          <Stars r={product.rating} />
          <span style={{ ...sans, fontSize: '12px', color: C.sub }}>{product.sold}</span>
        </div>

        {/* Harga */}
        <div style={{ marginBottom: '12px' }}>
          <span style={{ ...sans, fontSize: compact ? '16px' : '18px', fontWeight: 800, color: C.text }}>
            {product.price}
          </span>
          {product.priceOri && (
            <span style={{ ...sans, fontSize: '12px', color: C.dim, textDecoration: 'line-through', marginLeft: '6px' }}>
              {product.priceOri}
            </span>
          )}
        </div>

        {/* Tombol — putih */}
        <div style={{
          height: '44px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: '#fff',
          borderRadius: '10px',
          ...sans, fontSize: '14px', fontWeight: 800, color: '#000',
        }}>
          Beli Sekarang
        </div>
      </div>
    </a>
  );
};

export const AffiliateSection: React.FC<{ category: string }> = ({ category }) => {
  const products = getProductsByArticleTag(category);
  if (products.length === 0) return null;
  return (
    <div style={{ margin: '40px 0', padding: '20px', background: C.s1, borderRadius: '16px', border: `1px solid ${C.border}` }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <span style={{ ...sans, fontSize: '15px', fontWeight: 800, color: C.text }}>Produk Terkait</span>
        <a href="/shop" style={{ ...sans, fontSize: '13px', color: C.sub, textDecoration: 'none' }}>Lihat semua →</a>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: '10px' }}>
        {products.map(p => <ProductCard key={p.id} product={p} compact />)}
      </div>
    </div>
  );
};

// ══════════════════════════════════════
//  HALAMAN SHOP — header sendiri (← Shop)
// ══════════════════════════════════════
const Shop: React.FC = () => {
  const navigate = useNavigate();
  const [activeCat, setActiveCat] = useState('Semua');
  const [search,    setSearch]    = useState('');
  const [scrolled,  setScrolled]  = useState(false);

  // Blur header setelah scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Header utama disembunyikan di /shop, jadi warna bar HP diatur dari sini (hitam)
  useEffect(() => {
    let meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.content = '#000000';
    document.documentElement.style.backgroundColor = '#000000';
    document.body.style.backgroundColor = '#000000';
  }, []);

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
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        .fade-up{animation:fadeUp 0.32s ease both}
        .cat-pill{transition:all 0.15s;cursor:pointer}
        .cat-pill:active{transform:scale(0.94)}
        .prod-tap:active{opacity:0.75}
        .shop-back:active{background:#1a1a1a}
        .shop-pills::-webkit-scrollbar{display:none}
      `}</style>

      <div style={{ minHeight: '100vh', background: C.bg, color: C.text, ...sans, paddingBottom: '80px' }}>

        {/* ── STICKY: header Shop + search + kategori ── */}
        <div style={{
          position: 'sticky', top: 0, zIndex: 40,
          paddingTop: 'env(safe-area-inset-top, 0px)',
          background: scrolled ? 'rgba(0,0,0,0.6)' : '#000',
          backdropFilter: scrolled ? 'blur(18px)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(18px)' : 'none',
          borderBottom: `1px solid ${scrolled ? '#1f1f1f' : 'transparent'}`,
          transition: 'background 0.25s, border-color 0.25s',
        }}>
          <div style={{ maxWidth: '480px', margin: '0 auto', padding: '0 12px' }}>

            {/* Header: ←  Shop */}
            <div style={{ display: 'grid', gridTemplateColumns: '48px 1fr 48px', alignItems: 'center', height: '60px' }}>
              <button
                onClick={goBack}
                aria-label="Kembali"
                className="shop-back"
                style={{
                  width: '44px', height: '44px', borderRadius: '50%',
                  background: 'transparent', border: 'none', color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                }}
              >
                <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
              </button>
              <div style={{ textAlign: 'center', fontSize: '18px', fontWeight: 800, letterSpacing: '0.02em' }}>Shop</div>
              <div />
            </div>

            {/* Search */}
            <div style={{ position: 'relative', padding: '0 4px' }}>
              <svg width="18" height="18" fill="none" stroke={C.sub} viewBox="0 0 24 24" strokeWidth={2}
                style={{ position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text" value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Cari di store"
                style={{
                  width: '100%', height: '44px',
                  padding: '0 40px 0 46px',
                  background: '#141414',
                  border: '1px solid #2a2a2a',
                  borderRadius: '100px',
                  color: C.text,
                  ...sans, fontSize: '14px', fontWeight: 500, outline: 'none',
                }}
              />
              {search && (
                <button onClick={() => setSearch('')} style={{
                  position: 'absolute', right: '18px', top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', color: C.sub, cursor: 'pointer', fontSize: '20px', lineHeight: 1,
                }}>×</button>
              )}
            </div>

            {/* Kategori — pil kecil */}
            <div className="shop-pills" style={{
              display: 'flex', gap: '8px', overflowX: 'auto',
              padding: '10px 4px 12px', scrollbarWidth: 'none',
            }}>
              {PRODUCT_CATEGORIES.map(cat => {
                const active = activeCat === cat;
                return (
                  <button key={cat} className="cat-pill"
                    onClick={() => setActiveCat(cat)}
                    style={{
                      flex: '0 0 auto',
                      height: '32px', padding: '0 14px', borderRadius: '100px',
                      background: active ? '#fff' : '#141414',
                      border: `1px solid ${active ? '#fff' : '#2a2a2a'}`,
                      ...sans, fontSize: '12px', fontWeight: active ? 800 : 600,
                      color: active ? '#000' : '#b5b5b5',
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
        <div style={{ maxWidth: '480px', margin: '0 auto', padding: '14px 16px 0' }}>
          <p style={{ fontSize: '13px', color: C.sub, fontWeight: 500, marginBottom: '14px' }}>
            {filtered.length} produk{activeCat !== 'Semua' ? ` · ${activeCat}` : ''}
          </p>

          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 0' }}>
              <svg width="44" height="44" fill="none" stroke={C.dim} viewBox="0 0 24 24" strokeWidth={1.5}
                style={{ margin: '0 auto 14px', display: 'block' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 9h14l1 12H4L5 9z" />
              </svg>
              <p style={{ fontSize: '15px', fontWeight: 700, color: C.sub, marginBottom: '4px' }}>Belum ada produk</p>
              <p style={{ fontSize: '13px', color: C.dim }}>Coba kategori lain</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: '12px' }}>
              {filtered.map((p, i) => (
                <div key={p.id} className="fade-up prod-tap" style={{ animationDelay: `${i * 0.04}s` }}>
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Shop;

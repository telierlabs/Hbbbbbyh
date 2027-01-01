import { goTo } from '../services/nav';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Product, fetchProducts, safeLink } from '../services/productService';
import { FlashPill, PriceLine, ProductImage } from './Shop';
import { UI, TX } from '../theme';
import { trackClick } from '../services/track';

const font = { fontFamily: UI.font };
const round: React.CSSProperties = { ...font, border: 'none', borderRadius: '999px', minHeight: '40px', padding: '0 18px', fontSize: '13px', background: 'var(--surface)', color: 'var(--text)', cursor: 'pointer' };

// Halaman produk: foto, judul, deskripsi, tombol Beli yang baru membuka link afiliasi
const ProductPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null | undefined>(undefined);

  useEffect(() => {
    window.scrollTo(0, 0);
    fetchProducts().then(list => setProduct(list.find(p => p.id === id) || null));
  }, [id]);

  return (
    <div className={product ? 'tn-prod' : 'tn-wide'} style={{ ...font, maxWidth: '560px', margin: '0 auto', boxSizing: 'border-box', minHeight: '100vh', padding: 'calc(12px + env(safe-area-inset-top, 0px)) 16px 120px', color: 'var(--text)' }}>
      <button type="button" style={{ ...round, marginBottom: '14px' }} onClick={() => goTo(navigate, '/shop')}>← Shop</button>
      {product === undefined && <p style={{ ...TX.desc, textAlign: 'center', padding: '60px 0' }}>Memuat produk...</p>}
      {product === null && <p style={{ ...TX.desc, textAlign: 'center', padding: '60px 0' }}>Produk tidak ditemukan.</p>}
      {product && (
        <>
          <div className="tn-prod-img"><ProductImage src={product.image} alt={product.name} radius="28px" /></div>
          <div className="tn-prod-info" style={{ marginTop: '18px', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-start' }}>
            {product.flashSale && <FlashPill />}
            <PriceLine product={product} big />
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 500, lineHeight: 1.4 }}>{product.name}</h1>
            {product.description && <p style={{ ...TX.desc, margin: 0, whiteSpace: 'pre-line', fontSize: '15px', lineHeight: 1.7 }}>{product.description}</p>}
            <p style={{ ...TX.meta, margin: 0, color: 'var(--mute)' }}>Link afiliasi, TelierNews bisa mendapat komisi.</p>
          </div>
          {safeLink(product.affiliateUrl) && (
            <div className="tn-buybar" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, padding: '12px 16px calc(12px + env(safe-area-inset-bottom, 0px))', background: 'var(--bg)', zIndex: 30 }}>
              <a href={product.affiliateUrl} target="_blank" rel="noopener noreferrer sponsored" onClick={() => trackClick(product.id!)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', maxWidth: '528px', margin: '0 auto', height: '52px', borderRadius: '999px', background: 'var(--text)', color: 'var(--bg)', fontSize: '16px', textDecoration: 'none' }}>
                Beli
              </a>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ProductPage;

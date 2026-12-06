import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { UI } from '../theme';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

const categories = [
  'Technology',
  'Artificial Intelligence',
  'Markets',
  'Business',
  'Politics',
  'Geopolitics',
  'Science',
  'Wealth',
];

const menuItems = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Editorial', path: '/editorial' },
  { label: 'Contact', path: '/contact' },
];

const safeDecode = (s: string): string => {
  try { return decodeURIComponent(s); } catch { return s; }
};

const SLIDE = '0.22s';

const MobileMenu: React.FC<MobileMenuProps> = ({ isOpen, onClose }) => {
  const location = useLocation();
  const currentPath = safeDecode(location.pathname);

  // Tutup dengan tombol Escape saat menu terbuka
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Scrim = SATU-SATUNYA lapisan blur. Tanpa animasi opacity (animasi pada
          elemen ber-blur memaksa hitung ulang blur tiap frame = berat).
          touch-action:none mencegah halaman di belakang ikut ter-scroll. */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed', inset: 0, zIndex: 190,
            background: UI.scrim,
            backdropFilter: UI.blur,
            WebkitBackdropFilter: UI.blur,
            touchAction: 'none',
          }}
        />
      )}

      {/* Panel transparan di atas scrim: latarnya tampak blur, tanpa blur kedua */}
      <div
        aria-hidden={!isOpen}
        role="dialog"
        aria-label="Menu"
        style={{
          position: 'fixed', top: 0, right: 0, bottom: 0,
          width: '88%', maxWidth: '380px',
          zIndex: 191,
          background: UI.glassMenu,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          transform: isOpen ? 'translate3d(0,0,0)' : 'translate3d(100%,0,0)',
          visibility: isOpen ? 'visible' : 'hidden',
          willChange: 'transform',
          transition: isOpen
            ? `transform ${SLIDE} ease-out, visibility 0s linear 0s`
            : `transform ${SLIDE} ease-in, visibility 0s linear ${SLIDE}`,
          fontFamily: UI.font,
          color: UI.text,
          paddingBottom: 'calc(32px + env(safe-area-inset-bottom, 0px))',
        }}
      >
        {/* TOP BAR */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: 'calc(env(safe-area-inset-top, 0px) + 8px) 20px 8px',
          minHeight: '64px',
        }}>
          <span style={{ fontSize: '22px', fontWeight: 500, color: UI.text, letterSpacing: '-0.01em' }}>
            Menu
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              minHeight: '44px', padding: '0 4px',
              fontFamily: UI.font, fontSize: '16px', fontWeight: 500, color: UI.text,
            }}
          >
            Tutup
          </button>
        </div>

        {/* MAIN NAV */}
        <nav style={{ padding: '8px 20px 0' }}>
          {menuItems.map((item) => {
            const active = currentPath === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                aria-current={active ? 'page' : undefined}
                style={{
                  display: 'flex', alignItems: 'center',
                  minHeight: '54px', textDecoration: 'none',
                }}
              >
                <span style={{
                  fontSize: '20px', fontWeight: 500,
                  color: active ? UI.text : UI.textDim,
                  letterSpacing: '-0.01em',
                }}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* CATEGORIES */}
        <div style={{ padding: '28px 20px 0' }}>
          <p style={{
            fontSize: '14px', fontWeight: 500, color: UI.textMute,
            margin: '0 0 4px',
          }}>
            Kategori
          </p>

          {categories.map((label) => {
            const active = currentPath === `/category/${label}`;
            return (
              <Link
                key={label}
                to={`/category/${encodeURIComponent(label)}`}
                onClick={onClose}
                aria-current={active ? 'page' : undefined}
                style={{
                  display: 'flex', alignItems: 'center',
                  minHeight: '48px', textDecoration: 'none',
                }}
              >
                <span style={{
                  fontSize: '17px', fontWeight: 400,
                  color: active ? UI.text : UI.textDim,
                }}>
                  {label}
                </span>
              </Link>
            );
          })}
        </div>

        {/* BOTTOM */}
        <p style={{
          margin: '32px 20px 0',
          fontSize: '13px', color: UI.textMute,
        }}>
          © {new Date().getFullYear()} TelierNews · v2.0
        </p>
      </div>
    </>
  );
};

export default React.memo(MobileMenu);

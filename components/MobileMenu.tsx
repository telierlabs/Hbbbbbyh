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

const SLIDE = '0.28s';

const MobileMenu: React.FC<MobileMenuProps> = ({ isOpen, onClose }) => {
  const location = useLocation();
  const currentPath = safeDecode(location.pathname);

  // Kunci scroll halaman di belakang + tutup dengan tombol Escape saat menu terbuka
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  return (
    <>
      {/* Scrim: gelap tipis + blur ringan. Hanya dirender saat menu terbuka. */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed', inset: 0, zIndex: 190,
            background: UI.scrim,
            backdropFilter: UI.blur,
            WebkitBackdropFilter: UI.blur,
          }}
        />
      )}

      {/* Panel */}
      <div
        aria-hidden={!isOpen}
        role="dialog"
        aria-label="Menu"
        style={{
          position: 'fixed', top: 0, right: 0, bottom: 0,
          width: '88%', maxWidth: '380px',
          zIndex: 191,
          background: UI.panelBg,
          borderLeft: `1px solid ${UI.line}`,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          visibility: isOpen ? 'visible' : 'hidden',
          transition: isOpen
            ? `transform ${SLIDE} cubic-bezier(0.4,0,0.2,1), visibility 0s linear 0s`
            : `transform ${SLIDE} cubic-bezier(0.4,0,0.2,1), visibility 0s linear ${SLIDE}`,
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
          position: 'sticky', top: 0, background: UI.panelBg, zIndex: 10,
          borderBottom: `1px solid ${UI.line}`,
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
                  fontSize: '20px', fontWeight: 500, color: UI.text,
                  letterSpacing: '-0.01em',
                  paddingBottom: '4px',
                  borderBottom: active ? `2px solid ${UI.text}` : '2px solid transparent',
                }}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* DIVIDER */}
        <div style={{ height: '1px', background: UI.line, margin: '14px 20px 18px' }} />

        {/* CATEGORIES */}
        <div style={{ padding: '0 20px' }}>
          <p style={{
            fontSize: '14px', fontWeight: 500, color: UI.textMute,
            margin: '0 0 4px',
          }}>
            Kategori
          </p>

          {categories.map((label) => {
            const catPath = `/category/${label}`;
            const active = currentPath === catPath;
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
                  fontSize: '17px', fontWeight: 400, color: UI.text,
                  paddingBottom: '3px',
                  borderBottom: active ? `2px solid ${UI.text}` : '2px solid transparent',
                }}>
                  {label}
                </span>
              </Link>
            );
          })}
        </div>

        {/* BOTTOM */}
        <p style={{
          margin: '24px 20px 0',
          paddingTop: '18px',
          borderTop: `1px solid ${UI.line}`,
          fontSize: '13px', color: UI.textMute,
        }}>
          © {new Date().getFullYear()} TelierNews · v2.0
        </p>
      </div>
    </>
  );
};

export default MobileMenu;

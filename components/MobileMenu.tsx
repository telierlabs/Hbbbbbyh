import React, { useEffect, useRef } from 'react';
import { useSwipeClose } from '../services/swipe';
import { Link, useLocation } from 'react-router-dom';
import { UI } from '../theme';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  unread?: number;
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
  { label: 'Timeline', path: '/timeline' },
  { label: 'Newsletter', path: '/newsletter' },
  { label: 'Notifikasi', path: '/notifikasi' },
  { label: 'Peta Dunia', path: '/world' },
  { label: 'Jam Dunia', path: '/jam' },
  { label: 'About', path: '/about' },
  { label: 'Editorial', path: '/editorial' },
  { label: 'Contact', path: '/contact' },
];

const games = [
  { label: 'Kuis Harian', path: '/quiz/harian' },
  { label: 'Susun Kata', path: '/quiz/kata' },
  { label: 'Urutkan Waktu', path: '/quiz/urut' },
  { label: 'Cocokkan', path: '/quiz/cocok' },
  { label: 'Tantangan Dunia', path: '/quiz' },
];

const safeDecode = (s: string): string => {
  try { return decodeURIComponent(s); } catch { return s; }
};

const SLIDE = '0.3s';
const CURVE = 'cubic-bezier(.32,.72,0,1)';

const MobileMenu: React.FC<MobileMenuProps> = ({ isOpen, onClose, unread = 0 }) => {
  const location = useLocation();
  const currentPath = safeDecode(location.pathname);

  const panel = useRef<HTMLDivElement>(null);
  useSwipeClose(panel, isOpen, onClose);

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
            background: 'rgba(0,0,0,0.5)',
            touchAction: 'none',
          }}
        />
      )}

      {/* Panel transparan di atas scrim: latarnya tampak blur, tanpa blur kedua */}
      <div
        ref={panel}
        aria-hidden={!isOpen}
        role="dialog"
        aria-label="Menu"
        style={{
          position: 'fixed', top: 0, right: 0, bottom: 0,
          width: '62%', minWidth: '240px', maxWidth: '320px',
          zIndex: 191,
          background: 'var(--bg)',
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          transform: isOpen ? 'translate3d(0,0,0)' : 'translate3d(100%,0,0)',
          visibility: isOpen ? 'visible' : 'hidden',
          willChange: 'transform',
          touchAction: 'pan-y',
          transition: isOpen
            ? `transform ${SLIDE} ${CURVE}, visibility 0s linear 0s`
            : `transform ${SLIDE} ${CURVE}, visibility 0s linear ${SLIDE}`,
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
        <div style={{ padding: '4px 20px 12px' }}>
          <Link to="/subscribe" onClick={onClose} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '48px', borderRadius: '999px', background: 'var(--text)', color: 'var(--bg)', fontSize: '15px', textDecoration: 'none' }}>Langganan</Link>
        </div>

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
                  minHeight: '42px', textDecoration: 'none',
                }}
              >
                <span style={{
                  fontSize: '17px', fontWeight: 500,
                  color: active ? UI.text : UI.textDim,
                  letterSpacing: '-0.01em',
                }}>
                  {item.label}
                </span>
                {item.path === '/notifikasi' && unread > 0 && (
                  <span style={{ marginLeft: 'auto', padding: '2px 10px', borderRadius: '999px', background: 'var(--text)', color: 'var(--bg)', fontSize: '12px' }}>{unread} baru</span>
                )}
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
                  minHeight: '42px', textDecoration: 'none',
                }}
              >
                <span style={{
                  fontSize: '15px',
                  color: active ? UI.text : UI.textDim,
                }}>
                  {label}
                </span>
              </Link>
            );
          })}
        </div>

        {/* DEEP DIVE per kategori */}
        <div style={{ padding: '24px 20px 0' }}>
          <Link to="/deep-dive" onClick={onClose} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: '32px', textDecoration: 'none', fontSize: '14px', fontWeight: 500, color: UI.textMute }}><span>Deep Dive</span><span style={{ fontSize: '12px' }}>Lihat semua</span></Link>
          {categories.map(label => (
            <Link key={label} to={`/deep-dive?cat=${encodeURIComponent(label)}`} onClick={onClose}
              style={{ display: 'flex', alignItems: 'center', minHeight: '42px', textDecoration: 'none' }}>
              <span style={{ fontSize: '15px', color: location.pathname === '/deep-dive' && new URLSearchParams(location.search).get('cat') === label ? UI.text : UI.textDim }}>{label}</span>
            </Link>
          ))}
        </div>

        {/* GAME */}
        <div style={{ padding: '24px 20px 0' }}>
          <p style={{ fontSize: '14px', fontWeight: 500, color: UI.textMute, margin: '0 0 4px' }}>Game</p>
          {games.map(g => (
            <Link key={g.path} to={g.path} onClick={onClose} aria-current={currentPath === g.path ? 'page' : undefined} style={{ display: 'flex', alignItems: 'center', minHeight: '42px', textDecoration: 'none' }}>
              <span style={{ fontSize: '15px', color: currentPath === g.path ? UI.text : UI.textDim }}>{g.label}</span>
            </Link>
          ))}
        </div>

        {/* BOTTOM */}
        <p style={{
          margin: '32px 20px 0',
          fontSize: '13px', color: UI.textMute,
        }}>
          © {new Date().getFullYear()} TelierNews
        </p>
      </div>
    </>
  );
};

export default React.memo(MobileMenu);

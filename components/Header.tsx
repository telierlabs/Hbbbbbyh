import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  onAuthStateChanged, signOut, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, signInWithPopup,
  GoogleAuthProvider, OAuthProvider
} from 'firebase/auth';
import { auth } from '../services/firebase';
import { UI } from '../theme';
import { Person } from './NewsCard';
import { useSwipeClose } from '../services/swipe';
import { useTheme } from '../services/themeMode';
import {
  BookmarkItem, fetchBookmarks, removeBookmark, subscribeToBookmarks
} from '../services/articleService';

interface HeaderProps {
  onMenuToggle: () => void;
  unread?: number;
  onSearch: (query: string) => void;
}

/* ─────────────────────────────────────────────────────────────────────────────
   PANEL BOOKMARK — komponen terpisah, HANYA dirender saat dibuka.
   Jadi: tidak ikut re-render saat scroll, listener Firestore hanya hidup selama
   panel terbuka, gambar lazy, dan daftar dimuat bertahap (15 per halaman).
───────────────────────────────────────────────────────────────────────────── */
const PAGE_SIZE = 15;

const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

interface BookmarkPanelProps {
  userId: string | null;
  isLoggedIn: boolean;
  onClose: () => void;
  onLogin: () => void;
  onNavigate: (path: string) => void;
}

const BookmarkPanel: React.FC<BookmarkPanelProps> = ({ userId, isLoggedIn, onClose, onLogin, onNavigate }) => {
  const [items, setItems] = useState<BookmarkItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');

  // Sumber data: login → listener realtime (hidup hanya selama panel terbuka),
  // belum login → baca penyimpanan lokal + dengar event 'bookmarks-updated'.
  useEffect(() => {
    let alive = true;
    const apply = (b: BookmarkItem[]) => { if (alive) { setItems(b); setLoaded(true); } };

    if (userId) {
      const unsub = subscribeToBookmarks(userId, apply);
      return () => { alive = false; unsub(); };
    }

    const load = () => { fetchBookmarks(null).then(apply).catch(() => apply([])); };
    load();
    window.addEventListener('bookmarks-updated', load);
    return () => { alive = false; window.removeEventListener('bookmarks-updated', load); };
  }, [userId]);

  const panel = useRef<HTMLDivElement>(null);
  const dismiss = useSwipeClose(panel, true, onClose, true);

  // Escape untuk menutup
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleDelete = async (id: string) => {
    const backup = items;
    setItems(prev => prev.filter(b => b.id !== id)); // langsung hilang di layar
    try {
      await removeBookmark(userId, id);
      window.dispatchEvent(new Event('bookmarks-updated')); // update badge & tombol bookmark
    } catch (err) {
      console.error('Hapus bookmark gagal:', err);
      setItems(backup);
    }
  };

  const cats = Array.from(new Set(items.map(b => b.category)));
  const activeCat = cats.includes(cat) ? cat : '';
  const found = items.filter(b => (!activeCat || b.category === activeCat) && `${b.title} ${b.author}`.toLowerCase().includes(q.trim().toLowerCase()));
  const visible = found.slice(0, limit);

  return (
    <div
      onClick={dismiss}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: UI.scrim,
        backdropFilter: UI.blur,
        WebkitBackdropFilter: UI.blur,
        touchAction: 'none',
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-label="Bookmark"
        onClick={e => e.stopPropagation()}
        style={{
          position: 'absolute', top: 0, right: 0, bottom: 0,
          width: '100%', maxWidth: '480px',
          background: 'var(--bg)',
          overflowY: 'auto', overscrollBehavior: 'contain',
          touchAction: 'pan-y',
          willChange: 'transform',
          animation: 'tn-bm-in 0.3s cubic-bezier(.32,.72,0,1)',
          fontFamily: UI.font, color: UI.text,
          paddingBottom: 'calc(40px + env(safe-area-inset-bottom, 0px))',
        }}
      >
        {/* TOP BAR */}
        <div style={{
          position: 'sticky', top: 0, background: 'var(--bg)', zIndex: 5,
          padding: 'calc(env(safe-area-inset-top, 0px) + 8px) 20px 8px',
          minHeight: '64px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span style={{ fontSize: '22px', fontWeight: 500, color: UI.text, letterSpacing: '-0.01em' }}>
            Bookmark
          </span>
          <button
            type="button"
            onClick={dismiss}
            style={{
              background: 'var(--surface)', border: 'none', cursor: 'pointer', borderRadius: '999px',
              minHeight: '44px', padding: '0 20px',
              fontFamily: UI.font, fontSize: '16px', fontWeight: 500, color: UI.text,
            }}
          >
            Tutup
          </button>
        </div>

        <div style={{ padding: '18px 20px 0' }}>
          {!isLoggedIn && (
            <div
              onClick={onLogin}
              role="button"
              style={{
                marginBottom: '12px', cursor: 'pointer',
                fontSize: '15px', lineHeight: 1.45, color: UI.text,
              }}
            >
              <span style={{ fontWeight: 500, textDecoration: 'underline' }}>Login</span>
              {' '}supaya bookmark ikut di semua perangkat.
            </div>
          )}

          {!loaded ? (
            <p style={{ fontSize: '16px', color: UI.textSoft, padding: '40px 0', textAlign: 'center', margin: 0 }}>
              Memuat...
            </p>
          ) : items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '70px 8px 0' }}>
              <p style={{ fontSize: '22px', fontWeight: 500, margin: '0 0 10px', color: UI.text }}>
                Belum ada artikel
              </p>
              <p style={{ fontSize: '16px', lineHeight: 1.5, margin: 0, color: UI.textSoft }}>
                Ketuk tombol bookmark di berita mana pun, nanti muncul di sini.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/')}
                style={{
                  marginTop: '24px', minHeight: '48px', padding: '0 24px',
                  background: 'var(--text)', color: 'var(--bg)', border: 'none', borderRadius: '999px',
                  fontFamily: UI.font, fontSize: '15px', fontWeight: 600, cursor: 'pointer',
                }}
              >
                Jelajahi berita
              </button>
            </div>
          ) : (
            <>
              <p style={{ fontSize: '15px', color: UI.textSoft, margin: '0 0 6px' }}>
                {items.length} artikel tersimpan
              </p>

              <input type="search" aria-label="Cari di bookmark" placeholder="Cari di bookmark..." value={q} onChange={e => setQ(e.target.value)}
                style={{ width: '100%', boxSizing: 'border-box', marginTop: '10px', height: '46px', padding: '0 20px', borderRadius: '999px', border: 'none', outline: 'none', background: 'var(--surface)', color: 'var(--text)', fontSize: '16px', fontFamily: UI.font }} />
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginTop: '10px', touchAction: 'pan-x' }}>
                {['', ...cats].map(c => (
                  <button key={c || 'all'} type="button" aria-pressed={activeCat === c} onClick={() => setCat(c)}
                    style={{ flexShrink: 0, height: '38px', padding: '0 16px', borderRadius: '999px', border: 'none', cursor: 'pointer', fontSize: '14px', fontFamily: UI.font, background: activeCat === c ? 'var(--text)' : 'var(--surface)', color: activeCat === c ? 'var(--bg)' : 'var(--text)' }}>{c || 'Semua'}</button>
                ))}
              </div>
              {found.length === 0 && <p style={{ fontSize: '15px', color: UI.textMute, textAlign: 'center', padding: '30px 0' }}>Tidak ada yang cocok</p>}

              {Array.from(new Set(visible.map(b => b.category))).map(cat => (
                <section key={cat} style={{ marginTop: '26px' }}>
                  <h2 style={{ fontSize: '18px', margin: '0 0 12px', color: UI.text }}>{cat}</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', borderRadius: '24px', overflow: 'hidden' }}>
                    {visible.filter(b => b.category === cat).map(bm => (
                      <article key={bm.id} style={{ background: 'var(--surface)', borderRadius: '6px', padding: '16px' }}>
                        <div onClick={() => onNavigate(`/news/${bm.id}`)} style={{ display: 'flex', gap: '14px', cursor: 'pointer' }}>
                          <img src={bm.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" style={{ width: '76px', height: '76px', borderRadius: '16px', objectFit: 'cover', flexShrink: 0 }} />
                          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ fontSize: '16px', lineHeight: 1.45, color: UI.text, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{bm.title}</div>
                            <Person name={bm.author} />
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '12px' }}>
                          <span style={{ fontSize: '14px', color: UI.textMute }}>{formatDate(bm.publishedAt)}</span>
                          <button type="button" onClick={() => handleDelete(bm.id)} style={{ height: '40px', padding: '0 20px', borderRadius: '999px', border: 'none', background: 'var(--surface2)', color: UI.danger, fontFamily: UI.font, fontSize: '14px', cursor: 'pointer' }}>Hapus</button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}

              {items.length > limit && (
                <button
                  type="button"
                  onClick={() => setLimit(n => n + PAGE_SIZE)}
                  style={{
                    display: 'block', width: '100%', marginTop: '8px', minHeight: '50px',
                    background: '#fff', color: '#000', border: 'none',
                    borderRadius: '12px', fontFamily: UI.font, fontSize: '15px', fontWeight: 600, cursor: 'pointer',
                  }}
                >
                  Muat lebih banyak ({items.length - limit})
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────────────────────
   HEADER
───────────────────────────────────────────────────────────────────────────── */
const Header: React.FC<HeaderProps> = ({ onMenuToggle, onSearch, unread = 0 }) => {
  const location  = useLocation();
  const navigate  = useNavigate();
  const [userId,         setUserId]         = useState<string | null>(null);
  const [isLoggedIn,     setIsLoggedIn]     = useState(false);
  const [showLoginPopup, setShowLoginPopup] = useState(false);
  const [scrolled,       setScrolled]       = useState(false);
  const [email,          setEmail]          = useState('');
  const [password,       setPassword]       = useState('');
  const [error,          setError]          = useState('');
  const [loading,        setLoading]        = useState(false);
  const [isSignUp,       setIsSignUp]       = useState(false);
  const [showSearch,     setShowSearch]     = useState(false);
  const [searchQuery,    setSearchQuery]    = useState('');
  const [showBookmarks,  setShowBookmarks]  = useState(false);
  const [bmCount,        setBmCount]        = useState(0);
  const [nightMode,      setNightMode]      = useState(false);

  const isAdminPage  = location.pathname.startsWith('/admin');
  const isNewsDetail = location.pathname.startsWith('/news/');
  const isShopPage   = location.pathname.startsWith('/shop');

  // ── TEMA HEADER ───────────────────────────────────────────────────────────
  // isDark  : halaman latar hitam (home, shop, quiz, dll)  → icon putih
  // !isDark : halaman latar putih (detail artikel, about, dll) → icon hitam
  const { theme } = useTheme();
  const isTop = !scrolled;
  // Di puncak Beranda header berada di atas hero yang selalu terang.
  const searchGlass = showSearch && !searchQuery.trim();
  const overHero = location.pathname === '/' && isTop && (!showSearch || searchGlass);
  const iconDark = overHero || theme === 'light';
  const fg = iconDark ? '#111111' : '#f2f2f2';
  const fgContrast = iconDark ? '#ffffff' : '#111111';
  const logoDark = iconDark;
  const glass = !overHero && !searchGlass && scrolled && !searchQuery.trim();
  const headerBg = searchGlass ? 'transparent'
    : overHero ? 'linear-gradient(to bottom, rgba(0,0,0,0.26) 0%, rgba(0,0,0,0.10) 55%, rgba(0,0,0,0) 100%)'
    : glass ? (theme === 'dark' ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.55)') : 'var(--bg)';

  // Warna status bar HP disamakan dengan latar halaman.
  const statusColor = theme === 'dark' ? '#121212' : '#eef0f2';

  // Pencarian hanya bekerja di Beranda & Kategori. Di halaman lain, buka pencarian = pindah ke Beranda dulu.
  const isSearchable = location.pathname === '/' || location.pathname.startsWith('/category/');
  const keepSearchOnNav = useRef(false);

  // Badge hitungan bookmark: cukup baca jumlahnya (sekali), TANPA listener realtime.
  // Diperbarui saat login berubah atau saat ada event 'bookmarks-updated' (dikirim tombol bookmark).
  const refreshCount = useCallback(async (uid: string | null) => {
    try {
      const bms = await fetchBookmarks(uid);
      setBmCount(bms.length);
    } catch {
      /* abaikan: badge tidak kritis */
    }
  }, []);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setIsLoggedIn(!!user);
      const uid = user?.uid || null;
      setUserId(uid);
      refreshCount(uid);
    });
    return () => unsubAuth();
  }, [refreshCount]);

  useEffect(() => {
    const onUpdate = () => { refreshCount(userId); };
    window.addEventListener('bookmarks-updated', onUpdate);
    return () => window.removeEventListener('bookmarks-updated', onUpdate);
  }, [userId, refreshCount]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Pindah halaman → balik ke posisi atas, jadi state scrolled ikut di-reset
  useEffect(() => {
    setScrolled(window.scrollY > 10);
  }, [location.pathname]);

  // Mode malam hanya berlaku di halaman berita (tombolnya cuma ada di sana).
  useEffect(() => {
    document.body.classList.toggle('tn-night-mode', nightMode && isNewsDetail);
    return () => document.body.classList.remove('tn-night-mode');
  }, [nightMode, isNewsDetail]);

  // Warna bar browser/PWA HP (theme-color) ikut header
  useEffect(() => {
    let meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.content = statusColor;

    // Bar navigasi bawah HP (3 tombol) mengambil warna dari latar html/body, bukan dari theme-color.
    document.documentElement.style.backgroundColor = statusColor;
    document.body.style.backgroundColor = statusColor;
  }, [statusColor]);

  // Pindah halaman: tutup kolom pencarian (App.tsx juga mengosongkan kata kunci), kecuali
  // perpindahan itu berasal dari membuka pencarian di halaman non-Beranda.
  useEffect(() => {
    if (keepSearchOnNav.current) { keepSearchOnNav.current = false; return; }
    setShowSearch(false);
    setSearchQuery('');
  }, [location.pathname]);

  const handleSearchToggle = () => {
    if (!showSearch && !isSearchable) {
      keepSearchOnNav.current = true;
      navigate('/');
    }
    setShowSearch(!showSearch);
    if (showSearch) { setSearchQuery(''); onSearch(''); }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    onSearch(e.target.value);
  };

  const openLoginPopup = () => {
    setShowLoginPopup(true); setEmail(''); setPassword(''); setError(''); setIsSignUp(false);
  };

  const handleProfileClick = () => {
    if (isLoggedIn) navigate('/profile');
    else openLoginPopup();
  };

  const handleLogout = async () => {
    await signOut(auth);
    localStorage.removeItem('admin_secret_code');
    navigate('/');
  };

  const closePopup = () => {
    setShowLoginPopup(false); setEmail(''); setPassword('');
    setError(''); setLoading(false); setIsSignUp(false);
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      if (isSignUp) await createUserWithEmailAndPassword(auth, email, password);
      else await signInWithEmailAndPassword(auth, email, password);
      closePopup(); navigate('/profile');
    } catch (err: any) {
      if      (err.code === 'auth/user-not-found')       setError('Akun tidak ditemukan.');
      else if (err.code === 'auth/wrong-password')       setError('Password salah!');
      else if (err.code === 'auth/email-already-in-use') { setError('Email sudah terdaftar.'); setIsSignUp(false); }
      else if (err.code === 'auth/weak-password')        setError('Password minimal 6 karakter.');
      else if (err.code === 'auth/invalid-email')        setError('Format email salah!');
      else setError('Login gagal! Cek email dan password.');
    } finally { setLoading(false); }
  };

  const handleGoogleLogin = async () => {
    setError(''); setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
      closePopup(); navigate('/profile');
    } catch (err: any) {
      setError(err.code === 'auth/popup-closed-by-user' ? 'Login dibatalkan.' : 'Login Google gagal!');
      setLoading(false);
    }
  };

  const handleAppleLogin = async () => {
    setError(''); setLoading(true);
    try {
      await signInWithPopup(auth, new OAuthProvider('apple.com'));
      closePopup(); navigate('/profile');
    } catch (err: any) {
      setError(err.code === 'auth/popup-closed-by-user' ? 'Login dibatalkan.' : 'Login Apple gagal!');
      setLoading(false);
    }
  };

  const closeBookmarks = useCallback(() => setShowBookmarks(false), []);

  return (
    <>
      <style>{`
        /* Mode malam pakai overlay, BUKAN filter di body: filter di body bikin elemen position:fixed
           (navbar, tombol) ikut ter-scroll dan tidak menempel di layar. */
        body.tn-night-mode::after {
          content: ''; position: fixed; inset: 0; z-index: 9998; pointer-events: none;
          backdrop-filter: brightness(0.7) sepia(0.2);
          -webkit-backdrop-filter: brightness(0.7) sepia(0.2);
        }
        .tn-search-glass, .tn-search-glass.tn-hdr-input { background: rgba(255,255,255,0.68); color: #111; border-color: transparent; }
        .tn-search-glass.tn-hdr-input::placeholder { color: rgba(0,0,0,0.55); }
        .tn-search-glass.tn-hdr-input:focus { border-color: transparent; }
        .tn-login { background: var(--bg); color: var(--text); }
        .tn-login h2, .tn-login label { color: var(--text); font-size: 15px; text-transform: none; letter-spacing: 0; }
        .tn-login h2 { font-size: 20px; }
        .tn-login p, .tn-login span { color: var(--mute); background: transparent; }
        #root .tn-login input, #root .tn-login button { border-radius: 999px; border: none; }
        #root .tn-login input { background: var(--surface); color: var(--text); }
        #root .tn-login button:not([type="submit"]) { background: var(--surface); color: var(--text); }
        #root .tn-login button[type="submit"] { background: var(--text); color: var(--bg); }
        #root .tn-login button svg + span, #root .tn-login button span { color: inherit; }
        #root .tn-login .border-t { border: none; }
        #root .tn-login .tn-guest { width: 100%; height: 46px; margin-top: -10px; font-size: 14px; }
        .tn-hdr-btn { color: var(--tn-hdr-fg); opacity: 0.9; transition: opacity 0.2s; }
        .tn-hdr-btn:hover { opacity: 1; }
        .tn-hdr-input {
          background: var(--tn-hdr-input-bg); color: var(--tn-hdr-fg);
          border: 1px solid var(--tn-hdr-input-border);
        }
        .tn-hdr-input::placeholder { color: var(--tn-hdr-placeholder); }
        .tn-hdr-input:focus { outline: none; border-color: var(--tn-hdr-fg); }
        /* Animasi panel bookmark: hanya transform (tanpa opacity, supaya blur tidak dihitung ulang tiap frame) */
        @keyframes tn-bm-in { from { transform: translate3d(100%,0,0); } to { transform: translate3d(0,0,0); } }
      `}</style>

      {/* paddingTop = safe-area (notch / status bar PWA iOS). Background & blur header ikut menutup area itu. */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300${glass ? ' tn-glass' : ''}`}
        style={{
          '--tn-hdr-fg': fg,
          '--tn-hdr-input-bg': iconDark ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.10)',
          '--tn-hdr-input-border': iconDark ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.20)',
          '--tn-hdr-placeholder': iconDark ? 'rgba(0,0,0,0.40)' : 'rgba(255,255,255,0.50)',
          color: fg,
          background: headerBg,
          border: 'none',
          paddingTop: 'env(safe-area-inset-top, 0px)',
        } as React.CSSProperties}
      >
        <div className="w-full max-w-[760px] mx-auto px-4">
          <div className="flex justify-between items-center h-16">
            {showSearch ? (
              <div className="flex items-center gap-2 flex-1">
                <input
                  autoFocus type="text" value={searchQuery}
                  onChange={handleSearchChange} placeholder="Cari berita..."
                  className={`tn-hdr-input flex-1 rounded-full px-5 py-2 text-base${searchGlass ? ' tn-glass tn-search-glass' : ''}`}
                />
                <button onClick={handleSearchToggle} aria-label="Tutup pencarian" className={`tn-hdr-btn w-10 h-10 rounded-full flex items-center justify-center${searchGlass ? ' tn-glass tn-search-glass' : ''}`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ) : (
              <>
                <Link to="/" className="hover:opacity-75 transition-opacity min-w-0 mr-2">
                  {/* Logo aslinya hitam transparan: dibalik jadi putih kalau latarnya gelap */}
                  <img
                    src="/IMG_20260220_144200.png" alt="TelierNews"
                    className="max-h-10 max-w-full h-auto object-contain transition-[filter] duration-300"
                    style={{ filter: logoDark ? 'none' : 'brightness(0) invert(1)' }}
                  />
                </Link>

                <div className="flex items-center flex-shrink-0">
                  {isAdminPage ? (
                    isLoggedIn && (
                      <button onClick={handleLogout} className="px-4 py-2 text-sm font-medium border border-red-500 text-red-500 rounded-full hover:bg-red-500 hover:text-white transition-all">
                        Logout
                      </button>
                    )
                  ) : (
                    <>
                      {/* Search */}
                      <button onClick={handleSearchToggle} aria-label="Cari" className="tn-hdr-btn w-10 h-11 flex items-center justify-center">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                      </button>

                      {/* Shop */}
                      <button
                        onClick={() => navigate('/shop')}
                        aria-label="Shop"
                        className="tn-hdr-btn w-10 h-11 flex items-center justify-center"
                        title="Shop"
                        style={{ opacity: isShopPage ? 1 : undefined }}
                      >
                        <svg
                          width="22" height="22" fill="none" viewBox="0 0 24 24"
                          stroke="currentColor" strokeWidth={1.8}
                          className="lg:w-6"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round"
                            d="M16 11V7a4 4 0 00-8 0v4" />
                          <path strokeLinecap="round" strokeLinejoin="round"
                            d="M5 9h14l1 12H4L5 9z" />
                        </svg>
                      </button>

                      {/* Bookmark */}
                      <button
                        onClick={() => setShowBookmarks(true)}
                        aria-label="Bookmark"
                        className="tn-hdr-btn w-10 h-11 flex items-center justify-center relative"
                      >
                        <svg className="w-5 h-5" fill={bmCount > 0 ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                        </svg>
                        {bmCount > 0 && (
                          <span style={{
                            position: 'absolute', top: '6px', right: '4px',
                            minWidth: '16px', height: '16px', padding: '0 3px', borderRadius: '8px',
                            background: fg, color: fgContrast,
                            fontSize: '10px', fontWeight: 600,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontFamily: UI.font,
                          }}>
                            {bmCount > 9 ? '9+' : bmCount}
                          </span>
                        )}
                      </button>

                      {/* Profile */}
                      <button onClick={handleProfileClick} aria-label="Profil" className="tn-hdr-btn w-10 h-11 flex items-center justify-center">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </button>

                      {/* Menu */}
                      <button onClick={onMenuToggle} aria-label={unread > 0 ? `Menu, ${unread} notifikasi baru` : 'Menu'} className="tn-hdr-btn relative w-10 h-11 flex items-center justify-center">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 17h16" />
                        </svg>
                        {unread > 0 && <span aria-hidden="true" style={{ position: 'absolute', top: 3, right: 0, minWidth: 17, height: 17, padding: '0 4px', boxSizing: 'border-box', borderRadius: 999, background: '#e5484d', color: '#fff', fontSize: 10, lineHeight: '17px', textAlign: 'center' }}>{unread > 9 ? '9+' : unread}</span>}
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── PANEL BOOKMARK (hanya ada di DOM saat dibuka) ── */}
      {showBookmarks && (
        <BookmarkPanel
          userId={userId}
          isLoggedIn={isLoggedIn}
          onClose={closeBookmarks}
          onLogin={() => { setShowBookmarks(false); openLoginPopup(); }}
          onNavigate={(path) => { setShowBookmarks(false); navigate(path); }}
        />
      )}

      {/* Night mode button */}
      {isNewsDetail && (
        <div style={{ position: 'fixed', bottom: '82px', right: '16px', zIndex: 41, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            onClick={() => setNightMode(!nightMode)}
            title="Mode Malam"
            aria-label="Mode Malam"
            style={{
              width: '46px', height: '46px', borderRadius: '50%',
              background: nightMode ? '#fff' : '#111',
              border: nightMode ? '1px solid #fff' : '1px solid #222',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', color: nightMode ? '#000' : '#666', transition: 'all 0.2s',
            }}
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
            </svg>
          </button>
        </div>
      )}

      {/* LOGIN POPUP */}
      {showLoginPopup && (
        <div className="fixed inset-0 z-[210] bg-black/60 flex items-center justify-center p-4" onClick={closePopup}>
          <div className="tn-login rounded-3xl p-7 max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">{isSignUp ? 'Daftar' : 'Login'} TelierNews</h2>
              <button onClick={closePopup} className="text-gray-400 hover:text-black text-2xl">×</button>
            </div>
            <p className="text-gray-600 text-sm mb-6">{isSignUp ? 'Buat akun baru untuk akses fitur lengkap' : 'Login untuk akses fitur lengkap TelierNews'}</p>
            <form onSubmit={handleEmailLogin} className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-bold mb-2 uppercase tracking-wide">Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black"
                  placeholder="nama@email.com" required disabled={loading} />
              </div>
              <div>
                <label className="block text-sm font-bold mb-2 uppercase tracking-wide">Password</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black"
                  placeholder="••••••••" required minLength={6} disabled={loading} />
                {isSignUp && <p className="text-xs text-gray-500 mt-1">Minimal 6 karakter</p>}
              </div>
              {error && <div className="bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm font-medium border border-red-200">⚠️ {error}</div>}
              <button type="submit" disabled={loading} className="w-full py-4 bg-black text-white rounded-2xl font-bold hover:bg-gray-800 transition-all disabled:opacity-50">
                {loading ? 'Memproses...' : isSignUp ? 'Daftar Sekarang' : 'Login'}
              </button>
            </form>
            <button type="button" onClick={() => { closePopup(); navigate('/profile'); }} className="tn-guest">Lihat profil tanpa login</button>
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200"></div></div>
              <div className="relative flex justify-center text-sm"><span className="px-4 bg-white text-gray-500">Atau</span></div>
            </div>
            <div className="space-y-3">
              <button onClick={handleGoogleLogin} disabled={loading} className="w-full py-3 px-4 border border-gray-200 rounded-xl font-medium hover:bg-gray-50 transition-all disabled:opacity-50 flex items-center justify-center space-x-2">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span>Google</span>
              </button>
              <button onClick={handleAppleLogin} disabled={loading} className="w-full py-3 px-4 bg-black text-white rounded-xl font-medium hover:bg-gray-800 transition-all disabled:opacity-50 flex items-center justify-center space-x-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                </svg>
                <span>Apple</span>
              </button>
            </div>
            <div className="mt-6 p-4 bg-slate-50 rounded-xl text-center">
              <p className="text-sm text-gray-600">
                {isSignUp ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
                <button onClick={() => { setIsSignUp(!isSignUp); setError(''); }} className="font-bold text-black hover:underline" type="button">
                  {isSignUp ? 'Login' : 'Daftar Sekarang'}
                </button>
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;

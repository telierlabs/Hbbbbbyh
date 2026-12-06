import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  onAuthStateChanged, signOut, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, signInWithPopup,
  GoogleAuthProvider, OAuthProvider
} from 'firebase/auth';
import { auth } from '../services/firebase';
import { isDarkPath, THEME } from '../theme';
import {
  BookmarkItem, fetchBookmarks, removeBookmark, subscribeToBookmarks
} from '../services/articleService';

interface HeaderProps {
  onMenuToggle: () => void;
  onSearch: (query: string) => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuToggle, onSearch }) => {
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
  const [bookmarks,      setBookmarks]      = useState<BookmarkItem[]>([]);
  const [bmCount,        setBmCount]        = useState(0);
  const [nightMode,      setNightMode]      = useState(false);

  const isAdminPage  = location.pathname.startsWith('/admin');
  const isNewsDetail = location.pathname.startsWith('/news/');
  const isShopPage   = location.pathname.startsWith('/shop');
  const isHome       = location.pathname === '/';

  // ── TEMA HEADER ───────────────────────────────────────────────────────────
  // isDark  : halaman latar hitam (home, shop, quiz, dll)  → icon putih
  // !isDark : halaman latar putih (detail artikel, about, dll) → icon hitam
  const isDark = isDarkPath(location.pathname);
  const T      = isDark ? THEME.dark : THEME.light;
  const isTop  = !scrolled;

  // Icon: putih di halaman gelap, hitam di halaman terang
  const iconDark = !isDark;
  const fg           = iconDark ? '#111111' : '#ffffff';
  const fgContrast   = iconDark ? '#ffffff' : '#111111';

  // Logo: di halaman gelap (home, world, dll) posisi atas logo HITAM (di atas hero terang),
  // jadi PUTIH hanya setelah scroll. Halaman terang: selalu hitam.
  const logoDark = isDark ? isTop : true;

  // Background header
  let headerBg: string;
  if (isDark) {
    headerBg = isTop
      ? 'linear-gradient(to bottom, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.28) 55%, rgba(0,0,0,0) 100%)'
      : 'rgba(0,0,0,0.55)';
  } else {
    headerBg = isTop ? '#ffffff' : 'rgba(255,255,255,0.45)';
  }
  const blurOn = !isTop;
  const blurFx = 'blur(22px) saturate(1.5)';

  // Warna status bar HP (theme-color) disamakan dengan warna paling atas header
  // supaya tidak ada garis/celah di PWA Android.
  const statusColor = isAdminPage
    ? '#ffffff'
    : isDark ? '#000000' : '#ffffff';

  // Pencarian hanya bekerja di Beranda & Kategori. Di halaman lain, buka pencarian = pindah ke Beranda dulu.
  const isSearchable = location.pathname === '/' || location.pathname.startsWith('/category/');
  const keepSearchOnNav = useRef(false);

  const syncBookmarks = useCallback(async (uid: string | null) => {
    const bms = await fetchBookmarks(uid);
    setBookmarks(bms);
    setBmCount(bms.length);
  }, []);

  useEffect(() => {
    // Simpan unsubscribe bookmark di luar callback — return dari callback onAuthStateChanged
    // diabaikan Firebase, jadi langganan lama dulu tidak pernah dibersihkan.
    let unsubBm: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setIsLoggedIn(!!user);
      const uid = user?.uid || null;
      setUserId(uid);
      if (unsubBm) { unsubBm(); unsubBm = null; }
      if (uid) {
        unsubBm = subscribeToBookmarks(uid, (bms) => {
          setBookmarks(bms);
          setBmCount(bms.length);
        });
      } else {
        syncBookmarks(null);
      }
    });
    return () => { unsubAuth(); if (unsubBm) unsubBm(); };
  }, [syncBookmarks]);

  useEffect(() => {
    const onUpdate = () => { if (!userId) syncBookmarks(null); };
    window.addEventListener('bookmarks-updated', onUpdate);
    return () => window.removeEventListener('bookmarks-updated', onUpdate);
  }, [userId, syncBookmarks]);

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
  // Dulu class-nya menempel terus di body walau sudah pindah halaman, tanpa tombol untuk mematikannya.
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
    // index.html memakai <body class="bg-white">, makanya bar bawah selalu putih. Di sini disamakan dengan tema halaman.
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

  const handleProfileClick = () => {
    if (isLoggedIn) navigate('/profile');
    else { setShowLoginPopup(true); setEmail(''); setPassword(''); setError(''); setIsSignUp(false); }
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

  const deleteBookmark = async (id: string) => {
    await removeBookmark(userId, id);
    if (!userId) syncBookmarks(null);
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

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
        .tn-hdr-btn { color: var(--tn-hdr-fg); opacity: 0.9; transition: opacity 0.2s; }
        .tn-hdr-btn:hover { opacity: 1; }
        .tn-hdr-input {
          background: var(--tn-hdr-input-bg); color: var(--tn-hdr-fg);
          border: 1px solid var(--tn-hdr-input-border);
        }
        .tn-hdr-input::placeholder { color: var(--tn-hdr-placeholder); }
        .tn-hdr-input:focus { outline: none; border-color: var(--tn-hdr-fg); }
        @keyframes tn-bm-in { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      `}</style>

      {/* paddingTop = safe-area (notch / status bar PWA iOS). Background & blur header ikut menutup area itu. */}
      <header
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={{
          '--tn-hdr-fg': fg,
          '--tn-hdr-input-bg': iconDark ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.10)',
          '--tn-hdr-input-border': iconDark ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.20)',
          '--tn-hdr-placeholder': iconDark ? 'rgba(0,0,0,0.40)' : 'rgba(255,255,255,0.50)',
          color: fg,
          background: headerBg,
          backdropFilter: blurOn ? blurFx : 'none',
          WebkitBackdropFilter: blurOn ? blurFx : 'none',
          border: 'none',
          paddingTop: 'env(safe-area-inset-top, 0px)',
        } as React.CSSProperties}
      >
        <div className="w-full mx-auto px-6 md:px-10 lg:px-14 2xl:max-w-[2000px]">
          <div className="flex justify-between items-center h-16 md:h-20 lg:h-24">
            {showSearch ? (
              <div className="flex items-center gap-2 flex-1">
                <input
                  autoFocus type="text" value={searchQuery}
                  onChange={handleSearchChange} placeholder="Cari berita..."
                  className="tn-hdr-input flex-1 rounded-full px-5 py-2 lg:py-3 text-sm lg:text-base"
                />
                <button onClick={handleSearchToggle} className="tn-hdr-btn w-9 h-9 lg:w-11 lg:h-11 flex items-center justify-center">
                  <svg className="w-5 h-5 lg:w-6 lg:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ) : (
              <>
                <Link to="/" className="hover:opacity-75 transition-opacity flex-shrink-0">
                  {/* Logo aslinya hitam transparan: dibalik jadi putih kalau latarnya gelap */}
                  <img
                    src="/IMG_20260220_144200.png" alt="TelierNews"
                    className="h-10 md:h-12 lg:h-14 w-auto object-contain transition-[filter] duration-300"
                    style={{ filter: logoDark ? 'none' : 'brightness(0) invert(1)' }}
                  />
                </Link>

                <div className="flex items-center space-x-1 lg:space-x-2">
                  {isAdminPage ? (
                    isLoggedIn && (
                      <button onClick={handleLogout} className="px-4 py-2 lg:px-5 lg:py-2.5 text-sm lg:text-base font-medium border border-red-500 text-red-500 rounded-full hover:bg-red-500 hover:text-white transition-all">
                        Logout
                      </button>
                    )
                  ) : (
                    <>
                      {/* Search */}
                      <button onClick={handleSearchToggle} className="tn-hdr-btn w-11 h-11 lg:w-12 lg:h-12 flex items-center justify-center">
                        <svg className="w-5 h-5 lg:w-6 lg:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                      </button>

                      {/* Shop */}
                      <button
                        onClick={() => navigate('/shop')}
                        className="tn-hdr-btn w-11 h-11 lg:w-12 lg:h-12 flex items-center justify-center"
                        title="Shop"
                        style={{ opacity: isShopPage ? 1 : undefined }}
                      >
                        <svg
                          width="22" height="22" fill="none" viewBox="0 0 24 24"
                          stroke="currentColor" strokeWidth={1.8}
                          className="lg:w-6 lg:h-6"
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
                        className="tn-hdr-btn w-11 h-11 lg:w-12 lg:h-12 flex items-center justify-center relative"
                      >
                        <svg className="w-5 h-5 lg:w-6 lg:h-6" fill={bmCount > 0 ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                        </svg>
                        {bmCount > 0 && (
                          <span style={{
                            position: 'absolute', top: '8px', right: '6px',
                            width: '14px', height: '14px', borderRadius: '50%',
                            background: fg, color: fgContrast,
                            fontSize: '8px', fontWeight: 900,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontFamily: "'Share Tech Mono', monospace",
                          }}>
                            {bmCount > 9 ? '9+' : bmCount}
                          </span>
                        )}
                      </button>

                      {/* Profile */}
                      <button onClick={handleProfileClick} className="tn-hdr-btn w-11 h-11 lg:w-12 lg:h-12 flex items-center justify-center">
                        <svg className="w-5 h-5 lg:w-6 lg:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </button>

                      {/* Menu */}
                      <button onClick={onMenuToggle} className="tn-hdr-btn w-11 h-11 lg:w-12 lg:h-12 flex items-center justify-center">
                        <svg className="w-6 h-6 lg:w-7 lg:h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 17h16" />
                        </svg>
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── PANEL BOOKMARK ── */}
      {showBookmarks && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setShowBookmarks(false)}
        >
          <div
            style={{
              position: 'absolute', top: 0, right: 0, bottom: 0, width: '100%', maxWidth: '420px',
              background: '#000', borderLeft: '1px solid #111',
              overflowY: 'auto', animation: 'tn-bm-in 0.25s ease',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{
              position: 'sticky', top: 0, background: 'rgba(0,0,0,0.9)',
              backdropFilter: 'blur(10px)', borderBottom: '1px solid #111',
              padding: 'env(safe-area-inset-top, 0px) 20px 0', height: 'calc(56px + env(safe-area-inset-top, 0px))',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <span style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '14px', fontWeight: 900, color: '#fff', letterSpacing: '0.05em' }}>
                BOOKMARK
              </span>
              <button
                onClick={() => setShowBookmarks(false)}
                style={{
                  width: '34px', height: '34px', borderRadius: '50%',
                  border: '1px solid #222', background: 'transparent',
                  color: '#666', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                }}
              >
                <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div style={{ padding: '20px 16px 60px' }}>
              {!isLoggedIn && (
                <div
                  onClick={() => { setShowBookmarks(false); setShowLoginPopup(true); }}
                  style={{
                    marginBottom: '16px', padding: '12px 14px',
                    background: '#0d0d0d', border: '1px solid #1e1e1e',
                    borderRadius: '10px', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '10px',
                  }}
                >
                  <svg width="14" height="14" fill="none" stroke="#888" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '12px', color: '#aaa' }}>
                    Login untuk simpan bookmark di semua device
                  </span>
                </div>
              )}

              {bookmarks.length === 0 ? (
                <div style={{
                  textAlign: 'center', padding: '80px 0',
                  fontFamily: "'Share Tech Mono', monospace",
                  fontSize: '10px', color: '#2a2a2a', letterSpacing: '0.2em', lineHeight: 2,
                }}>
                  BELUM ADA ARTIKEL<br />YANG DISIMPAN
                </div>
              ) : (
                <>
                  <p style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '9px', color: '#333', letterSpacing: '0.15em', marginBottom: '16px' }}>
                    {bookmarks.length} ARTIKEL TERSIMPAN
                  </p>
                  {bookmarks.map((bm) => (
                    <div key={bm.id} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', padding: '14px 0', borderBottom: '1px solid #0e0e0e' }}>
                      <img
                        src={bm.imageUrl} alt={bm.title}
                        onClick={() => { setShowBookmarks(false); navigate(`/news/${bm.id}`); }}
                        style={{ width: '70px', height: '50px', borderRadius: '6px', objectFit: 'cover', flexShrink: 0, filter: 'brightness(0.75)', cursor: 'pointer' }}
                      />
                      <div style={{ flex: 1 }}>
                        <p style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '8px', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#555', marginBottom: '5px' }}>
                          {bm.category}
                        </p>
                        <p
                          onClick={() => { setShowBookmarks(false); navigate(`/news/${bm.id}`); }}
                          style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '12px', fontWeight: 700, color: '#bbb', lineHeight: 1.35, textTransform: 'uppercase', letterSpacing: '-0.01em', cursor: 'pointer', margin: 0 }}
                        >
                          {bm.title}
                        </p>
                        <p style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '8px', color: '#333', letterSpacing: '0.1em', marginTop: '5px' }}>
                          {formatDate(bm.publishedAt)}
                        </p>
                      </div>
                      <button
                        onClick={() => deleteBookmark(bm.id)}
                        style={{
                          width: '26px', height: '26px', borderRadius: '6px',
                          border: '1px solid #1a1a1a', background: 'transparent',
                          color: '#333', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          cursor: 'pointer', flexShrink: 0, transition: 'all 0.2s',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#ff4444'; e.currentTarget.style.color = '#ff4444'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = '#1a1a1a'; e.currentTarget.style.color = '#333'; }}
                      >
                        <svg width="11" height="11" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Night mode button */}
      {isNewsDetail && (
        <div style={{ position: 'fixed', bottom: '80px', right: '20px', zIndex: 41, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            onClick={() => setNightMode(!nightMode)}
            title="Mode Malam"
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
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={closePopup}>
          <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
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

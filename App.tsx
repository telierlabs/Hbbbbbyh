import { remember } from './services/nav';
import React, { useState, useEffect, useCallback } from 'react';
import { useSmoothLocation } from './services/transition';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Newsletter from './pages/Newsletter';
import { stopSpeech } from './services/tts';
import Timelines from './pages/Timelines';
import Header from './components/Header';
import MobileMenu from './components/MobileMenu';
import Footer from './components/Footer';
import NotificationBanner from './components/NotificationBanner';
import Home from './pages/Home';
import NewsDetail from './pages/NewsDetail';
import TopStoriesPage from './pages/TopStories';
import DeepDive from './pages/DeepDive';
import World from './pages/World';
import Clock from './pages/Clock';
import Notifications from './pages/Notifications';
import { useNotifications, markArticleRead } from './services/notifications';
import CountryNews from './pages/CountryNews';
import Quiz from './pages/Quiz';
import Category from './pages/Category';
import TimelinePage from './pages/Timeline';
import Admin from './pages/Admin';
import AdminGate from './pages/AdminLogin';
import Login from './pages/Login';
import Profile from './pages/Profile';
import Subscribe from './pages/Subscribe';
import About from './pages/About';
import Editorial from './pages/Editorial';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import Cookies from './pages/Cookies';
import Help from './pages/Help';
import Contact from './pages/Contact';
import Careers from './pages/Careers';
import Team from './pages/Team';
import Instagram from './pages/Instagram';
import TikTok from './pages/TikTok';
import Shop from './pages/Shop';
import ProductPage from './pages/Product';
import Opini from './pages/Opini';
import { NewsArticle } from './types';
import { fetchArticles, addArticle, deleteArticle, updateArticle } from './services/articleService';
import { useTopicArticles } from './services/topics';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './services/firebase';
import { syncUser } from './services/userService';
import PageTracker from './components/PageTracker';
import { isDarkPath } from './theme';
import { useTheme } from './services/themeMode';

// Header + menu hamburger + banner notifikasi dipisah ke komponen sendiri.
// State "menu terbuka" ada DI SINI, bukan di AppContent. Dulu setiap buka/tutup menu
// me-render ulang seluruh halaman (Home berisi ratusan kartu) -> itu penyebab lag.
interface ChromeLayerProps {
  notif: ReturnType<typeof useNotifications>;
  showChrome: boolean;
  onSearch: (query: string) => void;
}

const ChromeLayer = React.memo<ChromeLayerProps>(({ showChrome, onSearch, notif }) => {
  const location = useLocation();
  remember(location.pathname);
  const [menuOpen, setMenuOpen] = useState(false);

  // Menu selalu tertutup saat pindah halaman (termasuk tombol back browser)
  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  const toggleMenu = useCallback(() => setMenuOpen(o => !o), []);
  const closeMenu  = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      {showChrome && (
        <>
          <Header onMenuToggle={toggleMenu} onSearch={onSearch} unread={notif.unread} />
          <MobileMenu isOpen={menuOpen} onClose={closeMenu} unread={notif.unread} />
        </>
      )}
      {/* Banner disembunyikan saat menu hamburger terbuka supaya tidak menimpa menu */}
      <NotificationBanner hidden={menuOpen || isAdminPath(location.pathname)} />
    </>
  );
});

// Alamat satu kata yang bukan halaman situs = halaman admin
const PAGES = ['about', 'careers', 'category', 'contact', 'cookies', 'deep-dive', 'editorial', 'help', 'instagram', 'jam', 'login', 'news', 'newsletter', 'notifikasi', 'opini', 'privacy', 'profile', 'quiz', 'shop', 'subscribe', 'team', 'terms', 'tiktok', 'timeline', 'top-stories', 'world'];

const isAdminPath = (path: string) => /^\/[^/]+\/?$/.test(path) && !PAGES.includes(path.split('/')[1]);

const AppContent = () => {
  // `location` di sini = halaman yang sedang tampil (ganti lewat crossfade)
  const [articles,     setArticles]     = useState<NewsArticle[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [searchQuery,  setSearchQuery]  = useState('');
  const location = useSmoothLocation();
  const feed = useTopicArticles(articles); // mengikuti filter kategori di Profil
  const notif = useNotifications(articles, location.pathname);
  useEffect(() => {
    const id = location.pathname.match(/^\/news\/([^/]+)/)?.[1];
    if (id) markArticleRead(id);
  }, [location.pathname]);

  const isHomePage   = location.pathname === '/';
  const isAdminArea  = isAdminPath(location.pathname);
  const isNewsDetail = location.pathname.startsWith('/news/');
  const isInstagram  = location.pathname === '/instagram';
  const isTikTok     = location.pathname === '/tiktok';
  const isDeepDive   = location.pathname === '/deep-dive';
  const isWorld      = location.pathname.startsWith('/world');
  const isQuiz       = location.pathname.startsWith('/quiz');
  const isCategory   = location.pathname.startsWith('/category/');
  const isTimeline   = location.pathname.startsWith('/timeline/');
  // Shop & Profil punya header sendiri (tombol kembali + judul), jadi header Home disembunyikan
  const isShop       = location.pathname.startsWith('/shop');
  const isProfile    = location.pathname.startsWith('/profile');
  // Saat mencari, hasil pencarian harus mulai di BAWAH header (Home & Kategori biasanya tanpa jarak atas)
  const isSearching  = searchQuery.trim().length > 0;

  useEffect(() => { loadArticles(); }, []);
  useEffect(() => onAuthStateChanged(auth, u => { if (u) syncUser(u); }), []);
  useEffect(() => { setSearchQuery(''); }, [location.pathname]);
  useEffect(() => () => stopSpeech(), [location.pathname]);

  const loadArticles = async () => {
    try {
      const data = await fetchArticles();
      setArticles(data);
    } catch (error) {
      console.error('Error loading articles:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddArticle = async (article: NewsArticle): Promise<string | null> => {
    const newId = await addArticle(article);
    if (newId) await loadArticles();
    return newId ?? null;
  };

  const handleUpdateArticle = async (articleId: string, updates: Partial<NewsArticle>) => {
    const success = await updateArticle(articleId, updates);
    if (success) await loadArticles();
    return success;
  };

  const handleDeleteArticle = async (id: string) => {
    const success = await deleteArticle(id);
    if (success) await loadArticles();
    return success;
  };

  useTheme(); // pasang tema di semua halaman, termasuk yang tanpa header

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center " style={{ background: 'var(--bg)' }}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2" style={{ borderColor: 'var(--text)' }}></div>
      </div>
    );
  }

  // Daftar halaman gelap ada di theme.ts (dipakai juga oleh Header) — termasuk /profile dan /subscribe
  const isDarkPage = isDarkPath(location.pathname);

  // Padding atas = tinggi header (h-14 / md:h-16 / lg:h-20) + safe-area PWA.
  // Harus sama persis dengan tinggi di Header.tsx.
  const headerOffset =
    'pt-[calc(4rem+env(safe-area-inset-top,0px))]';

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
      {!isAdminArea && <PageTracker articles={articles} />}
      <ChromeLayer showChrome={!isAdminArea && !isInstagram && !isTikTok && !isShop && !isProfile} onSearch={setSearchQuery} notif={notif} />

      <main className={`flex-grow ${isDarkPage ? 'tn-dark' : 'tn-light'} ${isSearching || (!isHomePage && !isAdminArea && !isDeepDive && !isWorld && !isQuiz && !isCategory && !isTimeline && !isInstagram && !isTikTok && !isShop && !isProfile) ? headerOffset : ''}`}>
        <div key={location.pathname} className="tn-page">
        {/* Database gagal dimuat: jangan tampilkan "berita tidak ditemukan" / "belum ada berita" */}
        {articles.length === 0 && (isHomePage || isCategory || isNewsDetail) ? (
          <div data-nosnippet="" style={{ padding: '120px 20px', textAlign: 'center' }}>
            <p style={{ fontSize: '16px', margin: '0 0 16px', color: 'var(--text)' }}>Berita gagal dimuat. Cek koneksi lalu coba lagi.</p>
            <button type="button" onClick={() => window.location.reload()} style={{ background: 'var(--text)', color: 'var(--bg)', border: 'none', borderRadius: '999px', padding: '12px 24px', fontSize: '15px', cursor: 'pointer' }}>Coba lagi</button>
          </div>
        ) : (
        <Routes location={location}>
          <Route path="/"                element={<Home articles={feed} searchQuery={searchQuery} />} />
          {/* Kategori punya halaman sendiri; kalau sedang search, tetap pakai hasil pencarian di Home */}
          <Route path="/category/:categoryName" element={searchQuery.trim() ? <Home articles={articles} searchQuery={searchQuery} /> : <Category articles={articles} />} />
          <Route path="/news/:id"        element={<NewsDetail articles={articles} feed={feed} />} />
          <Route path="/top-stories"     element={<TopStoriesPage articles={feed} />} />
          <Route path="/deep-dive"       element={<DeepDive articles={feed} />} />
          <Route path="/world"           element={<World articles={feed} />} />
          <Route path="/world/:countryCode" element={<CountryNews articles={feed} />} />
          <Route path="/timeline/:id"    element={<TimelinePage articles={articles} />} />
          <Route path="/quiz"            element={<Quiz />} />
          <Route path="/jam"             element={<Clock />} />
          <Route path="/notifikasi"      element={<Notifications items={notif.items} markRead={notif.markRead} />} />
          <Route path="/quiz/:kind"      element={<Quiz />} />
          <Route path="/instagram"       element={<Instagram articles={feed} />} />
          <Route path="/tiktok"          element={<TikTok articles={feed} />} />
          <Route path="/shop"            element={<Shop />} />
          <Route path="/shop/:id"        element={<ProductPage />} />
          <Route path="/opini"           element={<Opini />} />
          <Route path="/login"           element={<Login />} />
          <Route path="/profile"         element={<Profile />} />
          <Route path="/newsletter"      element={<Newsletter articles={feed} />} />
          <Route path="/newsletter/:topic" element={<Newsletter articles={feed} />} />
          <Route path="/timeline"        element={<Timelines articles={feed} />} />
          <Route path="/subscribe"       element={<Subscribe />} />
          <Route path="/about"           element={<About />} />
          <Route path="/editorial"       element={<Editorial />} />
          <Route path="/privacy"         element={<Privacy />} />
          <Route path="/terms"           element={<Terms />} />
          <Route path="/cookies"         element={<Cookies />} />
          <Route path="/help"            element={<Help />} />
          <Route path="/contact"         element={<Contact />} />
          <Route path="/careers"         element={<Careers />} />
          <Route path="/team"            element={<Team />} />
          {/* Alamat admin tidak ditulis di kode: AdminGate mencocokkannya di server */}
          <Route path="/:slug"           element={<div className="tn-admin"><AdminGate><Admin articles={articles} onAddArticle={handleAddArticle} onUpdateArticle={handleUpdateArticle} onDeleteArticle={handleDeleteArticle} /></AdminGate></div>} />
          <Route path="*"                element={<Navigate to="/" replace />} />
        </Routes>
        )}
        </div>
      </main>

      {!isAdminArea && !isNewsDetail && !isInstagram && !isTikTok && !location.pathname.startsWith('/shop/') && <Footer />}
    </div>
  );
};

function App() {
  return <Router><AppContent /></Router>;
}

export default App;

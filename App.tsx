import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom';
import Newsletter from './pages/Newsletter';
import { TtsDock } from './components/ArticleActions';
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
import CountryNews from './pages/CountryNews';
import Quiz from './pages/Quiz';
import Category from './pages/Category';
import TimelinePage from './pages/Timeline';
import Admin from './pages/Admin';
import AdminLogin from './pages/AdminLogin';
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
import Opini from './pages/Opini';
import { NewsArticle } from './types';
import { fetchArticles, addArticle, deleteArticle, updateArticle } from './services/articleService';
import PageTracker from './components/PageTracker';
import { isDarkPath } from './theme';
import { useTheme } from './services/themeMode';

// Header + menu hamburger + banner notifikasi dipisah ke komponen sendiri.
// State "menu terbuka" ada DI SINI, bukan di AppContent. Dulu setiap buka/tutup menu
// me-render ulang seluruh halaman (Home berisi ratusan kartu) -> itu penyebab lag.
interface ChromeLayerProps {
  showChrome: boolean;
  onSearch: (query: string) => void;
}

const ChromeLayer = React.memo<ChromeLayerProps>(({ showChrome, onSearch }) => {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Menu selalu tertutup saat pindah halaman (termasuk tombol back browser)
  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  const toggleMenu = useCallback(() => setMenuOpen(o => !o), []);
  const closeMenu  = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      {showChrome && (
        <>
          <Header onMenuToggle={toggleMenu} onSearch={onSearch} />
          <MobileMenu isOpen={menuOpen} onClose={closeMenu} />
        </>
      )}
      {/* Banner disembunyikan saat menu hamburger terbuka supaya tidak menimpa menu */}
      <NotificationBanner hidden={menuOpen} />
    </>
  );
});

const AppContent = () => {
  const location = useLocation();
  const [articles,     setArticles]     = useState<NewsArticle[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [searchQuery,  setSearchQuery]  = useState('');
  const navType = useNavigationType();

  // Tombol kembali: balik ke posisi scroll terakhir, bukan loncat ke atas
  useEffect(() => {
    const key = `tn_y:${location.key}`;
    let timer = 0;
    if (navType === 'POP') {
      const y = Number(sessionStorage.getItem(key) || 0);
      if (y) timer = window.setTimeout(() => window.scrollTo(0, y), 60);
    } else window.scrollTo(0, 0);
    let last = 0;
    const save = () => { last = window.scrollY; };
    const t0 = window.setTimeout(() => window.addEventListener('scroll', save, { passive: true }), 120);
    return () => {
      clearTimeout(timer); clearTimeout(t0);
      window.removeEventListener('scroll', save);
      sessionStorage.setItem(key, String(last));
    };
  }, [location.key, loading]);

  const isHomePage   = location.pathname === '/';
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
  };

  const handleDeleteArticle = async (id: string) => {
    const success = await deleteArticle(id);
    if (success) await loadArticles();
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
      <PageTracker articles={articles} />
      <ChromeLayer showChrome={!isInstagram && !isTikTok && !isShop && !isProfile} onSearch={setSearchQuery} />

      <main className={`flex-grow ${isDarkPage ? 'tn-dark' : 'tn-light'} ${isSearching || (!isHomePage && !isDeepDive && !isWorld && !isQuiz && !isCategory && !isTimeline && !isInstagram && !isTikTok && !isShop && !isProfile) ? headerOffset : ''}`}>
        {isHomePage && <TtsDock />}
        <div key={location.pathname} className="tn-page">
        <Routes>
          <Route path="/"                element={<Home articles={articles} searchQuery={searchQuery} />} />
          {/* Kategori punya halaman sendiri; kalau sedang search, tetap pakai hasil pencarian di Home */}
          <Route path="/category/:categoryName" element={searchQuery.trim() ? <Home articles={articles} searchQuery={searchQuery} /> : <Category articles={articles} />} />
          <Route path="/news/:id"        element={<NewsDetail articles={articles} />} />
          <Route path="/top-stories"     element={<TopStoriesPage articles={articles} />} />
          <Route path="/deep-dive"       element={<DeepDive articles={articles} />} />
          <Route path="/world"           element={<World articles={articles} />} />
          <Route path="/world/:countryCode" element={<CountryNews articles={articles} />} />
          <Route path="/timeline/:id"    element={<TimelinePage articles={articles} />} />
          <Route path="/quiz"            element={<Quiz />} />
          <Route path="/quiz/:kind"      element={<Quiz />} />
          <Route path="/instagram"       element={<Instagram articles={articles} />} />
          <Route path="/tiktok"          element={<TikTok articles={articles} />} />
          <Route path="/shop"            element={<Shop />} />
          <Route path="/opini"           element={<Opini />} />
          <Route path="/login"           element={<Login />} />
          <Route path="/profile"         element={<Profile />} />
          <Route path="/newsletter"      element={<Newsletter articles={articles} />} />
          <Route path="/newsletter/:topic" element={<Newsletter articles={articles} />} />
          <Route path="/timeline"        element={<Timelines articles={articles} />} />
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
          <Route path="/admin"           element={<Admin articles={articles} onAddArticle={handleAddArticle} onUpdateArticle={handleUpdateArticle} onDeleteArticle={handleDeleteArticle} />} />
          <Route path="/admin/login"     element={<AdminLogin />} />
          <Route path="*"                element={<Navigate to="/" replace />} />
        </Routes>
        </div>
      </main>

      {!isNewsDetail && !isInstagram && !isTikTok && <Footer />}
    </div>
  );
};

function App() {
  return <Router><AppContent /></Router>;
}

export default App;

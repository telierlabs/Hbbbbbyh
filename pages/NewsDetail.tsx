import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { NewsArticle, ArticlePage, CarouselItem } from '../types';
import ShareButton from '../components/ShareButton';
import ArticleComments from '../components/ArticleComments';
import { askAboutArticle, generateInsightPoints } from '../services/geminiService';
import { incrementViews, subscribeToViews, formatViews } from '../services/articleService';
import ImageViewer, { MediaItem } from '../components/ImageViewer';
import VoiceReader from '../components/VoiceReader';
import { getArticleTimeline } from '../timeline';
import DataBlockView, { isDataBlock, blockToText } from '../components/DataBlocks';
import { TimelineChip, TimelineBox, TimelineNav } from '../components/TimelineBox';

interface NewsDetailProps { articles: NewsArticle[]; }

interface ReadingPrefs { font: string; size: string; lh: string; }
const defaultPrefs: ReadingPrefs = { font: 'lora', size: 'md', lh: 'normal' };
const fontMap: Record<string, string> = {
  georgia: "'Georgia', serif",
  lora: "'Lora', serif",
  slab: "'Roboto Slab', serif",
  sans: "'Montserrat', sans-serif",
  mono: "'Share Tech Mono', monospace",
};
const sizeMap: Record<string, string> = { sm: '14px', md: '16px', lg: '18px', xl: '20px' };
const lhMap: Record<string, string> = { tight: '1.5', normal: '1.85', loose: '2.2' };

const loadPrefs = (): ReadingPrefs => {
  try { return { ...defaultPrefs, ...JSON.parse(localStorage.getItem('tn_reading_prefs') || '{}') }; }
  catch { return defaultPrefs; }
};
const savePrefs = (p: ReadingPrefs) => localStorage.setItem('tn_reading_prefs', JSON.stringify(p));

const ReadingPrefsBar: React.FC<{ prefs: ReadingPrefs; onChange: (p: ReadingPrefs) => void }> = ({ prefs, onChange }) => {
  const set = (k: keyof ReadingPrefs, v: string) => {
    const next = { ...prefs, [k]: v };
    onChange(next); savePrefs(next);
  };

  const btnBase: React.CSSProperties = {
    padding: '4px 11px', border: '1px solid var(--line)', borderRadius: '20px',
    background: 'transparent', fontSize: '11px', cursor: 'pointer',
    fontFamily: "'Montserrat',sans-serif", color: 'var(--mute)', transition: 'all 0.15s',
    flexShrink: 0, whiteSpace: 'nowrap',
  };
  const btnActive: React.CSSProperties = { ...btnBase, background: 'var(--text)', color: 'var(--bg)', borderColor: '#111' };
  const iconBtn: React.CSSProperties = {
    width: '28px', height: '28px', border: '1px solid var(--line)', borderRadius: '8px',
    background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', color: 'var(--mute)', flexShrink: 0, transition: 'all 0.15s',
  };
  const iconBtnActive: React.CSSProperties = { ...iconBtn, background: 'var(--text)', color: 'var(--bg)', borderColor: '#111' };
  const divider = <div style={{ width: '1px', height: '20px', background: 'var(--surface2)', flexShrink: 0 }} />;

  const fonts = [
    { key: 'georgia', label: 'Georgia', style: { fontFamily: "'Georgia',serif" } },
    { key: 'lora', label: 'Lora', style: { fontFamily: "'Lora',serif" } },
    { key: 'slab', label: 'Slab', style: { fontFamily: "'Roboto Slab',serif" } },
    { key: 'sans', label: 'Modern', style: { fontFamily: "'Montserrat',sans-serif" } },
    { key: 'mono', label: 'Mono', style: { fontFamily: "'Share Tech Mono',monospace" } },
  ];

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;1,400&family=Roboto+Slab:wght@300;400;600&display=swap" rel="stylesheet" />
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 0', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)', overflowX: 'auto', scrollbarWidth: 'none', marginBottom: '4px' }}>
        <style>{`div::-webkit-scrollbar{display:none}`}</style>
        {fonts.map(f => (
          <button key={f.key} onClick={() => set('font', f.key)}
            style={{ ...(prefs.font === f.key ? btnActive : btnBase), ...f.style }}>
            {f.label}
          </button>
        ))}
        {divider}
        {(['sm','md','lg','xl'] as const).map((s, i) => {
          const sizes = [12, 14, 16, 18];
          return (
            <button key={s} onClick={() => set('size', s)}
              style={prefs.size === s ? iconBtnActive : iconBtn}
              title={['Kecil','Sedang','Besar','Ekstra'][i]}>
              <span style={{ fontSize: `${sizes[i]}px`, fontWeight: 700, lineHeight: 1 }}>A</span>
            </button>
          );
        })}
        {divider}
        {(['tight','normal','loose'] as const).map(l => (
          <button key={l} onClick={() => set('lh', l)}
            style={prefs.lh === l ? iconBtnActive : iconBtn}
            title={l === 'tight' ? 'Rapat' : l === 'normal' ? 'Normal' : 'Longgar'}>
            <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.2}>
              {l === 'tight' && <><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="11" x2="21" y2="11"/><line x1="3" y1="16" x2="21" y2="16"/></>}
              {l === 'normal' && <><line x1="3" y1="5" x2="21" y2="5"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="19" x2="21" y2="19"/></>}
              {l === 'loose' && <><line x1="3" y1="4" x2="21" y2="4"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="20" x2="21" y2="20"/></>}
            </svg>
          </button>
        ))}
      </div>
    </>
  );
};

const SITE_URL = 'https://www.teliernews.com';
const SITE_LOGO = `${SITE_URL}/icon-512%20(1).png`;

// Tanggal + jam tampil, selalu WIB (Google News minta tanggal & waktu yang jelas di halaman)
const formatWIB = (iso: string): string => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' WIB';
};

const setMetaTag = (key: string, content: string, isName = false) => {
  const attr = isName ? 'name' : 'property';
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', content);
};

const updateOGTags = (article: NewsArticle) => {
  // URL kanonis tanpa query/hash — sama dengan yang dikirim server ke Googlebot
  const url = `${SITE_URL}/news/${article.id}`;
  document.title = `${article.title} - TelierNews`;
  setMetaTag('og:title', article.title); setMetaTag('og:description', article.summary);
  setMetaTag('og:image', article.imageUrl); setMetaTag('og:url', url); setMetaTag('og:type', 'article');
  setMetaTag('twitter:title', article.title, true); setMetaTag('twitter:description', article.summary, true);
  setMetaTag('twitter:image', article.imageUrl, true);

  // ── JSON-LD NewsArticle Schema (disamakan dengan api/news/[id].ts) ──
  const existingSchema = document.getElementById('tn-news-schema');
  if (existingSchema) existingSchema.remove();
  const images = Array.from(new Set([
    article.imageUrl,
    ...(article.carouselItems || []).filter(c => c.type === 'image').map(c => c.url),
  ].filter(Boolean))).slice(0, 5);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title.slice(0, 110),
    description: article.summary,
    image: images,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt || article.publishedAt,
    author: { '@type': 'Person', name: article.author, url: `${SITE_URL}/team` },
    publisher: {
      '@type': 'Organization',
      name: 'TelierNews',
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: SITE_LOGO, width: 512, height: 512 },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    articleSection: article.category,
    inLanguage: 'id',
    isAccessibleForFree: true,
    url,
  };
  const script = document.createElement('script');
  script.id = 'tn-news-schema';
  script.type = 'application/ld+json';
  script.text = JSON.stringify(schema);
  document.head.appendChild(script);
};

const resetOGTags = () => {
  document.title = 'TelierNews - Informasi Terpercaya';
  const setIfExists = (key: string, content: string, isName = false) => {
    const el = document.querySelector(`meta[${isName ? 'name' : 'property'}="${key}"]`);
    if (el) el.setAttribute('content', content);
  };
  setIfExists('og:title', 'TelierNews - Informasi Terpercaya');
  setIfExists('og:description', 'Portal berita terpercaya, aktual, dan mendalam.');
  setIfExists('og:image', SITE_LOGO);
  setIfExists('og:url', SITE_URL);
  setIfExists('og:type', 'website');
  setIfExists('twitter:title', 'TelierNews - Informasi Terpercaya', true);
  setIfExists('twitter:description', 'Portal berita terpercaya, aktual, dan mendalam.', true);
  setIfExists('twitter:image', SITE_LOGO, true);
  const existingSchema = document.getElementById('tn-news-schema');
  if (existingSchema) existingSchema.remove();
};

const AdBanner = () => {
  useEffect(() => {
    const script1 = document.createElement('script');
    script1.innerHTML = `atOptions = {'key':'aa643214b9c24b68c518717507f72797','format':'iframe','height':50,'width':320,'params':{}};`;
    const script2 = document.createElement('script');
    script2.src = 'https://www.highperformanceformat.com/aa643214b9c24b68c518717507f72797/invoke.js';
    const container = document.getElementById('adsterra-banner');
    if (container) { container.appendChild(script1); container.appendChild(script2); }
  }, []);
  return <div id="adsterra-banner" className="flex justify-center my-8" />;
};

const ArticleCarousel: React.FC<{
  items: CarouselItem[]; title: string; category: string; publishedAt: string;
  onOpenViewer: (index: number) => void;
}> = ({ items, title, category, publishedAt, onOpenViewer }) => {
  const [idx, setIdx] = useState(0);
  const touchStartX = useRef(0);
  const go = (i: number) => setIdx(Math.max(0, Math.min(items.length - 1, i)));
  return (
    <div style={{ position: 'relative', width: '100%', height: '65vw', maxHeight: '520px', minHeight: '280px', overflow: 'hidden', background: '#000' }}>
      <div style={{ display: 'flex', height: '100%', transform: `translateX(-${idx * 100}%)`, transition: 'transform 0.45s cubic-bezier(0.4,0,0.2,1)' }}>
        {items.map((item, i) => (
          <div key={i} style={{ flexShrink: 0, width: '100%', height: '100%', position: 'relative' }}>
            {item.type === 'video'
              ? <video src={item.url} style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }} autoPlay={i === idx} muted loop playsInline onClick={() => onOpenViewer(i)} />
              : <img src={item.url} alt={title} referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }} onClick={() => onOpenViewer(i)} />}
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, transparent 30%, rgba(0,0,0,0.35) 60%, rgba(0,0,0,0.88) 100%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '20px 20px 18px', zIndex: 2, pointerEvents: 'none' }}>
        <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '9px', letterSpacing: '0.25em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)', marginBottom: '8px', display: 'block' }}>
          ● {category} · {new Date(publishedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
        <h1 style={{ fontSize: 'clamp(17px,5vw,26px)', fontWeight: 500, color: '#fff', lineHeight: 1.25, letterSpacing: '-0.02em', textShadow: '0 2px 12px rgba(0,0,0,0.5)', margin: 0 }}>{title}</h1>
      </div>
      <div style={{ position: 'absolute', top: '12px', left: '14px', zIndex: 3, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)', borderRadius: '8px', padding: '5px 8px', display: 'flex', alignItems: 'center', gap: '4px', pointerEvents: 'none' }}>
        <svg width="10" height="10" fill="none" stroke="rgba(255,255,255,0.6)" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/></svg>
        <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '7px', color: 'rgba(255,255,255,0.5)', letterSpacing: '0.1em' }}>TAP TO EXPAND</span>
      </div>
      {items.length > 1 && <div style={{ position: 'absolute', top: '12px', right: '14px', fontFamily: "'Share Tech Mono', monospace", fontSize: '9px', color: 'rgba(255,255,255,0.7)', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)', padding: '3px 8px', borderRadius: '10px', zIndex: 3, pointerEvents: 'none' }}>{idx + 1} / {items.length}</div>}
      {items.length > 1 && idx > 0 && <button onClick={() => go(idx - 1)} style={{ position: 'absolute', top: '50%', left: '12px', transform: 'translateY(-50%)', width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 3 }}><svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg></button>}
      {items.length > 1 && idx < items.length - 1 && <button onClick={() => go(idx + 1)} style={{ position: 'absolute', top: '50%', right: '12px', transform: 'translateY(-50%)', width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 3 }}><svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg></button>}
      {items.length > 1 && <div style={{ position: 'absolute', bottom: '14px', right: '16px', display: 'flex', gap: '5px', zIndex: 3 }}>{items.map((_, i) => <div key={i} onClick={() => go(i)} style={{ width: i === idx ? '16px' : '5px', height: '5px', borderRadius: i === idx ? '3px' : '50%', background: i === idx ? '#fff' : 'rgba(255,255,255,0.4)', transition: 'all 0.2s', cursor: 'pointer' }} />)}</div>}
      <div style={{ position: 'absolute', inset: 0, zIndex: 2 }} onTouchStart={e => { touchStartX.current = e.touches[0].clientX; }} onTouchEnd={e => { const dx = e.changedTouches[0].clientX - touchStartX.current; if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); }} />
    </div>
  );
};

const AIInsight: React.FC<{ article: NewsArticle; fullText: string }> = ({ article, fullText }) => {
  const [points, setPoints] = useState<string[]>(article.aiInsight || []);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(true);
  const loaded = useRef(false);
  const generate = useCallback(async () => {
    if (loading) return; setLoading(true);
    try {
      const result = await generateInsightPoints(article.title, article.summary, fullText);
      if (result && result.length > 0) setPoints(result);
      else throw new Error('insight kosong');
    } catch {
      const sentences = fullText.split(/[.!?]+(?:\s+|$)/).filter(s => s.trim().length > 20).slice(0, 4);
      setPoints(sentences.map(s => s.trim()));
    } finally { setLoading(false); }
  }, [article.title, fullText]);
  useEffect(() => { if (!loaded.current && points.length === 0) { loaded.current = true; setTimeout(generate, 800); } }, []);
  return (
    <div style={{ border: '1px solid var(--line)', borderRadius: '14px', overflow: 'hidden', marginTop: '12px' }}>
      <div onClick={() => setOpen(!open)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'var(--surface)', borderBottom: open ? '1px solid var(--line)' : 'none', cursor: 'pointer' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '7px', letterSpacing: '0.2em', background: 'var(--text)', color: 'var(--bg)', padding: '3px 7px', borderRadius: '4px' }}>AI</span>
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text)' }}>Insight Artikel</span>
        </div>
        <svg width="14" height="14" fill="none" stroke="#aaa" viewBox="0 0 24 24" strokeWidth={2} style={{ transform: open ? 'rotate(0)' : 'rotate(-90deg)', transition: 'transform 0.2s' }}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/></svg>
      </div>
      {open && <div style={{ padding: '16px' }}>
        {loading && points.length === 0
          ? <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>{[0,200,400].map(d => <div key={d} style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--surface2)', animation: `dot-pulse 1.2s ease ${d}ms infinite` }} />)}<span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '9px', color: 'var(--mute)', letterSpacing: '0.1em' }}>Menganalisis artikel...</span></div>
          : <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {points.map((p, i) => <div key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}><span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '9px', color: '#bbb', flexShrink: 0, paddingTop: '2px', width: '16px' }}>0{i + 1}</span><span style={{ fontSize: '13px', color: 'var(--dim)', lineHeight: 1.6 }}>{p}</span></div>)}
              <div style={{ marginTop: '8px', paddingTop: '10px', borderTop: '1px solid var(--line)' }}><span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '8px', color: '#bbb', letterSpacing: '0.1em' }}>Dibuat oleh Cylen AI · TelierNews</span></div>
            </div>}
      </div>}
    </div>
  );
};

const RichTextBlock: React.FC<{ html: string; prefs: ReadingPrefs }> = ({ html, prefs }) => {
  const isHtml = html.includes('<') && html.includes('>');
  if (isHtml) {
    return (
      <>
        <style>{`
          .tn-richtext { font-family: ${fontMap[prefs.font]}; font-size: ${sizeMap[prefs.size]}; line-height: ${lhMap[prefs.lh]}; color: var(--text); }
          .tn-richtext h2 { font-size: calc(${sizeMap[prefs.size]} * 1.5); font-weight: 700; margin: 20px 0 8px; color: var(--text); font-family: 'Montserrat', sans-serif; line-height: 1.25; letter-spacing: -0.02em; }
          .tn-richtext h3 { font-size: calc(${sizeMap[prefs.size]} * 1.2); font-weight: 700; margin: 16px 0 6px; color: var(--text); font-family: 'Montserrat', sans-serif; line-height: 1.3; }
          .tn-richtext blockquote { border-left: 3px solid #111; padding-left: 14px; margin: 14px 0; color: var(--mute); font-style: italic; }
          .tn-richtext strong { font-weight: 700; color: var(--text); }
          .tn-richtext em { font-style: italic; }
          .tn-richtext ul { padding-left: 20px; margin: 8px 0; }
          .tn-richtext li { margin-bottom: 4px; }
          .tn-richtext p { margin-bottom: 14px; }
        `}</style>
        <div className="tn-richtext" dangerouslySetInnerHTML={{ __html: html }} style={{ marginBottom: '14px' }} />
      </>
    );
  }
  return <p style={{ fontFamily: fontMap[prefs.font], fontSize: sizeMap[prefs.size], lineHeight: lhMap[prefs.lh], color: 'var(--text)', marginBottom: '14px', whiteSpace: 'pre-wrap' }}>{html}</p>;
};

const NovelPages: React.FC<{ pages: ArticlePage[]; prefs: ReadingPrefs; onOpenViewer: (items: MediaItem[], index: number) => void }> = ({ pages, prefs, onOpenViewer }) => {
  const [idx, setIdx] = useState(0);
  // Crawler (Googlebot dkk) langsung diberi tampilan "semua halaman" supaya seluruh teks artikel kelihatan.
  // Isinya sama persis dengan yang dilihat pembaca — hanya mode tampilannya yang beda.
  const isCrawler = typeof navigator !== 'undefined' && /googlebot|google-inspectiontool|googleother|bingbot|adsbot-google/i.test(navigator.userAgent);
  const [showAll, setShowAll] = useState(isCrawler);
  const touchStartX = useRef(0);
  const contentRef = useRef<HTMLDivElement>(null);

  const go = (i: number) => {
    setIdx(Math.max(0, Math.min(pages.length - 1, i)));
  };

  const page = pages[Math.min(idx, pages.length - 1)] || pages[0];
  const renderPage = (pg: ArticlePage) => {
    const pageMediaItems: MediaItem[] = pg.blocks.filter(b => b.type === 'image' || b.type === 'video').map(b => ({ type: b.type as 'image' | 'video', url: b.content, caption: b.caption }));
    return pg.blocks.map((block, i) => {
          if (block.type === 'image') {
            const mediaIdx = pageMediaItems.findIndex((m, mi) => m.url === block.content && pageMediaItems.slice(0, mi).filter(x => x.url === block.content).length === 0);
            return (
              <div key={i} style={{ margin: '18px 0', borderRadius: '12px', overflow: 'hidden', cursor: 'pointer', position: 'relative' }} onClick={() => onOpenViewer(pageMediaItems, Math.max(0, mediaIdx))}>
                <img src={block.content} alt={block.caption || ''} referrerPolicy="no-referrer" style={{ width: '100%', display: 'block', maxHeight: '400px', objectFit: 'cover' }} />
                <div style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(0,0,0,0.5)', borderRadius: '6px', padding: '4px 7px' }}>
                  <svg width="9" height="9" fill="none" stroke="rgba(255,255,255,0.7)" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/></svg>
                </div>
                {block.caption && <p style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '9px', color: 'var(--mute)', letterSpacing: '0.1em', textAlign: 'center', marginTop: '8px' }}>{block.caption}</p>}
              </div>
            );
          }
          if (block.type === 'video') {
            const mediaIdx = pageMediaItems.findIndex(m => m.url === block.content);
            return (
              <div key={i} style={{ margin: '18px 0', borderRadius: '12px', overflow: 'hidden', background: '#000' }}>
                {block.content.includes('youtube.com') || block.content.includes('youtu.be')
                  ? <iframe src={`https://www.youtube.com/embed/${block.content.split('v=')[1]?.split('&')[0] || block.content.split('/').pop()}`} style={{ width: '100%', aspectRatio: '16/9', border: 'none' }} allowFullScreen />
                  : <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => onOpenViewer(pageMediaItems, Math.max(0, mediaIdx))}>
                      <video src={block.content} style={{ width: '100%', maxHeight: '280px', display: 'block' }} />
                      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.3)' }}><div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(255,255,255,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="18" height="18" fill="#000" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></div></div>
                    </div>}
                {block.caption && <p style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '9px', color: 'var(--mute)', letterSpacing: '0.1em', textAlign: 'center', padding: '8px 12px', background: 'var(--text)' }}>{block.caption}</p>}
              </div>
            );
          }
          if (isDataBlock(block.type)) return <DataBlockView key={i} block={block} />;
          return <RichTextBlock key={i} html={block.content} prefs={prefs} />;
    });
  };
  return (
    <div ref={contentRef} style={{ marginTop: '20px' }}>
      {pages.length > 1 && (
        <div style={{ textAlign: 'center', paddingTop: '12px' }}>
          <button
            onClick={() => setShowAll(v => !v)}
            style={{ border: '1px solid var(--line)', background: 'var(--bg)', borderRadius: '999px', padding: '8px 16px', fontSize: '12px', fontWeight: 600, color: 'var(--text)', cursor: 'pointer' }}
          >
            {showAll ? 'Kembali per halaman' : 'Baca semua halaman'}
          </button>
        </div>
      )}
      {showAll ? (
      <div>
        {pages.map((pg, pi) => (
          <section key={pi} data-page={pi + 1}>
            {pages.length > 1 && (
              <p style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '9px', color: '#bbb', letterSpacing: '0.15em', textAlign: 'center', margin: '22px 0 6px' }}>
                HALAMAN {pi + 1} / {pages.length}
              </p>
            )}
            {renderPage(pg)}
          </section>
        ))}
      </div>
      ) : (
      <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '16px 0 14px' }}>
        <div style={{ display: 'flex', gap: '5px' }}>{pages.map((_, i) => <div key={i} onClick={() => go(i)} style={{ width: i === idx ? '16px' : '5px', height: '5px', borderRadius: i === idx ? '3px' : '50%', background: i === idx ? 'var(--text)' : 'var(--surface2)', transition: 'all 0.2s', cursor: 'pointer' }} />)}</div>
        <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '9px', color: '#bbb', letterSpacing: '0.15em' }}>{idx + 1} / {pages.length}</span>
      </div>
      <div onTouchStart={e => { touchStartX.current = e.touches[0].clientX; }} onTouchEnd={e => { const dx = e.changedTouches[0].clientX - touchStartX.current; if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1)); }}>
        {renderPage(page)}
      </div>
      {/* Teks halaman lain tetap ada di DOM (disembunyikan) supaya crawler membaca artikel utuh,
          padahal pembaca melihatnya per halaman. Media/blok data hanya dirender di halaman aktif. */}
      {pages.map((p, pi) => pi === idx ? null : (
        <section key={`seo-${pi}`} hidden data-page={pi + 1}>
          {p.blocks.filter(b => b.type === 'text').map((b, bi) => <RichTextBlock key={bi} html={b.content} prefs={prefs} />)}
        </section>
      ))}
      <div style={{ display: 'flex', gap: '10px', marginTop: '28px', paddingTop: '20px', borderTop: '1px solid var(--line)' }}>
        <button onClick={() => go(idx - 1)} disabled={idx === 0} style={{ flex: 1, padding: '12px', border: '1px solid var(--line)', borderRadius: '12px', background: 'var(--bg)', fontSize: '13px', fontWeight: 600, color: 'var(--text)', cursor: idx === 0 ? 'default' : 'pointer', opacity: idx === 0 ? 0.3 : 1, fontFamily: "'Montserrat', sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
          <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>Sebelumnya
        </button>
        <button onClick={() => go(idx + 1)} disabled={idx === pages.length - 1} style={{ flex: 1, padding: '12px', border: 'none', borderRadius: '12px', background: idx === pages.length - 1 ? '#888' : 'var(--text)', fontSize: '13px', fontWeight: 700, color: 'var(--bg)', cursor: idx === pages.length - 1 ? 'default' : 'pointer', fontFamily: "'Montserrat', sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
          {idx === pages.length - 1 ? 'Selesai ✓' : <>Halaman Berikutnya<svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg></>}
        </button>
      </div>
      </>
      )}
    </div>
  );
};

const FallbackContent: React.FC<{ article: NewsArticle; prefs: ReadingPrefs; onOpenViewer: (items: MediaItem[], index: number) => void }> = ({ article, prefs, onOpenViewer }) => {
  const images: MediaItem[] = article.contentBlocks?.filter(b => b.type === 'image').map(b => ({ type: 'image' as const, url: b.content })) || [];
  return (
    <div style={{ marginTop: '20px' }}>
      <p style={{ fontFamily: fontMap[prefs.font], fontSize: sizeMap[prefs.size], lineHeight: lhMap[prefs.lh], color: 'var(--mute)', marginBottom: '20px', fontStyle: 'italic', borderLeft: '3px solid #111', paddingLeft: '16px' }}>{article.summary}</p>
      {article.contentBlocks && article.contentBlocks.length > 0 ? (
        <div>
          {article.contentBlocks.map((block, i) => (
            <div key={i}>
              {block.type === 'image' ? (
                <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', marginBottom: '16px', cursor: 'pointer' }} onClick={() => { const imgIdx = images.findIndex(img => img.url === block.content); onOpenViewer(images, Math.max(0, imgIdx)); }}>
                  <img src={block.content} alt="" style={{ width: '100%', objectFit: 'cover', display: 'block' }} />
                  <div style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(0,0,0,0.5)', borderRadius: '6px', padding: '4px 7px' }}>
                    <svg width="9" height="9" fill="none" stroke="rgba(255,255,255,0.7)" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/></svg>
                  </div>
                </div>
              ) : <RichTextBlock html={block.content} prefs={prefs} />}
            </div>
          ))}
        </div>
      ) : (
        <p style={{ fontFamily: fontMap[prefs.font], fontSize: sizeMap[prefs.size], lineHeight: lhMap[prefs.lh], color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{article.content}</p>
      )}
    </div>
  );
};

interface Message { role: 'user' | 'ai'; content: string; }
const ChatFullscreen: React.FC<{ article: NewsArticle; fullText: string; onClose: () => void }> = ({ article, fullText, onClose }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const touchStartY = useRef(0);
  const touchStartX = useRef(0);

  useEffect(() => {
    if (messages.length > 0 && messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 300); }, []);

  const handleSubmit = async () => {
    if (!input.trim() || loading) return;
    const q = input.trim();
    setMessages(prev => [...prev, { role: 'user', content: q }]);
    setInput(''); setLoading(true);
    const res = await askAboutArticle(article.title, fullText, q);
    setMessages(prev => [...prev, { role: 'ai', content: res }]);
    setLoading(false);
  };

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'var(--bg)', zIndex: 200, display: 'flex', flexDirection: 'column' }}
      onTouchStart={e => { touchStartY.current = e.touches[0].clientY; touchStartX.current = e.touches[0].clientX; }}
      onTouchEnd={e => { const dy = e.changedTouches[0].clientY - touchStartY.current; const dx = Math.abs(e.changedTouches[0].clientX - touchStartX.current); if (dy > 80 && dx < 60) onClose(); }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px', borderBottom: '1px solid var(--line)', background: 'var(--bg)', flexShrink: 0 }}>
        <button onClick={onClose} style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--surface)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="16" height="16" fill="none" stroke="#555" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
        </button>
        <img src="/IMG_20260110_200713_512.webp" alt="Cylen AI" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text)', margin: 0 }}>Tanya Cylen AI</p>
          <p style={{ fontSize: '10px', color: 'var(--mute)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{article.title}</p>
        </div>
        <div style={{ position: 'absolute', top: '6px', left: '50%', transform: 'translateX(-50%)', width: '36px', height: '4px', borderRadius: '2px', background: '#e0e0e0' }} />
      </div>
      <div ref={messagesContainerRef} style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--surface)', margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="24" height="24" fill="none" stroke="#bbb" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg>
            </div>
            <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--dim)', marginBottom: '6px' }}>Tanya apa saja tentang artikel ini</p>
            <p style={{ fontSize: '12px', color: '#bbb' }}>Cylen AI akan menjawab berdasarkan konten artikel</p>
            <p style={{ fontSize: '11px', color: '#ccc', marginTop: '8px' }}>Geser ke bawah untuk menutup</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={{ maxWidth: '80%', padding: '12px 16px', borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px', background: msg.role === 'user' ? 'var(--text)' : 'var(--surface)', color: msg.role === 'user' ? 'var(--bg)' : 'var(--text)', fontSize: '14px', lineHeight: 1.6 }}>
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div style={{ padding: '12px 16px', borderRadius: '18px 18px 18px 4px', background: 'var(--surface)', display: 'flex', gap: '4px', alignItems: 'center' }}>
              {[0,150,300].map(d => <div key={d} style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#bbb', animation: `dot-pulse 1.2s ease ${d}ms infinite` }} />)}
            </div>
          </div>
        )}
      </div>
      <div style={{ padding: '12px 16px', borderTop: '1px solid var(--line)', background: 'var(--bg)', display: 'flex', gap: '10px', alignItems: 'center', flexShrink: 0 }}>
        <input
          ref={inputRef} type="text" value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); } }}
          placeholder="Tanya tentang artikel ini..." disabled={loading}
          style={{ flex: 1, padding: '12px 16px', borderRadius: '24px', border: '1px solid var(--line)', fontSize: '14px', outline: 'none', background: 'var(--surface)', fontFamily: "'Montserrat', sans-serif" }}
        />
        <button onClick={handleSubmit} disabled={loading || !input.trim()} style={{ width: '44px', height: '44px', borderRadius: '50%', background: input.trim() ? 'var(--text)' : 'var(--surface2)', border: 'none', cursor: input.trim() ? 'pointer' : 'default', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="18" height="18" fill="none" stroke="white" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
        </button>
      </div>
    </div>
  );
};

const NewsDetail: React.FC<NewsDetailProps> = ({ articles }) => {
  const { id } = useParams<{ id: string }>();
  const article = articles.find(a => a.id === id);
  const [chatMode, setChatMode] = useState(false);
  const [views, setViews] = useState<number>(0);
  const [viewer, setViewer] = useState<{ items: MediaItem[]; index: number } | null>(null);
  const [prefs, setPrefs] = useState<ReadingPrefs>(loadPrefs);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (article) updateOGTags(article);
    return () => resetOGTags();
  }, [id]);

  useEffect(() => { if (!id) return; incrementViews(id); const unsub = subscribeToViews(id, setViews); return () => unsub(); }, [id]);

  if (!article) return (
    <div className="max-w-7xl mx-auto px-4 py-20 text-center">
      <h2 className="text-2xl font-bold mb-4">Berita Tidak Ditemukan</h2>
      <Link to="/" className="text-blue-500 hover:underline">Kembali ke Beranda</Link>
    </div>
  );

  const stripHtml = (html: string) => { const tmp = document.createElement('div'); tmp.innerHTML = html; return tmp.textContent || ''; };
  const fullText = `${article.summary}. ${article.pages ? article.pages.flatMap(p => p.blocks.filter(b => b.type === 'text' || isDataBlock(b.type)).map(b => b.type === 'text' ? stripHtml(b.content) : blockToText(b))).join('. ') : article.contentBlocks ? article.contentBlocks.filter(b => b.type === 'text').map(b => stripHtml(b.content)).join('. ') : article.content}`;

  const carouselItems: CarouselItem[] = article.carouselItems?.length ? article.carouselItems : [{ type: 'image', url: article.imageUrl }];
  const carouselMediaItems: MediaItem[] = carouselItems.map(c => ({ type: c.type, url: c.url, caption: c.caption }));
  const relatedArticles = articles.filter(a => a.id !== id).slice(0, 3);
  const timeline = getArticleTimeline(articles, article);
  const hasTimeline = !!timeline && timeline.items.length > 1;

  return (
    <>
      <style>{`@keyframes dot-pulse{0%,100%{opacity:0.3;transform:scale(0.8)}50%{opacity:1;transform:scale(1)}}`}</style>

      {viewer && <ImageViewer items={viewer.items} startIndex={viewer.index} onClose={() => setViewer(null)} />}
      {chatMode && <ChatFullscreen article={article} fullText={fullText} onClose={() => setChatMode(false)} />}

      <ArticleCarousel items={carouselItems} title={article.title} category={article.category} publishedAt={article.publishedAt} onOpenViewer={(index) => setViewer({ items: carouselMediaItems, index })} />

      <article style={{ maxWidth: '680px', margin: '0 auto', padding: '0 20px 80px' }}>
        <Link to="/" style={{ display: 'inline-block', fontSize: '13px', fontWeight: 500, color: 'var(--mute)', textDecoration: 'none', margin: '14px 0 12px' }}>← Kembali</Link>
        {hasTimeline && <TimelineChip timeline={timeline!} />}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '14px', borderBottom: '1px solid var(--line)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, color: 'var(--bg)', flexShrink: 0 }}>{article.author.charAt(0)}</div>
            <div>
              <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text)', margin: 0 }}>{article.author}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                <p style={{ fontSize: '10px', color: 'var(--mute)', margin: 0 }}>
                  <time dateTime={article.publishedAt}>{formatWIB(article.publishedAt)}</time>
                  {article.updatedAt && Date.parse(article.updatedAt) - Date.parse(article.publishedAt) > 60000 && (
                    <> · Diperbarui <time dateTime={article.updatedAt}>{formatWIB(article.updatedAt)}</time></>
                  )}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                  <svg width="11" height="11" fill="none" stroke="#bbb" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                  <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '9px', color: '#bbb', letterSpacing: '0.05em' }}>{formatViews(views)}</span>
                </div>
              </div>
            </div>
          </div>
          <ShareButton title={article.title} url={window.location.href} />
        </div>

        <div style={{ marginTop: '14px' }}>
          <ReadingPrefsBar prefs={prefs} onChange={setPrefs} />
        </div>

        <div style={{ marginTop: '10px' }}>
          <VoiceReader text={fullText} />
        </div>

        <AIInsight article={article} fullText={fullText} />

        {hasTimeline && <TimelineBox timeline={timeline!} currentArticleId={article.id} />}

        {article.pages && article.pages.length > 0
          ? <NovelPages key={article.id} pages={article.pages} prefs={prefs} onOpenViewer={(items, index) => setViewer({ items, index })} />
          : <FallbackContent article={article} prefs={prefs} onOpenViewer={(items, index) => setViewer({ items, index })} />}

        {hasTimeline && <TimelineNav timeline={timeline!} currentArticleId={article.id} />}

        <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid var(--line)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <img src="/IMG_20260110_200713_512.webp" alt="Cylen" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
            <div>
              <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text)', margin: 0 }}>Tanya Cylen AI</p>
              <p style={{ fontSize: '11px', color: 'var(--mute)', margin: 0 }}>Ketik pertanyaan tentang artikel ini</p>
            </div>
          </div>
          <div onClick={() => setChatMode(true)} style={{ display: 'flex', gap: '10px', alignItems: 'center', padding: '12px 16px', border: '1px solid var(--line)', borderRadius: '24px', background: 'var(--surface)', cursor: 'text' }}>
            <span style={{ flex: 1, fontSize: '14px', color: '#bbb', fontFamily: "'Montserrat', sans-serif" }}>Tanya tentang artikel ini...</span>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg width="16" height="16" fill="none" stroke="white" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
            </div>
          </div>
        </div>

        <ArticleComments articleId={article.id} />
        <AdBanner />

        {relatedArticles.length > 0 && (
          <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid var(--line)' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Berita Lainnya</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {relatedArticles.map(related => (
                <Link key={related.id} to={`/news/${related.id}`} style={{ textDecoration: 'none', display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <img src={related.imageUrl} alt={related.title} referrerPolicy="no-referrer" style={{ width: '72px', height: '52px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0, cursor: 'pointer' }} onClick={e => { e.preventDefault(); setViewer({ items: [{ type: 'image', url: related.imageUrl }], index: 0 }); }} />
                  <div>
                    <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '8px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--mute)' }}>{related.category}</span>
                    <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text)', lineHeight: 1.4, margin: '3px 0 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{related.title}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </article>

      {!chatMode && !viewer && (
        <button onClick={() => window.scrollBy({ top: 600, behavior: 'smooth' })} style={{ position: 'fixed', bottom: '24px', right: '20px', width: '44px', height: '44px', background: 'var(--text)', color: 'var(--bg)', border: 'none', borderRadius: '50%', fontSize: '18px', cursor: 'pointer', zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 20px rgba(0,0,0,0.3)' }}>↓</button>
      )}
    </>
  );
};

export default NewsDetail;

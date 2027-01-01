import React, { useState, useEffect, useRef } from 'react';
import { auth } from '../services/firebase';
import { generateInsightPoints } from '../services/geminiService';
import AdminReports from '../components/AdminReports';
import AdminUsers from '../components/AdminUsers';
import AdminProfile from '../components/AdminProfile';
import { useAuthorProfile, DEFAULT_AUTHOR } from '../services/author';
import { paginate } from '../services/paginate';
import ImageViewer from '../components/ImageViewer';
import { setMode as setThemeMode, useTheme } from '../services/themeMode';
import { NewsArticle, Category, ContentBlock, ArticlePage, CarouselItem, ArticleType } from '../types';
import { COUNTRIES, GLOBAL_CODE, getArticleCountry } from '../countries';
import { getTimelines } from '../timeline';
import DataBlockEditor from '../components/DataBlockEditor';
import AutoStructure from '../components/AutoStructure';
import AdminAnalytics from '../components/AdminAnalytics';
import AdminContent from '../components/AdminContent';
import AdminAds from '../components/AdminAds';
import AdminShop from '../components/AdminShop';
import { BLOCK_LABEL, ALL_BLOCK_TYPES, newDataBlock, isDataBlock, blockToText } from '../components/DataBlocks';

interface AdminProps {
  articles: NewsArticle[];
  onAddArticle: (article: NewsArticle) => Promise<string | null>;
  onUpdateArticle: (articleId: string, updates: Partial<NewsArticle>) => Promise<boolean>;
  onDeleteArticle: (id: string) => Promise<boolean>;
}

const CLOUDINARY_CLOUD_NAME = 'dwtxsn7zo';
const CLOUDINARY_UPLOAD_PRESET = 'teliernews';

const uploadToCloudinary = async (file: File): Promise<string> => {
  const data = new FormData();
  data.append('file', file);
  data.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`, { method: 'POST', body: data });
  const json = await res.json();
  if (!json.secure_url) throw new Error('Upload gagal');
  return json.secure_url;
};

const adminHeaders = async (): Promise<Record<string, string>> => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${(await auth.currentUser?.getIdToken()) || ''}` });

const sendNotification = async (title: string, body: string, articleId: string, imageUrl: string) => {
  const res = await fetch('/api/notify', {
    method: 'POST', headers: await adminHeaders(),
    body: JSON.stringify({ title, body, articleId, imageUrl }),
  });
  if (!res.ok) throw new Error('Gagal kirim notifikasi');
  return res.json();
};

const submitToIndexing = async (articleId: string, type: 'URL_UPDATED' | 'URL_DELETED' = 'URL_UPDATED') => {
  try {
    const res = await fetch('/api/indexing', {
      method: 'POST', headers: await adminHeaders(),
      body: JSON.stringify({ articleId, type }),
    });
    const data = await res.json();
    if (!res.ok) console.error('Indexing gagal:', data);
    else console.log('✅ Indexing submitted:', data.url);
  } catch (err) {
    console.error('Gagal submit indexing:', err);
  }
};

// HTML -> teks biasa, dengan spasi antar paragraf (supaya kalimat tidak menempel)
const htmlToText = (html: string): string => {
  const tmp = document.createElement('div');
  tmp.innerHTML = (html || '').replace(/<br\s*\/?>|<\/(p|div|h2|h3|li|blockquote)>/gi, '$& \n');
  return (tmp.textContent || '').replace(/[ \t]+/g, ' ').trim();
};

const emptyBlock = (): ContentBlock => ({ type: 'text', content: '' });
const emptyPage = (): ArticlePage => ({ blocks: [emptyBlock()] });

// ── RICH TEXT EDITOR ──
interface RichEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  onSplit?: (before: string, after: string) => void; // tombol "Pecah": belah blok di posisi kursor
}

const RichEditor: React.FC<RichEditorProps> = ({ value, onChange, placeholder = 'Tulis paragraf...', onSplit }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const isInit = useRef(false);
  const lastEmitted = useRef(value || ''); // isi terakhir yang berasal dari ketikan editor ini

  useEffect(() => {
    if (editorRef.current && !isInit.current) {
      editorRef.current.innerHTML = value || '';
      isInit.current = true;
    }
  }, []);

  // Kalau isi berubah dari LUAR (ganti halaman, blok digeser/dihapus/dipecah), tampilkan isi yang benar.
  // Tanpa ini editor memakai ulang teks blok lain (bug halaman 2 menampilkan teks halaman 1).
  useEffect(() => {
    const el = editorRef.current;
    if (!el || !isInit.current) return;
    if ((value || '') !== lastEmitted.current) {
      el.innerHTML = value || '';
      lastEmitted.current = value || '';
    }
  }, [value]);

  const exec = (cmd: string, val?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
    handleInput();
  };

  const handleInput = () => {
    if (editorRef.current) { lastEmitted.current = editorRef.current.innerHTML; onChange(editorRef.current.innerHTML); }
  };

  // Belah teks di posisi kursor jadi dua blok
  const splitHere = () => {
    const ed = editorRef.current, sel = window.getSelection();
    if (!ed || !onSplit) return;
    if (!sel || sel.rangeCount === 0 || !ed.contains(sel.anchorNode)) { alert('Ketuk dulu di dalam teks, di titik yang mau dipecah.'); return; }
    const r = sel.getRangeAt(0);
    const b = document.createRange(); b.selectNodeContents(ed); b.setEnd(r.startContainer, r.startOffset);
    const a = document.createRange(); a.selectNodeContents(ed); a.setStart(r.endContainer, r.endOffset);
    const html = (rg: Range) => { const d = document.createElement('div'); d.appendChild(rg.cloneContents()); return d.innerHTML; };
    const edge = /^(?:\s|&nbsp;|<br\s*\/?>|<(div|p)>\s*(?:<br\s*\/?>)?\s*<\/\1>)+|(?:\s|&nbsp;|<br\s*\/?>|<(div|p)>\s*(?:<br\s*\/?>)?\s*<\/\2>)+$/gi;
    const hb = html(b).replace(edge, ''), ha = html(a).replace(edge, '');
    const empty = (h: string) => !h.replace(/<[^>]*>/g, '').trim();
    if (empty(hb) || empty(ha)) { alert('Kursor ada di ujung teks, jadi tidak ada yang bisa dipecah.'); return; }
    onSplit(hb, ha);
  };

  const applyColor = (color: string) => {
    editorRef.current?.focus();
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand('foreColor', false, color);
    handleInput();
  };

  const toolBtn: React.CSSProperties = {
    width: '30px', height: '30px', borderRadius: '7px',
    border: 'none', background: 'var(--surface)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', color: 'var(--dim)', flexShrink: 0, transition: 'all 0.15s',
  };

  const colorDot = (color: string, title: string) => (
    <div
      key={color}
      title={title}
      onClick={() => applyColor(color)}
      style={{
        width: '20px', height: '20px', borderRadius: '50%',
        background: color, cursor: 'pointer', flexShrink: 0,
        border: color === '#e0e0e0' ? 'none' : '2px solid transparent',
        transition: 'transform 0.15s',
      }}
      onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.2)')}
      onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
    />
  );

  return (
    <div style={{ border: 'none', borderRadius: '10px', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap', padding: '8px 10px', background: 'var(--surface2)', borderBottom: 'none' }}>
        <select
          onChange={e => { exec('formatBlock', e.target.value); e.target.value = 'p'; }}
          style={{ height: '30px', padding: '0 8px', border: 'none', borderRadius: '7px', background: 'var(--surface)', fontSize: '11px', fontFamily: "'Montserrat',sans-serif", color: 'var(--dim)', outline: 'none', cursor: 'pointer' }}
        >
          <option value="p">Paragraf</option>
          <option value="h2">Judul Besar</option>
          <option value="h3">Judul Kecil</option>
          <option value="blockquote">Kutipan</option>
        </select>

        <div style={{ width: '1px', height: '20px', background: 'var(--surface2)', margin: '0 2px', flexShrink: 0 }} />

        <button type="button" onClick={() => exec('bold')} style={toolBtn} title="Bold">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M15.6 10.79c.97-.67 1.65-1.77 1.65-2.79 0-2.26-1.75-4-4-4H7v14h7.04c2.09 0 3.71-1.7 3.71-3.79 0-1.52-.86-2.82-2.15-3.42zM10 6.5h3c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5h-3v-3zm3.5 9H10v-3h3.5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5z"/></svg>
        </button>

        <button type="button" onClick={() => exec('italic')} style={toolBtn} title="Italic">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M10 4v3h2.21l-3.42 8H6v3h8v-3h-2.21l3.42-8H18V4z"/></svg>
        </button>

        <button type="button" onClick={() => exec('underline')} style={toolBtn} title="Underline">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17c3.31 0 6-2.69 6-6V3h-2.5v8c0 1.93-1.57 3.5-3.5 3.5S8.5 12.93 8.5 11V3H6v8c0 3.31 2.69 6 6 6zm-7 2v2h14v-2H5z"/></svg>
        </button>

        <div style={{ width: '1px', height: '20px', background: 'var(--surface2)', margin: '0 2px', flexShrink: 0 }} />

        {colorDot('#111111', 'Hitam')}
        {colorDot('#cc2222', 'Merah')}
        {colorDot('#888888', 'Abu')}
        {colorDot('#1a6fc4', 'Biru')}
        <button
          type="button"
          onClick={() => exec('removeFormat')}
          style={{ ...toolBtn, fontSize: '11px', color: 'var(--mute)' }}
          title="Reset format"
        >
          <svg width="11" height="11" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>

        <div style={{ width: '1px', height: '20px', background: 'var(--surface2)', margin: '0 2px', flexShrink: 0 }} />

        <button type="button" onClick={() => exec('insertUnorderedList')} style={toolBtn} title="Bullet list">
          <svg width="12" height="12" fill="currentColor" viewBox="0 0 24 24"><path d="M4 6h2v2H4zm0 5h2v2H4zm0 5h2v2H4zm16-8V6H8.023v2H20zM8 11h12v2H8zm0 5h12v2H8z"/></svg>
        </button>

        <div style={{ width: '1px', height: '20px', background: 'var(--surface2)', margin: '0 2px', flexShrink: 0 }} />

        <button type="button" onClick={() => { document.execCommand('undo'); handleInput(); }} style={toolBtn} title="Undo">
          <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a5 5 0 010 10H7m-4-10l4-4m-4 4l4 4"/></svg>
        </button>
        <button type="button" onClick={() => { document.execCommand('redo'); handleInput(); }} style={toolBtn} title="Redo">
          <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 10H11a5 5 0 000 10h6m4-10l-4-4m4 4l-4 4"/></svg>
        </button>

        {onSplit && (
          <>
            <div style={{ width: '1px', height: '20px', background: 'var(--surface2)', margin: '0 2px', flexShrink: 0 }} />
            <button type="button" onMouseDown={e => e.preventDefault()} onClick={splitHere} title="Pecah teks jadi dua blok di posisi kursor, supaya tabel/grafik bisa diselipkan di tengah"
              style={{ ...toolBtn, width: 'auto', padding: '0 10px', gap: '5px', fontSize: '11px', fontWeight: 700, fontFamily: "'Montserrat',sans-serif", color: 'var(--text)' }}>
              <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path strokeLinecap="round" strokeLinejoin="round" d="M20 4L8.12 15.88M14.47 14.48L20 20M8.12 8.12L12 12"/></svg>
              Pecah di sini
            </button>
          </>
        )}

      </div>

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        data-placeholder={placeholder}
        style={{
          minHeight: '140px', padding: '12px 14px',
          outline: 'none', fontSize: '14px', lineHeight: 1.8,
          color: 'var(--text)', fontFamily: "'Montserrat', sans-serif",
          cursor: 'text',
        }}
      />
      <style>{`
        [contenteditable]:empty::before { content: attr(data-placeholder); color: #bbb; pointer-events: none; font-family: 'Montserrat', sans-serif; font-size: 13px; }
        [contenteditable] h2 { font-size: 20px; font-weight: 700; margin: 12px 0 6px; color: var(--text); font-family: 'Montserrat', sans-serif; line-height: 1.3; }
        [contenteditable] h3 { font-size: 16px; font-weight: 700; margin: 10px 0 4px; color: var(--text); font-family: 'Montserrat', sans-serif; line-height: 1.3; }
        [contenteditable] blockquote { border-left: 3px solid #111; padding-left: 12px; margin: 10px 0; color: var(--dim); font-style: italic; }
        [contenteditable] ul { padding-left: 20px; margin: 8px 0; }
        [contenteditable] strong { font-weight: 700; }
        [contenteditable] em { font-style: italic; }
      `}</style>
    </div>
  );
};

const Admin: React.FC<AdminProps> = ({ articles, onAddArticle, onUpdateArticle, onDeleteArticle }) => {
  const [mode, setMode] = useState<'list' | 'add' | 'edit'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState<Category>(Category.TECH);
  const [author, setAuthor] = useState(DEFAULT_AUTHOR);
  const [articleType, setArticleType] = useState<ArticleType>('regular');
  const [country, setCountry] = useState('');
  const [timelineName, setTimelineName] = useState('');
  const [newTimeline, setNewTimeline] = useState(false);
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [mainWidth, setMainWidth] = useState(0);
  const [carouselItems, setCarouselItems] = useState<CarouselItem[]>([]);
  const [uploadingCarousel, setUploadingCarousel] = useState(false);
  const [pages, setPages] = useState<ArticlePage[]>([emptyPage()]);
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [view, setView] = useState<'artikel' | 'statistik' | 'shop' | 'iklan' | 'konten' | 'user' | 'laporan' | 'profil'>('artikel'); // tab di halaman daftar
  const [menuAt, setMenuAt] = useState<number | null>(null); // posisi menu "sisipkan blok"
  const [q, setQ] = useState('');
  const [fcat, setFcat] = useState('');
  const [askNotif, setAskNotif] = useState('');
  const [notifMsg, setNotifMsg] = useState<Record<string, string>>({});
  const [photoView, setPhotoView] = useState('');
  const { mode: themeMode } = useTheme();
  const profile = useAuthorProfile();
  const profileName = profile?.name || DEFAULT_AUTHOR;
  const [aiInsight, setAiInsight] = useState<string[]>([]);
  const [generatingInsight, setGeneratingInsight] = useState(false);

  useEffect(() => { setLoading(false); }, []); // pengecekan login ada di AdminGate

  const resetForm = () => {
    setTitle(''); setSummary(''); setCategory(Category.TECH);
    setAuthor(profileName); setThumbnailUrl('');
    setArticleType('regular'); setCountry('');
    setTimelineName(''); setNewTimeline(false);
    setCarouselItems([]); setPages([emptyPage()]);
    setActivePageIdx(0); setAiInsight([]);
  };

  const startEdit = (article: NewsArticle) => {
    setEditingId(article.id);
    setTitle(article.title); setSummary(article.summary);
    setCategory(article.category as Category); setAuthor(article.author);
    setArticleType(article.articleType || 'regular'); setCountry(article.country || '');
    setTimelineName(article.timeline || ''); setNewTimeline(false);
    setThumbnailUrl(article.imageUrl);
    setCarouselItems(article.carouselItems || [{ type: 'image', url: article.imageUrl }]);
    setAiInsight(article.aiInsight || []);
    if (article.pages && article.pages.length > 0) {
      setPages(article.pages);
    } else if (article.contentBlocks && article.contentBlocks.length > 0) {
      setPages([{ blocks: article.contentBlocks.map(b => ({ type: b.type as 'image' | 'text', content: b.content })) }]);
    } else {
      setPages([{ blocks: [{ type: 'text', content: article.content || '' }] }]);
    }
    setActivePageIdx(0);
    setMode('edit');
    window.scrollTo(0, 0);
  };

  const handleCarouselUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploadingCarousel(true);
    try { const url = await uploadToCloudinary(file); setCarouselItems(prev => [...prev, { type, url }]); }
    catch { alert('Upload gagal!'); }
    finally { setUploadingCarousel(false); e.target.value = ''; }
  };

  const removeCarouselItem = (i: number) => {
    // Kalau yang dihapus foto utama, wajah berita ikut pindah ke foto berikutnya
    if (carouselItems[i]?.url === thumbnailUrl) setThumbnailUrl('');
    setCarouselItems(prev => prev.filter((_, idx) => idx !== i));
  };

  // Cek lebar foto utama (syarat Google Discover: minimal 1200 px)
  const mainPhoto = thumbnailUrl || carouselItems.find(c => c.type === 'image')?.url || '';
  useEffect(() => {
    setMainWidth(0);
    if (!mainPhoto) return;
    let on = true;
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => { if (on) setMainWidth(img.naturalWidth); };
    img.src = mainPhoto;
    return () => { on = false; };
  }, [mainPhoto]);

  const handleThumbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploadingThumb(true);
    try { const url = await uploadToCloudinary(file); setThumbnailUrl(url); }
    catch { alert('Upload gagal!'); }
    finally { setUploadingThumb(false); }
  };

  const updateBlock = (pageIdx: number, blockIdx: number, updates: Partial<ContentBlock>) => {
    setPages(prev => prev.map((p, pi) => pi !== pageIdx ? p : {
      ...p, blocks: p.blocks.map((b, bi) => bi !== blockIdx ? b : { ...b, ...updates })
    }));
  };

  // Tambah blok di posisi `at` (default: paling bawah)
  const addBlock = (pageIdx: number, type: string, at?: number) => {
    const nb: ContentBlock = isDataBlock(type) ? newDataBlock(type) : { type: type as ContentBlock['type'], content: '', caption: '' };
    setPages(prev => prev.map((p, pi) => {
      if (pi !== pageIdx) return p;
      const arr = [...p.blocks];
      arr.splice(at === undefined ? arr.length : at, 0, nb);
      return { ...p, blocks: arr };
    }));
    setMenuAt(null);
  };

  // Belah satu blok teks jadi dua (before = bagian atas, after = bagian bawah)
  const splitBlock = (pageIdx: number, blockIdx: number, before: string, after: string) => {
    setPages(prev => prev.map((p, pi) => {
      if (pi !== pageIdx) return p;
      const arr = [...p.blocks];
      arr.splice(blockIdx, 1, { ...arr[blockIdx], content: before }, { type: 'text', content: after, caption: '' });
      return { ...p, blocks: arr };
    }));
  };

  const moveBlock = (pageIdx: number, blockIdx: number, dir: -1 | 1) => {
    setPages(prev => prev.map((p, pi) => {
      if (pi !== pageIdx) return p;
      const j = blockIdx + dir;
      if (j < 0 || j >= p.blocks.length) return p;
      const arr = [...p.blocks];
      [arr[blockIdx], arr[j]] = [arr[j], arr[blockIdx]];
      return { ...p, blocks: arr };
    }));
  };

  const removeBlock = (pageIdx: number, blockIdx: number) => {
    setPages(prev => prev.map((p, pi) => pi !== pageIdx ? p : {
      ...p, blocks: p.blocks.filter((_, bi) => bi !== blockIdx)
    }));
  };

  const uploadBlockImage = async (pageIdx: number, blockIdx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    updateBlock(pageIdx, blockIdx, { content: '' });
    try { const url = await uploadToCloudinary(file); updateBlock(pageIdx, blockIdx, { content: url }); }
    catch { alert('Upload gagal!'); }
    e.target.value = '';
  };

  const addPage = () => { setPages(prev => [...prev, emptyPage()]); setActivePageIdx(pages.length); };
  const delPage = (i: number) => {
    if (pages.length <= 1) { alert('Minimal 1 halaman'); return; }
    setPages(prev => prev.filter((_, idx) => idx !== i));
    setActivePageIdx(Math.max(0, i - 1));
  };

  const generateInsight = async () => {
    setGeneratingInsight(true);
    const allText = pages.flatMap(p => p.blocks.filter(b => b.type === 'text' || isDataBlock(b.type)).map(b => {
      if (b.type !== 'text') return blockToText(b);
      return htmlToText(b.content);
    })).join('. ');
    try {
      // Pakai Gemini (geminiService). Sebelumnya memanggil api.anthropic.com langsung dari browser
      // tanpa API key, jadi selalu gagal dan jatuh ke fallback potong-kalimat.
      const result = await generateInsightPoints(title, summary, allText);
      if (!result || result.length === 0) throw new Error('insight kosong');
      setAiInsight(result.slice(0, 3));
    } catch {
      const sentences = (summary + '. ' + allText).split(/[.!?]+(?:\s+|$)/).filter(s => s.trim().length > 15).slice(0, 3);
      setAiInsight(sentences.map(s => s.trim()));
    }
    setGeneratingInsight(false);
  };

  // Tombol "+" di sela blok: sisipkan blok (termasuk blok visual) di posisi itu
  const insertBar = (at: number) => (
    <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', margin: '2px 0 4px' }}>
      <button type="button" onClick={() => setMenuAt(menuAt === at ? null : at)} title="Sisipkan blok di sini"
        style={{ height: '18px', padding: '0 10px', borderRadius: '9px', border: '1px dashed var(--line)', background: menuAt === at ? 'var(--text)' : 'var(--surface)', color: menuAt === at ? 'var(--bg)' : 'var(--mute)', fontSize: '11px', fontWeight: 700, cursor: 'pointer', fontFamily: "'Montserrat', sans-serif", lineHeight: 1 }}>
        {menuAt === at ? '× tutup' : '+ sisipkan'}
      </button>
      {menuAt === at && (
        <div style={{ position: 'absolute', top: '22px', zIndex: 20, background: 'var(--surface)', border: 'none', borderRadius: '12px', padding: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', maxWidth: '100%' }}>
          {ALL_BLOCK_TYPES.map(t => (
            <button key={t} type="button" onClick={() => addBlock(activePageIdx, t, at)}
              style={{ padding: '6px 11px', border: 'none', borderRadius: '8px', background: 'var(--surface2)', fontSize: '11px', fontWeight: 600, color: 'var(--dim)', cursor: 'pointer', fontFamily: "'Montserrat', sans-serif" }}>
              {BLOCK_LABEL[t]}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const thumb = mainPhoto;
    if (!thumb) { alert('Upload minimal 1 foto di header!'); return; }
    setSaving(true);
    try {
      const firstText = pages.flatMap(p => p.blocks).filter(b => b.type === 'text').map(b => htmlToText(b.content)).join(' ').replace(/\s+/g, ' ').trim();
      const autoSummary = firstText.length > 160 ? firstText.slice(0, 160).replace(/\s+\S*$/, '') + '…' : firstText;
      const articleData: Partial<NewsArticle> = {
        title, summary: summary.trim() || autoSummary || title, category, author,
        articleType, country, timeline: timelineName.trim(),
        imageUrl: thumb,
        carouselItems: carouselItems.length > 0 ? carouselItems : [{ type: 'image', url: thumb }],
        pages,
        aiInsight: aiInsight.length > 0 ? aiInsight : undefined,
        content: pages.flatMap(p => p.blocks.filter(b => b.type === 'text' || isDataBlock(b.type)).map(b => b.type === 'text' ? htmlToText(b.content) : blockToText(b))).join('\n\n'),
        contentBlocks: pages[0]?.blocks.filter(b => b.type === 'text' || b.type === 'image' || b.type === 'video').map(b => ({ type: b.type, content: b.content })),
      };
      if (mode === 'edit' && editingId) {
        if (!(await onUpdateArticle(editingId, articleData))) return; // gagal: form tetap terisi
        submitToIndexing(editingId, 'URL_UPDATED');
        alert('✅ Artikel berhasil diupdate!');
        setMode('list'); setEditingId(null); resetForm();
      } else {
        const newArticle = { ...articleData, publishedAt: new Date().toISOString() } as NewsArticle;
        const newId = await onAddArticle(newArticle);
        if (!newId) return; // gagal simpan: form tetap terisi
        submitToIndexing(newId, 'URL_UPDATED');
        alert('✅ Artikel terbit. Kirim notifikasi lewat tombol Notif di daftar artikel.');
        setMode('list'); resetForm();
      }
    } finally { setSaving(false); }
  };

  // Notifikasi hanya dikirim kalau tombolnya ditekan dua kali (tanpa popup, tanpa otomatis)
  const kirimNotif = async (a: NewsArticle) => {
    if (askNotif !== a.id) { setAskNotif(a.id); return; }
    setAskNotif('');
    setNotifMsg(m => ({ ...m, [a.id]: 'Mengirim...' }));
    try {
      const result = await sendNotification(`[BREAKING] ${a.title}`, a.summary, a.id, a.imageUrl);
      setNotifMsg(m => ({ ...m, [a.id]: `Notif terkirim ke ${result.sent} orang` }));
    } catch { setNotifMsg(m => ({ ...m, [a.id]: 'Gagal kirim notifikasi' })); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Hapus artikel ini?')) return;
    if (!(await onDeleteArticle(id))) return;
    submitToIndexing(id, 'URL_DELETED');
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black"></div></div>;

  const s = (base: React.CSSProperties): React.CSSProperties => base;
  const inp = s({ width: '100%', padding: '11px 13px', border: 'none', borderRadius: '10px', fontSize: '13px', outline: 'none', fontFamily: "'Montserrat', sans-serif", color: 'var(--text)', background: 'var(--surface)' });
  const lbl = s({ display: 'block', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: '0.12em', color: 'var(--mute)', marginBottom: '5px' });
  const card = s({ background: 'var(--surface)', borderRadius: '16px', border: 'none', marginBottom: '10px', overflow: 'hidden' });
  const cardHead = s({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'var(--surface2)', borderBottom: 'none' });
  const cardBody = s({ padding: '14px', display: 'flex', flexDirection: 'column' as const, gap: '10px' });
  const secLabel = s({ fontFamily: "'Montserrat', sans-serif", fontSize: '11px', letterSpacing: '0.2em', textTransform: 'uppercase' as const, color: 'var(--mute)' });

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto', padding: '20px 16px 100px', fontFamily: "'Montserrat', sans-serif" }}
      onClick={e => { const t = e.target as HTMLElement; if (t.tagName === 'IMG' && !t.closest('button,label,[contenteditable]')) setPhotoView((t as HTMLImageElement).src); }}>

      {photoView && <ImageViewer items={[{ type: 'image', url: photoView }]} onClose={() => setPhotoView('')} />}

      <div role="group" aria-label="Tampilan" style={{ display: 'flex', background: 'var(--surface)', borderRadius: '999px', padding: '4px', gap: '4px', marginBottom: '14px' }}>
        {([['system', 'Sistem'], ['light', 'Terang'], ['dark', 'Gelap']] as const).map(([k, label]) => (
          <button key={k} type="button" aria-pressed={themeMode === k} onClick={() => setThemeMode(k)} style={{ flex: 1, minHeight: '36px', border: 'none', borderRadius: '999px', background: themeMode === k ? 'var(--text)' : 'transparent', color: themeMode === k ? 'var(--bg)' : 'var(--mute)', fontSize: '13px', cursor: 'pointer' }}>{label}</button>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text)', margin: 0 }}>{mode === 'edit' ? 'Edit Artikel' : mode === 'add' ? 'Berita Baru' : 'CMS'}</h1>
          <p style={{ fontSize: '11px', color: 'var(--mute)', fontFamily: "'Montserrat', sans-serif", letterSpacing: '0.1em', margin: '3px 0 0' }}>{mode === 'list' ? `${articles.length} artikel` : 'TelierNews Admin'}</p>
        </div>
        {mode === 'list' ? (
          <button onClick={() => { setMode('add'); resetForm(); }} style={{ padding: '10px 20px', background: 'var(--text)', color: 'var(--bg)', border: 'none', borderRadius: '20px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>+ Berita Baru</button>
        ) : (
          <button onClick={() => { setMode('list'); setEditingId(null); resetForm(); }} style={{ padding: '10px 20px', background: 'var(--surface2)', color: 'var(--dim)', border: 'none', borderRadius: '20px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>← Batal</button>
        )}
      </div>

      {mode === 'list' && (
        <div style={{ display: 'flex', background: 'var(--surface2)', borderRadius: '999px', padding: '3px', gap: '2px', marginBottom: '14px', overflowX: 'auto' }}>
          {([['artikel', 'Artikel'], ['shop', 'Shop'], ['iklan', 'Iklan'], ['konten', 'Konten'], ['statistik', 'Statistik'], ['user', 'User'], ['laporan', 'Laporan'], ['profil', 'Profil']] as const).map(([k, label]) => (
            <button key={k} type="button" onClick={() => setView(k)} style={{ flex: 1, padding: '9px 8px', whiteSpace: 'nowrap', border: 'none', borderRadius: '10px', background: view === k ? 'var(--text)' : 'transparent', color: view === k ? 'var(--bg)' : 'var(--mute)', fontSize: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: "'Montserrat', sans-serif" }}>{label}</button>
          ))}
        </div>
      )}

      {mode === 'list' && view === 'statistik' && <AdminAnalytics articles={articles} />}
      {mode === 'list' && view === 'user' && <AdminUsers />}
      {mode === 'list' && view === 'laporan' && <AdminReports articles={articles} />}
      {mode === 'list' && view === 'profil' && <AdminProfile onUpload={uploadToCloudinary} />}
      {mode === 'list' && view === 'shop' && <AdminShop onUpload={uploadToCloudinary} />}
      {mode === 'list' && view === 'iklan' && <AdminAds onUpload={uploadToCloudinary} />}
      {mode === 'list' && view === 'konten' && <AdminContent onUpload={uploadToCloudinary} />}

      {mode === 'list' && view === 'artikel' && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
          {[{ num: articles.length, label: 'Total' }, { num: new Set(articles.map(a => a.category)).size, label: 'Kategori' }, { num: articles.filter(a => new Date(a.publishedAt).toDateString() === new Date().toDateString()).length, label: 'Hari ini' }].map(s => (
            <div key={s.label} style={{ flex: 1, background: 'var(--surface)', border: 'none', borderRadius: '12px', padding: '12px 14px', textAlign: 'center' }}>
              <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text)', lineHeight: 1 }}>{s.num}</div>
              <div style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '11px', color: 'var(--mute)', letterSpacing: '0.15em', textTransform: 'uppercase', marginTop: '4px' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {mode === 'list' && view === 'artikel' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {articles.length === 0 && <div style={{ textAlign: 'center', padding: '60px 0', fontFamily: "'Montserrat', sans-serif", fontSize: '11px', color: 'var(--mute)', letterSpacing: '0.2em' }}>BELUM ADA ARTIKEL</div>}
          <input type="search" aria-label="Cari berita" placeholder="Cari berita..." value={q} onChange={e => setQ(e.target.value)} style={{ width: '100%', boxSizing: 'border-box', padding: '12px 18px', background: 'var(--surface)', border: 'none', outline: 'none', color: 'var(--text)', fontSize: '14px' }} />
          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', flexShrink: 0 }}>
            {['', ...Array.from(new Set(articles.map(a => a.category)))].map(c => (
              <button key={c || 'all'} type="button" aria-pressed={fcat === c} onClick={() => setFcat(c)} style={{ flexShrink: 0, minHeight: '36px', padding: '0 14px', border: 'none', background: fcat === c ? 'var(--text)' : 'var(--surface)', color: fcat === c ? 'var(--bg)' : 'var(--dim)', fontSize: '13px', cursor: 'pointer' }}>{c || 'Semua'}</button>
            ))}
          </div>
          {articles.length > 0 && !articles.some(a => (!fcat || a.category === fcat) && a.title.toLowerCase().includes(q.trim().toLowerCase())) && <div style={{ textAlign: 'center', padding: '30px 0', fontSize: '13px', color: 'var(--mute)' }}>Tidak ada berita yang cocok</div>}
          {articles.filter(a => (!fcat || a.category === fcat) && a.title.toLowerCase().includes(q.trim().toLowerCase())).map(article => (
            <div key={article.id} style={{ background: 'var(--surface)', borderRadius: '14px', border: 'none', padding: '12px 14px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <img src={article.imageUrl} alt="" referrerPolicy="no-referrer" style={{ width: '60px', height: '44px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '11px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--mute)', marginBottom: '3px' }}>{article.category}{article.articleType === 'deepdive' ? ', DEEP DIVE' : ''}{article.timeline ? ', TIMELINE: ' + article.timeline.toUpperCase() : ''}{(() => { const c = getArticleCountry(article); return c ? ', ' + c.toUpperCase() + (article.country ? '' : ' (auto)') : ''; })()}</div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text)', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', marginBottom: '3px' }}>{article.title}</div>
                <div style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '11px', color: 'var(--mute)' }}>{new Date(article.publishedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                {notifMsg[article.id] && <div role="status" style={{ fontSize: '12px', color: 'var(--text)', marginTop: '4px' }}>{notifMsg[article.id]}</div>}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', flexShrink: 0 }}>
                <button type="button" onClick={() => kirimNotif(article)} style={{ padding: '5px 10px', border: 'none', background: askNotif === article.id ? 'var(--text)' : 'var(--surface2)', color: askNotif === article.id ? 'var(--bg)' : 'var(--dim)', borderRadius: '7px', fontSize: '11px', cursor: 'pointer' }}>{askNotif === article.id ? 'Kirim?' : 'Notif'}</button>
                <button onClick={() => startEdit(article)} style={{ padding: '5px 10px', border: 'none', background: 'var(--surface2)', color: 'var(--dim)', borderRadius: '7px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>Edit</button>
                <button onClick={() => handleDelete(article.id)} style={{ padding: '5px 10px', border: 'none', background: 'rgba(255,68,68,.14)', color: '#ff4444', borderRadius: '7px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>Hapus</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {(mode === 'add' || mode === 'edit') && (
        <form onSubmit={handleSubmit}>

          <div style={card}>
            <div style={cardHead}><span style={secLabel}>Info Dasar</span></div>
            <div style={cardBody}>
              <div><span style={lbl}>Judul Berita</span><input required style={inp} type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Masukkan judul yang menarik..." /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div><span style={lbl}>Kategori</span><select style={inp} value={category} onChange={e => setCategory(e.target.value as Category)}>{Object.values(Category).map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div><span style={lbl}>Penulis</span><input style={inp} type="text" value={author} onChange={e => setAuthor(e.target.value)} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div><span style={lbl}>Tipe Artikel</span>
                  <select style={inp} value={articleType} onChange={e => setArticleType(e.target.value as ArticleType)}>
                    <option value="regular">Berita Biasa</option>
                    <option value="deepdive">Deep Dive</option>
                  </select>
                </div>
                <div><span style={lbl}>Negara</span>
                  <select style={inp} value={country} onChange={e => setCountry(e.target.value)}>
                    <option value="">Otomatis (dari isi berita)</option>
                    <option value={GLOBAL_CODE}>Global (tanpa negara)</option>
                    {COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div><span style={lbl}>News Timeline (opsional)</span>
                <select style={inp} value={newTimeline ? '__new' : timelineName}
                  onChange={e => { if (e.target.value === '__new') { setNewTimeline(true); setTimelineName(''); } else { setNewTimeline(false); setTimelineName(e.target.value); } }}>
                  <option value="">Bukan bagian timeline</option>
                  {getTimelines(articles).map(t => <option key={t.id} value={t.title}>{t.title} ({t.items.length} berita)</option>)}
                  <option value="__new">+ Timeline baru…</option>
                </select>
                {newTimeline && <input style={{ ...inp, marginTop: '8px' }} type="text" value={timelineName} onChange={e => setTimelineName(e.target.value)} placeholder="Nama timeline, mis. Konflik Iran–Israel 2026" />}
                {timelineName && !newTimeline && <div style={{ fontSize: '11px', color: 'var(--mute)', marginTop: '4px' }}>Artikel ini akan masuk ke lini masa "{timelineName}" sesuai waktu terbitnya.</div>}
              </div>
              <div><span style={lbl}>Ringkasan (tampil di Google, boleh kosong)</span><textarea style={{ ...inp, resize: 'none' } as React.CSSProperties} rows={2} value={summary} onChange={e => setSummary(e.target.value)} placeholder="Kosongkan: diambil otomatis dari paragraf pertama" /></div>
            </div>
          </div>

          <div style={card}>
            <div style={cardHead}>
              <span style={secLabel}>Media Header Carousel</span>
              <span style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '11px', color: 'var(--mute)' }}>{carouselItems.length} item</span>
            </div>
            <div style={cardBody}>
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', scrollSnapType: 'x mandatory', paddingBottom: '4px' }}>
                {carouselItems.map((item, i) => (
                  <div key={i} style={{ flexShrink: 0, width: 'calc(80% - 30px)', scrollSnapAlign: 'start', position: 'relative' }}>
                    <div style={{ aspectRatio: '16/9', borderRadius: '10px', overflow: 'hidden', background: 'var(--surface2)' }}>
                      {item.type === 'video' ? <video src={item.url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={item.url} alt="" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                    </div>
                    <button type="button" onClick={() => removeCarouselItem(i)} style={{ position: 'absolute', top: '6px', right: '6px', width: '22px', height: '22px', borderRadius: '50%', background: 'rgba(0,0,0,0.55)', border: 'none', color: '#fff', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
                    <span style={{ position: 'absolute', bottom: '7px', left: '7px', fontFamily: "'Montserrat', sans-serif", fontSize: '7px', letterSpacing: '0.15em', background: 'rgba(0,0,0,0.6)', color: '#fff', padding: '2px 6px', borderRadius: '4px' }}>{item.type.toUpperCase()} {i + 1}</span>
                  </div>
                ))}
                <label style={{ flexShrink: 0, minWidth: '52px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '2px dashed var(--line)', borderRadius: '10px', background: 'transparent', cursor: 'pointer', gap: '3px', color: 'var(--mute)', fontSize: '7px', fontFamily: "'Montserrat', sans-serif", letterSpacing: '0.1em', minHeight: '70px', padding: '10px 8px' }}>
                  {uploadingCarousel ? <div style={{ width: '16px', height: '16px', border: '2px solid #e0e0e0', borderTop: '2px solid #aaa', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /> : <><svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/></svg>FOTO</>}
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleCarouselUpload(e, 'image')} disabled={uploadingCarousel} />
                </label>
                <label style={{ flexShrink: 0, minWidth: '52px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '2px dashed var(--line)', borderRadius: '10px', background: 'transparent', cursor: 'pointer', gap: '3px', color: 'var(--mute)', fontSize: '7px', fontFamily: "'Montserrat', sans-serif", letterSpacing: '0.1em', minHeight: '70px', padding: '10px 8px' }}>
                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.723v6.554a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z"/></svg>VIDEO
                  <input type="file" accept="video/*" style={{ display: 'none' }} onChange={e => handleCarouselUpload(e, 'video')} disabled={uploadingCarousel} />
                </label>
              </div>
              <p style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '11px', color: 'var(--mute)', letterSpacing: '0.1em', textAlign: 'center' }}>Geser untuk lihat semua, tap × untuk hapus</p>
              {mainWidth > 0 && mainWidth < 1200 && (
                <p role="alert" style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '13px', color: 'var(--text)', background: 'var(--surface2)', borderRadius: '16px', padding: '12px 14px', margin: '8px 0 0' }}>Foto utama cuma {mainWidth} px. Ganti dengan yang lebarnya minimal 1200 px biar bisa tampil besar di Google.</p>
              )}
            </div>
          </div>

          <div style={card}>
            <div style={cardHead}>
              <span style={secLabel}>AI Insight</span>
              <span style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '7px', letterSpacing: '0.2em', background: 'var(--text)', color: 'var(--bg)', padding: '2px 7px', borderRadius: '4px' }}>AUTO</span>
            </div>
            <div style={cardBody}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text)', margin: '0 0 2px' }}>Generate Insight Otomatis</p>
                  <p style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '11px', color: 'var(--mute)', letterSpacing: '0.1em', margin: 0 }}>Klik setelah selesai menulis konten</p>
                </div>
                <button type="button" onClick={generateInsight} disabled={generatingInsight} style={{ padding: '8px 14px', background: 'var(--text)', color: 'var(--bg)', border: 'none', borderRadius: '8px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', opacity: generatingInsight ? 0.6 : 1, fontFamily: "'Montserrat', sans-serif", display: 'flex', alignItems: 'center', gap: '5px' }}>
                  {generatingInsight ? 'Generating...' : aiInsight.length > 0 ? '↺ Regenerate' : '⚡ Generate'}
                </button>
              </div>
              {aiInsight.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                  {aiInsight.map((p, i) => (
                    <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                      <span style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '11px', color: 'var(--mute)', flexShrink: 0, paddingTop: '2px', width: '16px' }}>0{i + 1}</span>
                      <span style={{ fontSize: '12px', color: 'var(--dim)', lineHeight: 1.55 }}>{p}</span>
                    </div>
                  ))}
                  <p style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '11px', color: 'var(--mute)', letterSpacing: '0.1em', marginTop: '2px' }}>✓ Akan tampil otomatis di halaman baca</p>
                </div>
              )}
            </div>
          </div>

          <div style={card}>
            <div style={cardHead}><span style={secLabel}>Konten Artikel per Halaman</span></div>
            <div style={cardBody}>
              <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '2px' }}>
                {pages.map((_, i) => (
                  <button key={i} type="button" onClick={() => setActivePageIdx(i)}
                    style={{ flexShrink: 0, padding: '6px 14px', border: '1px solid', borderColor: i === activePageIdx ? '#111' : '#e0e0e0', borderRadius: '20px', background: i === activePageIdx ? 'var(--text)' : 'var(--surface)', color: i === activePageIdx ? 'var(--bg)' : 'var(--mute)', fontSize: '11px', fontWeight: 600, cursor: 'pointer', fontFamily: "'Montserrat', sans-serif", whiteSpace: 'nowrap' }}>
                    Hal. {i + 1}
                  </button>
                ))}
                <button type="button" onClick={addPage} style={{ flexShrink: 0, padding: '6px 12px', border: '1px dashed var(--line)', borderRadius: '20px', background: 'transparent', fontSize: '11px', color: 'var(--mute)', cursor: 'pointer', fontFamily: "'Montserrat', sans-serif" }}>+ Halaman</button>
                {pages.length > 1 && (
                  <button type="button" onClick={() => delPage(activePageIdx)} style={{ flexShrink: 0, padding: '6px 10px', border: 'none', borderRadius: '20px', background: 'rgba(255,68,68,.14)', fontSize: '11px', color: '#ff6666', cursor: 'pointer', fontFamily: "'Montserrat', sans-serif" }}>Hapus Hal.</button>
                )}
              </div>

              <div style={{ background: 'var(--surface2)', borderRadius: '18px', padding: '12px' }}>
                <p style={{ margin: '0 0 8px', fontSize: '12px', color: 'var(--dim)', lineHeight: 1.5 }}>Bagi halaman otomatis. Tempel seluruh artikel, jalankan Susun otomatis kalau mau tabel atau grafik, lalu pilih:</p>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {([[200, '200 kata'], [300, '300 kata'], [500, '500 kata'], [0, 'Gabung 1 halaman']] as const).map(([n, l]) => (
                    <button key={n} type="button" onClick={() => { setPages(prev => paginate(prev, n)); setActivePageIdx(0); }} style={{ minHeight: '36px', padding: '0 14px', border: 'none', background: 'var(--surface)', color: 'var(--text)', fontSize: '12px', cursor: 'pointer' }}>{l}</button>
                  ))}
                </div>
              </div>

              <AutoStructure
                blocks={pages[activePageIdx]?.blocks || []}
                title={title}
                onApply={blocks => setPages(prev => prev.map((p, i) => i === activePageIdx ? { ...p, blocks } : p))}
              />

              {pages[activePageIdx]?.blocks.map((block, bi) => (
                <React.Fragment key={`${pages.length}-${activePageIdx}-${bi}`}>
                {insertBar(bi)}
                <div style={{ border: 'none', borderRadius: '10px', overflow: 'hidden', marginBottom: '2px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--surface2)', borderBottom: 'none' }}>
                    <span style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '11px', letterSpacing: '0.15em', color: 'var(--mute)', textTransform: 'uppercase' }}>
                      {block.type === 'text' ? 'Teks Rich Format' : block.type === 'image' ? 'Gambar · Bebas ukuran' : block.type === 'video' ? 'Video' : `${BLOCK_LABEL[block.type] || block.type} · Visual`}
                    </span>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button type="button" title="Naikkan" disabled={bi === 0} onClick={() => moveBlock(activePageIdx, bi, -1)} style={{ width: '22px', height: '22px', borderRadius: '6px', border: 'none', background: 'var(--surface2)', color: 'var(--dim)', fontSize: '11px', cursor: bi === 0 ? 'default' : 'pointer', opacity: bi === 0 ? 0.35 : 1 }}>↑</button>
                      <button type="button" title="Turunkan" disabled={bi === pages[activePageIdx].blocks.length - 1} onClick={() => moveBlock(activePageIdx, bi, 1)} style={{ width: '22px', height: '22px', borderRadius: '6px', border: 'none', background: 'var(--surface2)', color: 'var(--dim)', fontSize: '11px', cursor: bi === pages[activePageIdx].blocks.length - 1 ? 'default' : 'pointer', opacity: bi === pages[activePageIdx].blocks.length - 1 ? 0.35 : 1 }}>↓</button>
                      <button type="button" onClick={() => removeBlock(activePageIdx, bi)} style={{ width: '22px', height: '22px', borderRadius: '6px', border: 'none', background: '#fee', color: '#f55', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
                    </div>
                  </div>
                  <div style={{ padding: '10px' }}>
                    {isDataBlock(block.type) && (
                      <DataBlockEditor block={block} onChange={data => updateBlock(activePageIdx, bi, { data })} />
                    )}
                    {block.type === 'text' && (
                      <RichEditor
                        value={block.content}
                        onChange={html => updateBlock(activePageIdx, bi, { content: html })}
                        onSplit={(a, b) => splitBlock(activePageIdx, bi, a, b)}
                        placeholder="Tulis paragraf... Seleksi teks untuk format bold, heading, warna, dll"
                      />
                    )}
                    {block.type === 'image' && (
                      <>
                        <div style={{ borderRadius: '8px', background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80px', overflow: 'hidden', position: 'relative', marginBottom: '8px' }}>
                          {block.content ? <img src={block.content} alt="" referrerPolicy="no-referrer" style={{ width: '100%', display: 'block', maxHeight: '280px', objectFit: 'contain' }} /> : (
                            <><span style={{ fontSize: '11px', color: 'var(--mute)' }}>Tap untuk upload gambar bebas ukuran</span><input type="file" accept="image/*" onChange={e => uploadBlockImage(activePageIdx, bi, e)} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} /></>
                          )}
                        </div>
                        <input type="text" value={block.caption || ''} onChange={e => updateBlock(activePageIdx, bi, { caption: e.target.value })} placeholder="Caption (opsional)" style={inp} />
                      </>
                    )}
                    {block.type === 'video' && (
                      <>
                        <input type="url" value={block.content} onChange={e => updateBlock(activePageIdx, bi, { content: e.target.value })} placeholder="https://youtube.com/watch?v=..." style={{ ...inp, marginBottom: '8px' } as React.CSSProperties} />
                        <p style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '11px', color: 'var(--mute)', letterSpacing: '0.1em', marginBottom: '6px' }}>ATAU UPLOAD VIDEO</p>
                        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '10px', border: '2px dashed var(--line)', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', color: 'var(--mute)' }}>
                          Upload Video dari Galeri
                          <input type="file" accept="video/*" style={{ display: 'none' }} onChange={async e => { const input = e.target; const f = input.files?.[0]; if (!f) return; try { const url = await uploadToCloudinary(f); updateBlock(activePageIdx, bi, { content: url }); } catch { alert('Upload gagal!'); } finally { input.value = ''; } }} />
                        </label>
                        <input type="text" value={block.caption || ''} onChange={e => updateBlock(activePageIdx, bi, { caption: e.target.value })} placeholder="Caption (opsional)" style={{ ...inp, marginTop: '8px' } as React.CSSProperties} />
                      </>
                    )}
                  </div>
                </div>
                </React.Fragment>
              ))}

              <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
                {ALL_BLOCK_TYPES.map(type => (
                  <button key={type} type="button" onClick={() => addBlock(activePageIdx, type)}
                    style={{ padding: '7px 13px', border: '1px dashed var(--line)', borderRadius: '8px', background: 'transparent', fontSize: '11px', color: 'var(--mute)', cursor: 'pointer', fontFamily: "'Montserrat', sans-serif", fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <svg width="10" height="10" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/></svg>
                    {BLOCK_LABEL[type]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button type="submit" disabled={saving || uploadingThumb || uploadingCarousel}
            style={{ width: '100%', padding: '14px', background: saving ? '#666' : 'var(--text)', color: 'var(--bg)', border: 'none', borderRadius: '14px', fontSize: '14px', fontWeight: 700, cursor: saving ? 'wait' : 'pointer', fontFamily: "'Montserrat', sans-serif", marginTop: '4px' }}>
            {saving ? 'Menyimpan...' : mode === 'edit' ? '✓ Simpan Perubahan' : '🚀 Publikasikan Sekarang'}
          </button>

        </form>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default Admin;

import React, { useState } from 'react';
import { NewsArticle } from '../types';
import { articleText, stopSpeech, toggleSpeech, ttsSupported, useTts } from '../services/tts';

const font = "'Montserrat', sans-serif";
const base: React.CSSProperties = { border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontFamily: font, padding: 0 };

export const HeadphoneIcon: React.FC<{ size?: number }> = ({ size = 21 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 15v-3a8 8 0 0116 0v3" />
    <rect x="3.5" y="13.5" width="4.5" height="7" rx="2.2" />
    <rect x="16" y="13.5" width="4.5" height="7" rx="2.2" />
  </svg>
);
const PauseIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.5" /><rect x="14" y="5" width="4" height="14" rx="1.5" /></svg>;
const PlayIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>;
const ShareIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="18" cy="5" r="2.6" /><circle cx="6" cy="12" r="2.6" /><circle cx="18" cy="19" r="2.6" /><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4" />
  </svg>
);

// Tombol di kartu ada di dalam <Link>, jadi klik tidak boleh ikut membuka artikel.
const halt = (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); };

export const ListenIcon: React.FC<{ article: NewsArticle }> = ({ article }) => {
  const tts = useTts();
  if (!ttsSupported) return null;
  const mine = tts.id === article.id;
  const playing = mine && tts.status === 'playing';
  return (
    <button type="button" aria-label={playing ? 'Jeda' : 'Dengarkan berita'}
      onClick={e => { halt(e); toggleSpeech(article.id, articleText(article)); }}
      style={{ ...base, width: 36, height: 36, borderRadius: '50%', background: 'transparent', color: mine ? 'var(--text)' : 'var(--mute)' }}>
      {playing ? <PauseIcon /> : <HeadphoneIcon />}
    </button>
  );
};

export const ShareIconButton: React.FC<{ article: NewsArticle; size?: number; style?: React.CSSProperties }> = ({ article, size = 36, style }) => {
  const [copied, setCopied] = useState(false);
  const share = async (e: React.MouseEvent) => {
    halt(e);
    const url = `${window.location.origin}/news/${article.id}`;
    if (navigator.share) { try { await navigator.share({ title: article.title, url }); return; } catch (err: any) { if (err?.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { window.prompt('Salin link berita', url); }
  };
  return (
    <button type="button" aria-label="Bagikan" onClick={share} style={{ ...base, width: size, height: size, borderRadius: '50%', background: 'transparent', color: copied ? 'var(--text)' : 'var(--mute)', ...style }}>
      {copied ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}><path d="M5 13l4 4L19 7" /></svg> : <ShareIcon />}
    </button>
  );
};

// Gelombang suara selama dibacakan (hanya transform, ringan).
const Wave = () => (
  <span aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 3, height: 20 }}>
    <style>{`@keyframes tn-wave{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}`}</style>
    {[0, .3, .6, .15, .45, .75, .2].map((d, i) => (
      <span key={i} style={{ width: 3, height: 20, borderRadius: 3, background: 'currentColor', animation: `tn-wave .9s ease-in-out ${-d}s infinite` }} />
    ))}
  </span>
);

// Pil "Dengarkan" di halaman artikel.
export const ListenPill: React.FC<{ id: string; text: string }> = ({ id, text }) => {
  const tts = useTts();
  if (!ttsSupported) return <span style={{ flex: 1 }} />;
  const mine = tts.id === id;
  const playing = mine && tts.status === 'playing';
  const progress = mine && tts.total ? Math.round((tts.index / tts.total) * 100) : 0;
  return (
    <>
      <button type="button" onClick={() => toggleSpeech(id, text)}
        style={{ ...base, flex: 1, minWidth: 0, height: 46, gap: 8, borderRadius: 999, position: 'relative', overflow: 'hidden', background: 'var(--text)', color: 'var(--bg)', fontSize: 14, whiteSpace: 'nowrap' }}>
        {playing ? <Wave /> : mine ? <PlayIcon /> : <HeadphoneIcon size={19} />}
        {playing ? 'Jeda' : mine ? 'Lanjut' : 'Dengarkan'}
        {mine && <span style={{ position: 'absolute', left: 0, bottom: 0, height: 4, width: `${progress}%`, background: 'var(--mute)', transition: 'width .4s' }} />}
      </button>
      {mine && (
        <button type="button" aria-label="Stop" onClick={stopSpeech} style={{ ...base, width: 46, height: 46, borderRadius: '50%', background: 'var(--surface)', color: 'var(--text)' }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="3" /></svg>
        </button>
      )}
    </>
  );
};

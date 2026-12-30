// Satu pemutar suara untuk seluruh web (kartu berita + halaman artikel).
// Teks dipotong per kalimat supaya Chrome Android tidak berhenti di tengah.
// Jeda = berhenti lalu lanjut dari potongan yang sama (speechSynthesis.pause tidak jalan di Android).
import { useSyncExternalStore } from 'react';
import { NewsArticle } from '../types';
import { isDataBlock, blockToText } from '../components/DataBlocks';

export interface TtsState { id: string | null; status: 'idle' | 'playing' | 'paused'; index: number; total: number; }

export const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

let state: TtsState = { id: null, status: 'idle', index: 0, total: 0 };
let chunks: string[] = [];
let run = 0;
const subs = new Set<() => void>();
const set = (next: Partial<TtsState>) => { state = { ...state, ...next }; subs.forEach(f => f()); };

const split = (text: string): string[] => {
  const out: string[] = [];
  (text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*\s*/g) || []).forEach(sentence => {
    let rest = sentence.trim();
    while (rest.length > 180) {
      const cut = rest.lastIndexOf(' ', 180);
      const at = cut > 60 ? cut : 180;
      out.push(rest.slice(0, at)); rest = rest.slice(at).trim();
    }
    if (rest.replace(/[.!?]/g, '')) out.push(rest);
  });
  return out;
};

const speakFrom = (i: number) => {
  const mine = ++run;
  window.speechSynthesis.cancel();
  if (i >= chunks.length) { set({ id: null, status: 'idle', index: 0 }); return; }
  set({ status: 'playing', index: i });
  const u = new SpeechSynthesisUtterance(chunks[i]);
  u.lang = 'id-ID';
  const voice = window.speechSynthesis.getVoices().find(v => /^(id|in)([-_]|$)/i.test(v.lang));
  if (voice) u.voice = voice;
  u.onend = () => { if (mine === run) speakFrom(i + 1); };
  u.onerror = e => { if (mine === run && e.error !== 'canceled' && e.error !== 'interrupted') set({ id: null, status: 'idle', index: 0 }); };
  window.speechSynthesis.speak(u);
};

export const stopSpeech = () => {
  if (!ttsSupported) return;
  run++; window.speechSynthesis.cancel();
  if (state.status !== 'idle') set({ id: null, status: 'idle', index: 0 });
};

export const toggleSpeech = (id: string, text: string) => {
  if (!ttsSupported) return;
  if (state.id === id && state.status === 'playing') { run++; window.speechSynthesis.cancel(); set({ status: 'paused' }); return; }
  if (state.id === id && state.status === 'paused') { speakFrom(state.index); return; }
  chunks = split(text);
  set({ id, total: chunks.length });
  speakFrom(0);
};

export const useTts = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => state, () => state);

const strip = (html: string) => { const d = document.createElement('div'); d.innerHTML = html.replace(/<\/(p|h\d|li)>/g, '. </$1>'); return d.textContent || ''; };

export const articleText = (a: NewsArticle): string => {
  const body = a.pages
    ? a.pages.flatMap(p => p.blocks.filter(b => b.type === 'text' || isDataBlock(b.type)).map(b => b.type === 'text' ? strip(b.content) : blockToText(b))).join('. ')
    : a.contentBlocks
      ? a.contentBlocks.filter(b => b.type === 'text').map(b => strip(b.content)).join('. ')
      : strip(a.content || '');
  return `${a.title}. ${a.summary}. ${body}`;
};

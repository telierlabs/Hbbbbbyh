// Filter kategori dari halaman Profil. Kosong = semua berita.
import { useEffect, useMemo, useState } from 'react';
import { NewsArticle } from '../types';

const read = (): string[] => {
  try { const v = JSON.parse(localStorage.getItem('tn_topics') || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};

export const useTopicArticles = (articles: NewsArticle[]) => {
  const [topics, setTopics] = useState<string[]>(read);
  useEffect(() => {
    const sync = () => setTopics(read());
    window.addEventListener('topics-updated', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('topics-updated', sync); window.removeEventListener('storage', sync); };
  }, []);
  return useMemo(() => {
    if (!topics.length) return articles;
    const set = new Set(topics.map(t => t.toLowerCase()));
    return articles.filter(a => set.has(String(a.category).toLowerCase()));
  }, [articles, topics]);
};

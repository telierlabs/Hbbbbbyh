import { useEffect, useMemo, useState } from 'react';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import { NewsArticle } from '../types';

// Top Stories = berita yang terbit dalam 24 jam terakhir, urut paling banyak dibaca.
// Kalau belum ada berita baru, yang terakhir tetap tampil (24 jam sebelum berita paling baru).
export const todayKey = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);

type Stats = Record<string, { today: number; total: number }>;
let cache: { at: number; data: Promise<Stats> } | null = null;

const read = (d: any) => ({ today: d?.days?.[todayKey()] || 0, total: d?.count || 0 });

const load = (ids: string[]): Promise<Stats> => {
  if (cache && Date.now() - cache.at < 60000) return cache.data;
  const data = (async () => {
    const out: Stats = {};
    try {
      const snap = await getDocs(collection(db, 'views'));
      snap.forEach((d: any) => { out[d.id] = read(d.data()); });
    } catch {
      // aturan database tidak mengizinkan baca sekaligus: baca satu-satu untuk berita terbaru saja
      await Promise.all(ids.slice(0, 40).map(async id => {
        try { const s = await getDoc(doc(db, 'views', id)); if (s.exists()) out[id] = read(s.data()); } catch { /* lewati */ }
      }));
    }
    return out;
  })();
  cache = { at: Date.now(), data };
  return data;
};

export const useTopStories = (articles: NewsArticle[], excludeIds: string[] = [], limit = 6): NewsArticle[] => {
  const [stats, setStats] = useState<Stats>({});
  const has = articles.length > 0;
  useEffect(() => { if (has) load(articles.map(a => a.id)).then(setStats); }, [has]);
  const skip = excludeIds.join(',');
  return useMemo(() => {
    const v = (a: NewsArticle) => stats[a.id] || { today: 0, total: a.views || 0 };
    const time = (a: NewsArticle) => new Date(a.publishedAt).getTime() || 0;
    const list = articles.filter(a => a.articleType !== 'deepdive' && !skip.split(',').includes(a.id));
    const since = list.reduce((max, a) => Math.max(max, time(a)), 0) - 24 * 3600 * 1000;
    return list
      .filter(a => time(a) >= since)
      .sort((a, b) => (v(b).today - v(a).today) || (v(b).total - v(a).total))
      .slice(0, limit);
  }, [articles, stats, skip, limit]);
};

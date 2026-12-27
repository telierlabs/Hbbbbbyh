// Notifikasi di dalam web: dihitung dari berita, pengumuman admin, dan kebiasaan baca di HP ini.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { NewsArticle } from '../types';
import { auth } from './firebase';
import { fetchBookmarks } from './articleService';
import { fetchByType } from './productService';
import { dailyState } from './daily';
import { todayKey } from './topStories';
import { getTimelines } from '../timeline';

export interface Notif { id: string; group: 'Berita' | 'Cerita' | 'Akun'; title: string; at: string; link: string; unread: boolean; }

const get = (k: string): string[] => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const put = (k: string, v: string[]) => { try { localStorage.setItem(k, JSON.stringify(v.slice(-300))); } catch { /* abaikan */ } };
const EVENT = 'tn-notif';

// dipanggil tiap artikel dibuka
export const markArticleRead = (id: string) => {
  const list = get('tn_read_articles');
  if (!list.includes(id)) { put('tn_read_articles', [...list, id]); window.dispatchEvent(new Event(EVENT)); }
};

const DAY = 86400000;
const recent = (iso: string, days: number) => Date.now() - new Date(iso).getTime() < days * DAY;

export const useNotifications = (articles: NewsArticle[], path: string) => {
  const [notices, setNotices] = useState<any[]>([]);
  const [saved, setSaved] = useState<any[]>([]);
  const [tick, setTick] = useState(0);

  useEffect(() => { fetchByType('notice').then(setNotices); }, []);
  useEffect(() => onAuthStateChanged(auth, u => { fetchBookmarks(u?.uid || null).then(setSaved).catch(() => {}); }), []);
  useEffect(() => {
    const on = () => setTick(t => t + 1);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);

  const items = useMemo(() => {
    const seen = new Set(get('tn_notif_read'));
    const readArticles = new Set(get('tn_read_articles'));
    const out: Omit<Notif, 'unread'>[] = [];
    notices.forEach(n => out.push({ id: `n:${n.id}`, group: 'Akun', title: n.title, at: n.createdAt, link: n.link || '' }));
    articles.filter(a => a.articleType !== 'deepdive' && recent(a.publishedAt, 3)).slice(0, 8)
      .forEach(a => out.push({ id: `a:${a.id}`, group: 'Berita', title: a.title, at: a.publishedAt, link: `/news/${a.id}` }));
    getTimelines(articles).filter(t => t.items.length > 1 && recent(t.lastAt, 7)).slice(0, 4)
      .forEach(t => out.push({ id: `t:${t.id}:${t.items.length}`, group: 'Cerita', title: `Cerita "${t.title}" ada perkembangan baru`, at: t.lastAt, link: `/timeline/${t.id}` }));
    // lupa baca: disimpan tapi belum pernah dibuka
    saved.filter((b: any) => !readArticles.has(b.articleId || b.id)).slice(0, 3).forEach((b: any) => {
      const a = articles.find(x => x.id === (b.articleId || b.id));
      if (a) out.push({ id: `b:${a.id}`, group: 'Akun', title: `Kamu belum baca yang disimpan: ${a.title}`, at: a.publishedAt, link: `/news/${a.id}` });
    });
    if (!dailyState().done) out.push({ id: `q:${todayKey()}`, group: 'Akun', title: 'Kuis harian hari ini sudah siap', at: `${todayKey()}T00:00:00+07:00`, link: '/quiz/harian' });
    return out
      .map(n => ({ ...n, unread: !seen.has(n.id) && !(n.id.startsWith('a:') && readArticles.has(n.id.slice(2))) }))
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  }, [articles, notices, saved, tick, path]);

  const markRead = useCallback((ids: string[]) => {
    const list = get('tn_notif_read');
    put('tn_notif_read', [...list, ...ids.filter(i => !list.includes(i))]);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { items, unread: items.filter(n => n.unread).length, markRead };
};

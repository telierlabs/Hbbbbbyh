// Kuis harian: tanggal WIB, sudah dimainkan atau belum, dan beruntun.
import { todayKey } from './topStories';

const read = (): { day: string; streak: number; score: number } => {
  try { return { day: '', streak: 0, score: 0, ...JSON.parse(localStorage.getItem('tn_quiz') || '{}') }; } catch { return { day: '', streak: 0, score: 0 }; }
};
const dayBefore = (d: string) => new Date(Date.parse(d) - 86400000).toISOString().slice(0, 10);

export const dailyState = () => {
  const s = read(), today = todayKey();
  const alive = s.day === today || s.day === dayBefore(today);
  return { done: s.day === today, score: s.score, streak: alive ? s.streak : 0 };
};
export const saveDaily = (score: number) => {
  const s = dailyState();
  if (s.done) return;
  try { localStorage.setItem('tn_quiz', JSON.stringify({ day: todayKey(), streak: s.streak + 1, score })); } catch { /* abaikan */ }
};

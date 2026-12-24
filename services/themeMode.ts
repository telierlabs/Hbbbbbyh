// Tema: 'system' ikut HP, 'light' / 'dark' pilihan user (disimpan di browser).
import { useEffect, useState } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
const KEY = 'tn_theme';
const media = () => window.matchMedia('(prefers-color-scheme: dark)');

export const getMode = (): ThemeMode => {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch { return 'system'; }
};
export const resolved = (): 'light' | 'dark' => {
  const m = getMode();
  return m === 'system' ? (media().matches ? 'dark' : 'light') : m;
};
const apply = () => {
  document.documentElement.dataset.theme = resolved();
  window.dispatchEvent(new Event('tn-theme'));
};
export const setMode = (m: ThemeMode) => {
  try { localStorage.setItem(KEY, m); } catch { /* diblokir */ }
  apply();
};

export const useTheme = () => {
  const [state, setState] = useState(() => ({ mode: getMode(), theme: resolved() }));
  useEffect(() => {
    const sync = () => setState({ mode: getMode(), theme: resolved() });
    const mq = media();
    mq.addEventListener('change', apply);
    window.addEventListener('tn-theme', sync);
    apply();
    return () => { mq.removeEventListener('change', apply); window.removeEventListener('tn-theme', sync); };
  }, []);
  return state;
};

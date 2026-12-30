// Ganti halaman dengan crossfade (View Transitions) dan atur posisi scroll di dalamnya,
// supaya halaman lama tidak loncat dulu sebelum halaman baru muncul.
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigationType } from 'react-router-dom';

export const useSmoothLocation = () => {
  const location = useLocation();
  const navType = useNavigationType();
  const [shown, setShown] = useState(location);
  const prev = useRef(location);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    if ((document as any).startViewTransition) document.documentElement.classList.add('tn-vt');
  }, []);

  useEffect(() => {
    const from = prev.current;
    if (from.key === location.key && from.pathname === location.pathname) return;
    prev.current = location;
    const swap = () => {
      if (from.pathname === location.pathname) { flushSync(() => setShown(location)); return; }
      sessionStorage.setItem(`tn_y:${from.key}`, String(window.scrollY));
      flushSync(() => setShown(location));
      const y = navType === 'POP' ? Number(sessionStorage.getItem(`tn_y:${location.key}`) || 0) : 0;
      window.scrollTo(0, y);
      if (y) window.setTimeout(() => window.scrollTo(0, y), 80);
    };
    const doc = document as any;
    if (!doc.startViewTransition || from.pathname === location.pathname) { swap(); return; }
    const vt = doc.startViewTransition(swap);
    vt.ready?.catch(() => {});
    vt.finished?.catch(() => {});
  }, [location]);

  return shown;
};

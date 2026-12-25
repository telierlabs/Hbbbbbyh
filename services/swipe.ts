import { RefObject, useCallback, useEffect } from 'react';

const EASE = 'transform .28s cubic-bezier(.32,.72,0,1)';

// Geser mendatar (kiri atau kanan) untuk menutup panel samping
export function useSwipeClose(ref: RefObject<HTMLElement>, active: boolean, onClose: () => void, animateOut = false) {
  const dismiss = useCallback(() => {
    const el = ref.current;
    if (!animateOut || !el) return onClose();
    el.style.animation = 'none';
    el.style.transition = EASE;
    el.style.transform = 'translate3d(100%,0,0)';
    window.setTimeout(onClose, 260);
  }, [ref, onClose, animateOut]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !active) return;
    let x = 0, y = 0, dx = 0, mode: '' | 'x' | 'y' = '', base = '', trans = '';
    const start = (e: TouchEvent) => { x = e.touches[0].clientX; y = e.touches[0].clientY; dx = 0; mode = ''; base = el.style.transform; trans = el.style.transition; };
    const move = (e: TouchEvent) => {
      dx = e.touches[0].clientX - x;
      const dy = e.touches[0].clientY - y;
      if (!mode && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) mode = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (mode !== 'x') return;
      el.style.animation = 'none';
      el.style.transition = 'none';
      // ke kanan ikut jari; ke kiri hanya sedikit (panel sudah mentok)
      el.style.transform = `translate3d(${dx > 0 ? dx : dx * 0.15}px,0,0)`;
    };
    const end = () => {
      if (mode !== 'x') return;
      el.style.transition = trans || EASE;
      if (Math.abs(dx) > 60) dismiss();
      else el.style.transform = base || 'translate3d(0,0,0)';
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: true });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [ref, active, dismiss]);

  return dismiss;
}

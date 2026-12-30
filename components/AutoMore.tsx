import React, { useEffect, useRef } from 'react';

// Penanda di dasar daftar: begitu hampir kelihatan, item berikutnya dimuat sendiri
const AutoMore: React.FC<{ onMore: () => void }> = ({ onMore }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); onMore(); } }, { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  });
  return <div ref={ref} style={{ height: 1 }} />;
};

export default AutoMore;

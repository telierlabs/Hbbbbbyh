import React, { useEffect, useState } from 'react';

// Tombol balik ke atas, muncul setelah pembaca turun kira-kira 3 layar.
const ToTop: React.FC = () => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 2.5);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <button type="button" aria-label="Kembali ke atas" aria-hidden={!show} tabIndex={show ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      style={{ position: 'fixed', right: 16, bottom: 'calc(138px + env(safe-area-inset-bottom, 0px))', width: 46, height: 46, borderRadius: '50%', border: 'none', background: 'var(--text)', color: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 39, boxShadow: '0 6px 20px rgba(0,0,0,0.3)', opacity: show ? 1 : 0, pointerEvents: show ? 'auto' : 'none', transform: show ? 'none' : 'translateY(8px)', transition: 'opacity .2s, transform .2s' }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
    </button>
  );
};

export default ToTop;

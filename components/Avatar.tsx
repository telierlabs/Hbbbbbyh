import React from 'react';

// Foto penulis; kalau belum ada foto, pakai huruf depan nama.
const Avatar: React.FC<{ name: string; photo?: string; size?: number }> = ({ name, photo, size = 20 }) => (
  <span aria-hidden="true" style={{ width: size, height: size, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface2)', color: 'var(--text)', fontSize: Math.round(size * 0.48), textTransform: 'uppercase' }}>
    {photo ? <img src={photo} alt="" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (name || '?').charAt(0)}
  </span>
);

export default Avatar;

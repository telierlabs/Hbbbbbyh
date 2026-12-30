import React from 'react';
import BackPill from './BackPill';
import { UI } from '../theme';

// Kerangka halaman yang sama: tombol kembali, judul kecil, penjelasan.
export const card: React.CSSProperties = { background: 'var(--surface)', borderRadius: 24, padding: 18 };
export const pillStyle = (on?: boolean): React.CSSProperties => ({ fontFamily: UI.font, flexShrink: 0, height: 38, padding: '0 18px', borderRadius: 999, border: 'none', fontSize: 13, cursor: 'pointer', background: on ? 'var(--text)' : 'var(--surface)', color: on ? 'var(--bg)' : 'var(--text)' });

const Page: React.FC<{ title: string; desc?: string; width?: number; wide?: boolean; offset?: boolean; children: React.ReactNode }> = ({ title, desc, width = 640, wide, offset, children }) => (
  <div className={wide ? 'tn-wide' : undefined} style={{ maxWidth: width, margin: '0 auto', boxSizing: 'border-box', padding: `${offset ? 'calc(80px + env(safe-area-inset-top, 0px))' : '20px'} 20px 48px`, fontFamily: UI.font, color: UI.text }}>
    <div style={{ marginBottom: 14 }}><BackPill /></div>
    <h1 style={{ fontSize: 24, margin: '0 0 8px', lineHeight: 1.3 }}>{title}</h1>
    {desc && <p style={{ fontSize: 14, lineHeight: 1.6, color: UI.textDim, margin: '0 0 20px' }}>{desc}</p>}
    {children}
  </div>
);

export default Page;

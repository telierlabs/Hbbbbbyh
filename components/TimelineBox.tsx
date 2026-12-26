import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Timeline, formatClock, dayLabel } from '../timeline';
import { UI } from '../theme';

// Komponen lini masa untuk halaman detail artikel (halaman ini terang/putih).
// Di latar putih, warna teks memakai abu GELAP (#555), bukan abu muda (#aaa) yang sulit dibaca.

const F = UI.font;
const INK = 'var(--text)';
const SUB = 'var(--dim)';

// Chip kecil di atas artikel: "Bagian dari: ..., N update"
export const TimelineChip: React.FC<{ timeline: Timeline }> = ({ timeline }) => (
  <Link
    to={`/timeline/${timeline.id}`}
    style={{ fontFamily: F, display: 'inline-flex', alignItems: 'center', gap: '8px', maxWidth: '100%', fontSize: '13px', fontWeight: 500, color: INK, textDecoration: 'none', background: 'var(--surface)', borderRadius: '999px', padding: '10px 16px', margin: '14px 0 0' }}
  >
    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#00c853', flexShrink: 0 }} />
    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Bagian dari: {timeline.title}, {timeline.items.length} update</span>
  </Link>
);

// Kotak lini masa (terbaru -> awal), bisa dilipat
export const TimelineBox: React.FC<{ timeline: Timeline; currentArticleId: string }> = ({ timeline, currentArticleId }) => {
  const items = [...timeline.items].reverse(); // terbaru di atas
  const [open, setOpen] = useState(items.length <= 6);
  const lastKey = items[0].key;

  return (
    <div style={{ border: 'none', borderRadius: '24px', overflow: 'hidden', marginTop: '10px', background: 'var(--surface)', fontFamily: F }}>
      <div onClick={() => setOpen(!open)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '14px 16px', background: 'var(--surface)', cursor: 'pointer' }}>
        <div style={{ minWidth: 0 }}>
          <span style={{ fontSize: '12px', fontWeight: 600, background: INK, color: 'var(--bg)', padding: '4px 10px', borderRadius: '999px' }}>News Timeline</span>
          <p style={{ fontSize: '16px', fontWeight: 600, color: INK, margin: '10px 0 0', lineHeight: 1.4 }}>{timeline.title}</p>
          <p style={{ fontSize: '13px', fontWeight: 500, color: SUB, margin: '4px 0 0' }}>{items.length} update, terbaru di atas</p>
        </div>
        <svg width="16" height="16" fill="none" stroke={SUB} viewBox="0 0 24 24" strokeWidth={2} style={{ transform: open ? 'rotate(0)' : 'rotate(-90deg)', transition: 'transform 0.2s', flexShrink: 0 }}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
      </div>
      {open && (
        <div style={{ padding: '16px' }}>
          <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {items.map((it, idx) => {
              const current = it.articleId === currentArticleId;
              const isLast = it.key === lastKey;
              const lastRow = idx === items.length - 1;
              return (
                <li key={it.key} style={{ position: 'relative', padding: `0 0 ${lastRow ? 0 : 18}px 26px` }}>
                  {!lastRow && <span style={{ position: 'absolute', left: '5px', top: '16px', bottom: '-2px', width: '1px', background: 'var(--surface2)' }} />}
                  <span style={{ position: 'absolute', left: 0, top: '4px', width: '11px', height: '11px', borderRadius: '50%', border: `1px solid ${current ? INK : isLast ? '#00c853' : '#999'}`, background: current ? INK : isLast ? '#00c853' : '#999', boxShadow: current ? '0 0 0 4px rgba(0,0,0,0.08)' : 'none' }} />
                  <time style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: SUB, marginBottom: '3px', fontVariantNumeric: 'tabular-nums' }}>{dayLabel(it.at)}, {formatClock(it.at)}{current ? ', Anda di sini' : ''}</time>
                  {current ? (
                    <span style={{ fontSize: '15px', fontWeight: 600, color: INK, lineHeight: 1.45 }}>{it.title}</span>
                  ) : (
                    <Link to={`/news/${it.articleId}`} style={{ fontSize: '15px', fontWeight: 500, color: 'var(--dim)', lineHeight: 1.45, textDecoration: 'none' }}>{it.title}</Link>
                  )}
                </li>
              );
            })}
          </ol>
          <Link to={`/timeline/${timeline.id}`} style={{ display: 'inline-block', marginTop: '16px', fontSize: '13px', color: 'var(--bg)', background: INK, borderRadius: '999px', padding: '10px 18px', textDecoration: 'none' }}>Lihat lini masa penuh</Link>
        </div>
      )}
    </div>
  );
};

// Tombol "Update sebelumnya / berikutnya"
export const TimelineNav: React.FC<{ timeline: Timeline; currentArticleId: string }> = ({ timeline, currentArticleId }) => {
  const { items } = timeline;
  const pos = items.findIndex(i => i.articleId === currentArticleId);
  if (pos < 0 || items.length < 2) return null;
  const prev = items[pos - 1];
  const next = items[pos + 1];

  const cell = (it: typeof prev | undefined, label: string, align: 'left' | 'right') => (
    it ? (
      <Link to={`/news/${it.articleId}`} style={{ fontFamily: F, textDecoration: 'none', background: 'var(--surface)', borderRadius: '20px', padding: '14px', display: 'block', minWidth: 0, textAlign: align }}>
        <span style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: SUB, marginBottom: '6px' }}>{label}</span>
        <span style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: '14px', fontWeight: 600, color: INK, lineHeight: 1.4 }}>{it.title}</span>
      </Link>
    ) : <div />
  );

  return (
    <div style={{ marginTop: '28px', fontFamily: F }}>
      <p style={{ fontSize: '14px', fontWeight: 600, color: SUB, margin: '0 0 10px' }}>Lanjut di lini masa</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        {cell(prev, 'Update sebelumnya', 'left')}
        {cell(next, 'Update berikutnya', 'right')}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Page, { card, pillStyle } from '../components/Page';
import { Notif } from '../services/notifications';
import { UI } from '../theme';

const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 60) return m < 1 ? 'Baru saja' : `${m} menit lalu`;
  if (m < 1440) return `${Math.floor(m / 60)} jam lalu`;
  return `${Math.floor(m / 1440)} hari lalu`;
};
const TABS = ['Semua', 'Berita', 'Cerita', 'Akun'] as const;

const Notifications: React.FC<{ items: Notif[]; markRead: (ids: string[]) => void }> = ({ items, markRead }) => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Semua');
  const list = items.filter(n => tab === 'Semua' || n.group === tab);
  const open = (n: Notif) => {
    markRead([n.id]);
    if (n.link.startsWith('/')) navigate(n.link);
    else if (/^https?:\/\//i.test(n.link)) window.open(n.link, '_blank', 'noopener,noreferrer');
  };

  return (
    <Page title="Notifikasi" desc="Berita baru, cerita yang berlanjut, dan pengingat baca.">
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 12 }}>
        {TABS.map(t => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} style={pillStyle(tab === t)}>{t}</button>)}
      </div>
      {items.some(n => n.unread) && (
        <button type="button" onClick={() => markRead(items.map(n => n.id))} style={{ fontFamily: UI.font, background: 'none', border: 'none', color: UI.textDim, fontSize: 13, padding: '6px 0 12px', cursor: 'pointer' }}>Tandai semua sudah dibaca</button>
      )}
      {list.length === 0 && <p style={{ ...card, textAlign: 'center', fontSize: 14, color: UI.textMute, margin: 0 }}>Belum ada notifikasi.</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {list.map(n => (
          <button key={n.id} type="button" onClick={() => open(n)} style={{ ...card, padding: '14px 18px', border: 'none', textAlign: 'left', cursor: 'pointer', fontFamily: UI.font, color: UI.text, opacity: n.unread ? 1 : 0.62 }}>
            <span style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12, color: UI.textMute, marginBottom: 6 }}>
              <span>{n.group}, {ago(n.at)}</span>
              {n.unread && <span style={{ padding: '2px 10px', borderRadius: 999, background: 'var(--text)', color: 'var(--bg)', fontSize: 11 }}>Baru</span>}
            </span>
            <span style={{ display: 'block', fontSize: 14, lineHeight: 1.5 }}>{n.title}</span>
          </button>
        ))}
      </div>
    </Page>
  );
};

export default Notifications;

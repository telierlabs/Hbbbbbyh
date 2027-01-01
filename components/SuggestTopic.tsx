import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useMe } from '../services/userService';
import { UI } from '../theme';

// Khusus Elite: usulkan topik Deep Dive. Aturan Firestore menolak akun non-Elite.
const btn: React.CSSProperties = { fontFamily: UI.font, border: 'none', borderRadius: 999, minHeight: 44, padding: '0 20px', fontSize: 14, cursor: 'pointer', background: 'var(--text)', color: 'var(--bg)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' };

const SuggestTopic: React.FC = () => {
  const me = useMe();
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me || !text.trim()) return;
    try {
      await addDoc(collection(db, 'suggestions'), { uid: me.uid, name: me.name, text: text.trim().slice(0, 500), createdAt: new Date().toISOString() });
      setText(''); setMsg('Usulan terkirim ke redaksi.');
    } catch { setMsg('Gagal mengirim. Coba lagi.'); }
  };
  return (
    <div style={{ fontFamily: UI.font, background: 'var(--surface)', borderRadius: 24, padding: 18, margin: '0 0 24px' }}>
      <h2 style={{ fontSize: 16, margin: '0 0 6px', color: 'var(--text)' }}>Usulkan topik Deep Dive</h2>
      {me?.plan === 'elite' ? (
        <form onSubmit={send} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <textarea value={text} onChange={e => setText(e.target.value)} maxLength={500} required aria-label="Usulan topik" placeholder="Isu apa yang mau dikupas?" style={{ minHeight: 80, padding: '12px 16px', border: 'none', outline: 'none', borderRadius: 20, background: 'var(--surface2)', color: 'var(--text)', fontSize: 14, fontFamily: UI.font, resize: 'vertical' }} />
          <button type="submit" style={btn}>Kirim usulan</button>
          {msg && <p role="status" style={{ margin: 0, fontSize: 13, color: 'var(--text)' }}>{msg}</p>}
        </form>
      ) : (
        <>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--dim)', margin: '0 0 12px' }}>Khusus pelanggan Elite.</p>
          <Link to="/subscribe" style={btn}>Lihat paket</Link>
        </>
      )}
    </div>
  );
};

export default SuggestTopic;

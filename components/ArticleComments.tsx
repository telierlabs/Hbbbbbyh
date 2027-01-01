import React, { useState, useEffect } from 'react';
import {
  collection, addDoc, deleteDoc, query, where,
  orderBy, onSnapshot, serverTimestamp, Timestamp, doc
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { db, auth } from '../services/firebase';
import { useMe } from '../services/userService';
import { useAuthorProfile } from '../services/author';
import Avatar from './Avatar';

interface Comment {
  id: string;
  articleId: string;
  name: string;
  text: string;
  createdAt: Timestamp | null;
  uid: string | null;
  isAnon: boolean;
  photo?: string;
  plan?: string;
  role?: string;
}

interface ArticleCommentsProps {
  articleId: string;
}

// Halaman artikel berlatar PUTIH: teks pakai abu GELAP supaya terbaca (bukan #bbb / #ccc)
const F = "'Montserrat', sans-serif";
const INK = 'var(--text)';
const SUB = 'var(--dim)';
const FAINT = 'var(--mute)';

const getRelativeTime = (ts: Timestamp | null): string => {
  if (!ts) return 'baru saja';
  const diff = Date.now() - ts.toMillis();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (mins < 1) return 'baru saja';
  if (mins < 60) return `${mins} menit lalu`;
  if (hours < 24) return `${hours} jam lalu`;
  if (days === 1) return 'Kemarin';
  return `${days} hari lalu`;
};

const ArticleComments: React.FC<ArticleCommentsProps> = ({ articleId }) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const me = useMe();
  const writer = useAuthorProfile();
  const isLoggedIn = !!me;
  // hanya untuk tampilan; yang menjaga tetap aturan Firestore
  const isAdminUser = !!auth.currentUser && localStorage.getItem('tn_admin_uid') === auth.currentUser.uid;
  const [failed, setFailed] = useState('');

  useEffect(() => {
    const q = query(
      collection(db, 'comments'),
      where('articleId', '==', articleId),
      orderBy('createdAt', 'asc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setComments(snap.docs.map(d => ({ id: d.id, ...d.data() } as Comment)));
    });
    return () => unsub();
  }, [articleId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true); setFailed('');
    try {
      // Tamu selalu "Anonim". Aturan Firestore menolak nama, foto, atau badge palsu.
      await addDoc(collection(db, 'comments'), {
        articleId,
        text: text.trim(),
        createdAt: serverTimestamp(),
        uid: me ? me.uid : null,
        isAnon: !me,
        name: me ? me.name.slice(0, 50) : 'Anonim',
        ...(me?.photo?.startsWith('https://') ? { photo: me.photo } : {}),
        ...(me?.plan === 'pro' || me?.plan === 'elite' ? { plan: me.plan } : {}),
        ...(me && isAdminUser ? { role: 'penulis' } : {}),
      });
      setText('');
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 3000);
    } catch (err) {
      console.error('Gagal kirim komentar:', err);
      setFailed('Komentar gagal dikirim. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!window.confirm('Hapus komentar ini?')) return;
    setDeletingId(commentId);
    try {
      await deleteDoc(doc(db, 'comments', commentId));
    } catch (err) {
      console.error('Gagal hapus:', err);
      alert('Gagal menghapus komentar.');
    } finally {
      setDeletingId(null);
    }
  };

  const canDelete = (c: Comment) => isAdminUser || (!!me && c.uid === me.uid);
  const shownAs = (c: Comment) => {
    if (c.isAnon) return { name: 'Anonim', photo: '', badge: '' };
    if (c.role === 'penulis') return { name: writer?.name || c.name, photo: writer?.photo || c.photo || '', badge: 'Penulis' };
    return { name: c.name, photo: c.photo || '', badge: c.plan === 'elite' ? 'Elite' : c.plan === 'pro' ? 'Pro' : '' };
  };

  return (
    <div style={{ marginTop: '40px', fontFamily: F }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
        <span style={{ fontSize: '18px', fontWeight: 600, color: INK }}>Diskusi</span>
        {comments.length > 0 && (
          <span style={{ fontSize: '13px', fontWeight: 600, color: SUB, background: 'var(--surface)', padding: '2px 10px', borderRadius: '20px', fontVariantNumeric: 'tabular-nums' }}>{comments.length}</span>
        )}
      </div>

      {comments.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '24px 0', marginBottom: '24px' }}>
          <p style={{ fontSize: '16px', fontWeight: 600, color: SUB, margin: 0 }}>Belum ada komentar</p>
          <p style={{ fontSize: '14px', color: FAINT, marginTop: '6px' }}>Jadilah yang pertama berdiskusi</p>
        </div>
      ) : (
        <div style={{ marginBottom: '28px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {comments.map((c) => { const who = shownAs(c); return (
            <div key={c.id} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <Avatar name={who.name} photo={who.photo} size={38} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minWidth: 0 }}>
                    <span style={{ fontSize: '15px', fontWeight: 600, color: INK }}>{who.name}</span>
                    {who.badge && <span style={{ fontSize: '11px', padding: '2px 9px', borderRadius: '999px', background: who.badge === 'Elite' ? 'linear-gradient(120deg,#f5d77a,#c99a2e)' : who.badge === 'Pro' ? 'var(--surface2)' : 'var(--text)', color: who.badge === 'Elite' ? '#1c1400' : who.badge === 'Pro' ? 'var(--text)' : 'var(--bg)' }}>{who.badge}</span>}
                    <span style={{ fontSize: '13px', fontWeight: 500, color: FAINT }}>{getRelativeTime(c.createdAt)}</span>
                  </div>
                  {canDelete(c) && (
                    <button onClick={() => handleDelete(c.id)} disabled={deletingId === c.id}
                      style={{ minHeight: '32px', padding: '0 12px', border: '1px solid #ffd6d6', background: 'var(--surface)', color: '#d62f2f', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', fontFamily: F, opacity: deletingId === c.id ? 0.5 : 1, flexShrink: 0 }}>
                      {deletingId === c.id ? '...' : 'Hapus'}
                    </button>
                  )}
                </div>
                <div style={{ background: 'var(--surface)', borderRadius: '0 12px 12px 12px', padding: '12px 14px' }}>
                  <p style={{ fontSize: '15px', color: 'var(--text)', lineHeight: 1.6, margin: 0, overflowWrap: 'anywhere' }}>{c.text}</p>
                </div>
              </div>
            </div>
          ); })}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ background: 'var(--surface)', borderRadius: '16px', padding: '16px', border: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', color: SUB, marginBottom: '12px' }}>
            <Avatar name={me?.name || 'Anonim'} photo={me?.photo} size={28} />
            <span>{isLoggedIn ? <>Sebagai <span style={{ color: INK }}>{me!.name}</span></> : 'Komentar sebagai Anonim'}</span>
          </div>
          {failed && <p role="alert" style={{ margin: '0 0 8px', fontSize: '13px', color: '#d62f2f' }}>{failed}</p>}
          <textarea value={text} onChange={e => setText(e.target.value)}
            placeholder="Tulis komentar atau pertanyaan..." maxLength={500} rows={3}
            style={{ width: '100%', background: 'transparent', border: 'none', resize: 'none', fontSize: '16px', color: 'var(--text)', outline: 'none', fontFamily: F, lineHeight: 1.6 }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: 500, color: FAINT, fontVariantNumeric: 'tabular-nums' }}>{text.length}/500</span>
            <button type="submit" disabled={loading || !text.trim()}
              style={{ minHeight: '44px', padding: '0 22px', borderRadius: '22px', background: text.trim() ? 'var(--text)' : 'var(--surface2)', color: text.trim() ? 'var(--bg)' : 'var(--mute)', border: 'none', cursor: text.trim() ? 'pointer' : 'default', fontSize: '15px', fontWeight: 600, fontFamily: F, transition: 'all 0.2s' }}>
              {loading ? 'Mengirim...' : submitted ? '✓ Terkirim' : 'Kirim'}
            </button>
          </div>
        </div>
        {!isLoggedIn && (
          <p style={{ fontSize: '13px', fontWeight: 500, color: FAINT, marginTop: '10px', textAlign: 'center' }}>
            Komentar anonim diperbolehkan, Jaga kesopanan
          </p>
        )}
      </form>
    </div>
  );
};

export default ArticleComments;

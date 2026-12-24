import React, { useState, useEffect } from 'react';
import {
  collection, addDoc, deleteDoc, query, where,
  orderBy, onSnapshot, serverTimestamp, Timestamp, doc
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { db, auth } from '../services/firebase';

interface Comment {
  id: string;
  articleId: string;
  name: string;
  text: string;
  createdAt: Timestamp | null;
  uid: string | null;
  isAnon: boolean;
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
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUid, setCurrentUid] = useState<string | null>(null);
  const [userDisplayName, setUserDisplayName] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [myCommentIds, setMyCommentIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('tn_my_comments') || '[]'); } catch { return []; }
  });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        setIsLoggedIn(true);
        setCurrentUid(user.uid);
        setUserDisplayName(user.displayName || user.email?.split('@')[0] || 'User');
      } else {
        setIsLoggedIn(false);
        setCurrentUid(null);
        setUserDisplayName(null);
      }
    });
    return () => unsub();
  }, []);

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

  const saveMyComment = (commentId: string) => {
    const updated = [...myCommentIds, commentId];
    setMyCommentIds(updated);
    localStorage.setItem('tn_my_comments', JSON.stringify(updated));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    try {
      const docRef = await addDoc(collection(db, 'comments'), {
        articleId,
        name: isLoggedIn ? userDisplayName : (name.trim() || 'Anonim'),
        text: text.trim(),
        createdAt: serverTimestamp(),
        uid: isLoggedIn ? auth.currentUser?.uid : null,
        isAnon: !isLoggedIn,
      });
      saveMyComment(docRef.id);
      setText(''); setName('');
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 3000);
    } catch (err) {
      console.error('Gagal kirim komentar:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!window.confirm('Hapus komentar ini?')) return;
    setDeletingId(commentId);
    try {
      await deleteDoc(doc(db, 'comments', commentId));
      // Hapus juga dari localStorage
      const updated = myCommentIds.filter(id => id !== commentId);
      setMyCommentIds(updated);
      localStorage.setItem('tn_my_comments', JSON.stringify(updated));
    } catch (err) {
      console.error('Gagal hapus:', err);
      alert('Gagal menghapus komentar.');
    } finally {
      setDeletingId(null);
    }
  };

  const canDelete = (c: Comment) => {
    if (myCommentIds.includes(c.id)) return true;
    if (currentUid && c.uid === currentUid) return true;
    return false;
  };

  return (
    <div style={{ marginTop: '40px', paddingTop: '32px', borderTop: '1px solid var(--line)', fontFamily: F }}>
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
          {comments.map((c) => (
            <div key={c.id} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'var(--surface2)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '15px', fontWeight: 600, color: SUB }}>
                {c.name?.charAt(0).toUpperCase() || '?'}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minWidth: 0 }}>
                    <span style={{ fontSize: '15px', fontWeight: 600, color: INK }}>{c.name || 'Anonim'}</span>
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
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ background: 'var(--surface)', borderRadius: '16px', padding: '16px', border: '1px solid var(--line)' }}>
          {!isLoggedIn && (
            <input type="text" value={name} onChange={e => setName(e.target.value)}
              placeholder="Nama kamu (opsional)" maxLength={40}
              style={{ width: '100%', background: 'transparent', border: 'none', borderBottom: '1px solid var(--line)', padding: '0 0 10px', marginBottom: '12px', fontSize: '16px', color: 'var(--text)', outline: 'none', fontFamily: F }} />
          )}
          {isLoggedIn && (
            <div style={{ fontSize: '14px', fontWeight: 500, color: SUB, marginBottom: '10px' }}>
              Sebagai <span style={{ color: INK, fontWeight: 600 }}>{userDisplayName}</span>
            </div>
          )}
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
            Komentar anonim diperbolehkan · Jaga kesopanan
          </p>
        )}
      </form>
    </div>
  );
};

export default ArticleComments;

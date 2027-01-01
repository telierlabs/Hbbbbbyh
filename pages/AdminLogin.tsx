import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { GoogleAuthProvider, OAuthProvider, onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth } from '../services/firebase';

const KEY = 'admin_secret_code'; // isinya tiket sesi dari server, bukan PIN

const call = async (body: object, user?: User | null) => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (user) headers.Authorization = `Bearer ${await user.getIdToken()}`;
  const res = await fetch('/api/admin', { method: 'POST', headers, body: JSON.stringify(body) });
  return { status: res.status, data: await res.json().catch(() => ({})) };
};

const box: React.CSSProperties = { maxWidth: '380px', margin: '0 auto', padding: '120px 20px', display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'center', color: 'var(--text)' };
const btn: React.CSSProperties = { border: 'none', borderRadius: '999px', minHeight: '50px', fontSize: '15px', cursor: 'pointer', background: 'var(--surface)', color: 'var(--text)' };
const solid: React.CSSProperties = { ...btn, background: 'var(--text)', color: 'var(--bg)' };
const home = () => window.location.replace('/');

// Halaman admin: alamatnya dicek ke server, lalu akun Google admin, lalu PIN.
const AdminGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const slug = decodeURIComponent(useLocation().pathname.slice(1));
  const [gate, setGate] = useState<'cek' | 'ok' | 'setup' | 'error'>('cek');
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [open, setOpen] = useState<boolean | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    call({ action: 'gate', slug }).then(({ status, data }) => {
      if (status !== 200) setGate('error');
      else if (data.ok) setGate('ok');
      else if (data.setup) setGate('setup');
      else home();
    }).catch(() => setGate('error'));
  }, [slug]);

  useEffect(() => onAuthStateChanged(auth, u => setUser(u)), []);

  useEffect(() => {
    if (gate !== 'ok' || user === undefined) return;
    const session = localStorage.getItem(KEY);
    if (!user || !session) { setOpen(false); return; }
    setOpen(null);
    call({ action: 'check', session }, user).then(({ data }) => setOpen(!!data.ok)).catch(() => setOpen(false));
  }, [gate, user]);

  const login = async (provider: GoogleAuthProvider | OAuthProvider) => {
    setError('');
    try { await signInWithPopup(auth, provider); } catch { setError('Login gagal.'); }
  };
  const google = () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); login(p); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const { data } = await call({ action: 'login', pin }, user);
      if (data.session) { localStorage.setItem(KEY, data.session); localStorage.setItem('tn_admin_uid', user!.uid); setPin(''); setOpen(true); }
      else setError(data.error || 'Gagal masuk.');
    } catch { setError('Server tidak bisa dihubungi.'); }
    finally { setBusy(false); }
  };

  if (gate === 'error') return <div style={box}>Server admin tidak bisa dihubungi. Muat ulang halaman.</div>;
  if (gate === 'setup') return <div style={box}>Admin belum disetel. Isi ADMIN_PATH, ADMIN_PIN, dan ADMIN_EMAIL di Vercel, lalu Redeploy.</div>;
  if (gate === 'cek' || open === null) return <div style={box}>Memeriksa...</div>;
  if (open && user) return <>{children}</>;

  return (
    <div style={box}>
      <h1 style={{ fontSize: '22px', margin: '0 0 8px' }}>Masuk Admin</h1>
      {!user ? (
        <>
          <button type="button" style={solid} onClick={google}>Masuk dengan Google</button>
          <button type="button" style={btn} onClick={() => login(new OAuthProvider('apple.com'))}>Masuk dengan Apple</button>
        </>
      ) : (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--mute)', wordBreak: 'break-all' }}>{user.email}</p>
          <input type="password" autoComplete="current-password" aria-label="PIN admin" placeholder="PIN admin" value={pin} onChange={e => setPin(e.target.value)} required style={{ width: '100%', boxSizing: 'border-box', padding: '14px 20px', textAlign: 'center', border: 'none', outline: 'none' }} />
          <button type="submit" disabled={busy} style={solid}>{busy ? 'Memeriksa...' : 'Masuk'}</button>
          <button type="button" style={btn} onClick={() => { localStorage.removeItem(KEY); signOut(auth); }}>Ganti akun</button>
        </form>
      )}
      {error && <p role="alert" style={{ margin: 0, fontSize: '13px', color: '#ff6b6b' }}>{error}</p>}
    </div>
  );
};

export default AdminGate;

import React, { useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import { saveProduct } from '../services/productService';
import { DEFAULT_AUTHOR, setAuthorProfile, useAuthorProfile } from '../services/author';
import Avatar from './Avatar';

const btn: React.CSSProperties = { border: 'none', borderRadius: '999px', minHeight: '44px', padding: '0 18px', fontSize: '14px', cursor: 'pointer', background: 'var(--surface2)', color: 'var(--text)' };
const box: React.CSSProperties = { background: 'var(--surface)', borderRadius: '24px', padding: '20px', marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '12px' };

const AdminProfile: React.FC<{ onUpload: (file: File) => Promise<string> }> = ({ onUpload }) => {
  const saved = useAuthorProfile();
  const [name, setName] = useState(DEFAULT_AUTHOR);
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { if (saved) { setName(saved.name || DEFAULT_AUTHOR); setPhoto(saved.photo); } }, [saved]);

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    setBusy(true); setMsg('');
    // potong persegi, fokus ke wajah
    try { setPhoto((await onUpload(f)).replace('/upload/', '/upload/c_fill,g_face,w_320,h_320,q_auto/')); }
    catch { setMsg('Upload foto gagal.'); }
    finally { setBusy(false); e.target.value = ''; }
  };

  const save = async () => {
    if (!name.trim()) return setMsg('Nama belum diisi.');
    setBusy(true); setMsg('');
    const aliases = Array.from(new Set([...(saved?.aliases || []), saved?.name || DEFAULT_AUTHOR])).filter(x => x && x !== name.trim());
    const data = { name: name.trim(), photo, aliases };
    try {
      await saveProduct({ type: 'author', ...data, createdAt: new Date().toISOString() } as any, saved?.id);
      setAuthorProfile({ id: saved?.id, ...data });
      setMsg('Tersimpan. Nama dan foto tampil di berita lu.');
      if (!saved?.id) window.setTimeout(() => window.location.reload(), 900);
    } catch (e: any) { setMsg(e?.code === 'permission-denied' ? 'Ditolak: pasang dulu aturan Firestore yang baru.' : 'Gagal menyimpan.'); }
    finally { setBusy(false); }
  };

  const logout = async () => { localStorage.removeItem('admin_secret_code'); await signOut(auth); };

  return (
    <div>
      <div style={box}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <Avatar name={name} photo={photo} size={96} />
          <div style={{ display: 'flex', gap: '8px' }}>
            <label style={{ ...btn, display: 'flex', alignItems: 'center' }}>{busy ? 'Tunggu...' : 'Ganti foto'}<input type="file" accept="image/*" hidden onChange={upload} disabled={busy} /></label>
            {photo && <button type="button" style={btn} onClick={() => setPhoto('')}>Hapus foto</button>}
          </div>
        </div>
        <label style={{ fontSize: '13px', color: 'var(--mute)' }}>Nama penulis
          <input value={name} maxLength={50} onChange={e => setName(e.target.value)} style={{ width: '100%', boxSizing: 'border-box', marginTop: '6px', padding: '12px 18px', border: 'none', outline: 'none' }} />
        </label>
        <button type="button" disabled={busy} onClick={save} style={{ ...btn, background: 'var(--text)', color: 'var(--bg)' }}>Simpan profil</button>
        {msg && <p role="status" style={{ margin: 0, fontSize: '13px', color: 'var(--text)', textAlign: 'center' }}>{msg}</p>}
      </div>
      <div style={box}>
        <p style={{ margin: 0, fontSize: '13px', color: 'var(--mute)', wordBreak: 'break-all' }}>Masuk sebagai {auth.currentUser?.email}</p>
        <button type="button" style={btn} onClick={logout}>Ganti akun / Keluar</button>
      </div>
    </div>
  );
};

export default AdminProfile;

import { goBack } from '../services/nav';
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import { fetchBookmarks } from '../services/articleService';
import { setMode, useTheme, ThemeMode } from '../services/themeMode';
import { defaultName, saveMe, uploadAvatar, useMe } from '../services/userService';

type Props = {
  user?: { name: string; email: string; photo?: string };
  stats?: { read: number; saved: number; comments: number };
  onBack?: () => void;
  onUpgrade?: () => void;
  onHelp?: () => void;
  onLogout?: () => void;
};

// Simpan pengaturan di browser (ganti dengan API kalau sudah ada backend)
function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* penyimpanan penuh atau diblokir */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

const paths = {
  back: 'M19 12H5M11 6l-6 6 6 6',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3 3 0 100 6 3 3 0 000-6',
  pen: 'M4 20l4-1L19 8l-3-3L5 16z',
  bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4',
  mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
  help: 'M12 3a9 9 0 100 18 9 9 0 000-18M9.5 9.5a2.5 2.5 0 115 .5c-1 1-2.5 1.5-2.5 3M12 17v.1',
  next: 'M9 6l6 6-6 6',
  out: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
};

const Icon = ({ name }: { name: keyof typeof paths }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
);

const css = `
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@500;700&display=swap');
.pf{min-height:100vh;background:var(--bg);color:var(--text);font-family:Montserrat,system-ui,sans-serif}
.pf *{box-sizing:border-box}
.pf-wrap{max-width:480px;margin:0 auto}
.pf button,.pf input{font:inherit;color:inherit}
.pf button{cursor:pointer;background:none;border:0;padding:0}
.pf :focus-visible{outline:2px solid var(--text);outline-offset:2px}
.pf-head{background:var(--bg);padding:12px 20px 8px}
.pf-top{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;text-align:center}
.pf-top h1{font-size:15px;margin:0}
.pf .pf-icon{width:44px;height:44px;display:grid;place-items:center;flex:none}
.pf-user{display:flex;gap:18px;align-items:center;margin-top:18px}
.pf-avatar{position:relative;flex:none;width:80px;height:80px}
.pf-avatar>div{width:80px;height:80px;border-radius:50%;background:var(--surface);border:1px solid var(--line);display:grid;place-items:center;font-size:28px;font-weight:500;overflow:hidden}
.pf-avatar img{width:100%;height:100%;object-fit:cover}
.pf .pf-cam{position:absolute;right:-10px;bottom:-8px;width:44px;height:44px;border-radius:50%;background:var(--text);color:var(--bg);display:grid;place-items:center;border:3px solid var(--bg)}
.pf-id{min-width:0;flex:1}
.pf-name{display:flex;align-items:center;gap:4px}
.pf-name h2{margin:0;font-size:20px;overflow-wrap:anywhere}
.pf-name input{width:100%;min-width:0;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px;font-size:15px}
.pf-reset{display:flex;gap:8px;margin-top:18px}
.pf .pf-reset button{height:40px;padding:0 16px;border-radius:999px;background:var(--surface);font-size:13px}
.pf-email{font-size:13px;color:var(--mute);overflow-wrap:anywhere}
.pf-sheet{margin-top:0;background:var(--bg);border-radius:28px 28px 0 0;padding:18px 20px 32px;display:flex;flex-direction:column;gap:20px}
.pf-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.pf-stats div{background:var(--surface);border-radius:14px;padding:14px 4px;text-align:center;font-size:13px;color:var(--mute)}
.pf-stats b{display:block;font-size:20px;color:var(--text)}
.pf-plan{display:flex;align-items:center;gap:12px;padding:16px;border-radius:16px;background:var(--surface);border:1px solid var(--line)}
.pf-plan div{flex:1}
.pf-plan strong{display:block;font-size:15px}
.pf-plan span,.pf-row small,.pf-hint{font-size:13px;color:var(--mute)}
.pf .pf-up{background:var(--text);color:var(--bg);font-weight:500;border-radius:12px;height:44px;padding:0 18px}
.pf .pf-row{display:flex;align-items:center;gap:14px;width:100%;min-height:68px;text-align:left}
.pf-row>span:nth-child(2){flex:1}
.pf-row b{display:block;font-size:15px}
.pf-badge{width:42px;height:42px;border-radius:12px;background:var(--surface);border:1px solid var(--line);display:grid;place-items:center}
.pf-switch{width:48px;height:28px;border-radius:14px;background:var(--surface2);padding:3px;display:flex;flex:none}
.pf-switch i{width:22px;height:22px;border-radius:50%;background:#fff}
.pf-switch.on{background:var(--text);justify-content:flex-end}
.pf-switch.on i{background:var(--bg)}
.pf h3{font-size:15px;margin:0 0 4px}
.pf-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.pf .pf-chips button{height:44px;padding:0 16px;border-radius:12px;border:1px solid var(--line);font-size:13px;font-weight:600}
.pf .pf-chips button[aria-pressed=true]{background:var(--text);color:var(--bg);border-color:var(--text)}
.pf .pf-out{height:50px;border-radius:14px;background:transparent;border:1px solid #d9534f;color:#d9534f;font-weight:500;display:flex;gap:8px;align-items:center;justify-content:center}
.pf{width:100vw;margin-left:calc(50% - 50vw);overflow-x:hidden;line-height:1.5;-webkit-font-smoothing:antialiased}
.pf,.pf *{font-family:'Montserrat',system-ui,sans-serif!important;letter-spacing:0}
.pf{font-weight:500;font-size:15px}
.pf h1,.pf h2,.pf h3,.pf b,.pf strong{font-weight:500;line-height:1.4}
.pf-row small{display:block;margin-top:2px}
.pf .pf-up,.pf .pf-out,.pf .pf-chips button{border-radius:999px}
.pf-stats div{border-radius:24px}
.pf-plan{border-radius:999px;padding-left:24px;border:0}
.pf-badge{border:0}
.pf-theme{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;border-radius:999px;background:var(--surface)}
.pf .pf-theme button{height:44px;border-radius:999px;font-size:14px}
.pf .pf-theme button[aria-pressed=true]{background:var(--text);color:var(--bg)}
`;

// value = nama kategori di data berita, label = yang ditampilkan
const TOPICS: [string, string][] = [
  ['Technology', 'Teknologi'], ['Geopolitics', 'Geopolitik'], ['Politics', 'Politik'], ['Science', 'Sains'],
  ['Business', 'Bisnis'], ['Markets', 'Market'], ['Artificial Intelligence', 'Artificial Intelligence'], ['Wealth', 'Wealth'],
];

export default function Profile(props: Props) {
  const [account, setAccount] = useState<{ uid: string; name: string; email: string; photo?: string } | null | undefined>(undefined);
  const [saved, setSaved] = useState(0);
  useEffect(() => onAuthStateChanged(auth, (u) => {
    setAccount(u ? { uid: u.uid, name: u.displayName || u.email?.split('@')[0] || 'Pengguna', email: u.email || '', photo: u.photoURL || undefined } : null);
    fetchBookmarks(u?.uid || null).then((b) => setSaved(b.length)).catch(() => setSaved(0));
  }), []);
  if (account === undefined) return <div style={{ minHeight: '100vh', background: 'var(--bg)' }} />;
  return <ProfileView key={account?.uid || 'tamu'} {...props} user={account || { name: 'Tamu', email: '' }} guest={!account} stats={{ read: 0, saved, comments: 0 }} />;
}

function ProfileView({
  user = { name: 'Tamu', email: '' },
  stats = { read: 0, saved: 0, comments: 0 },
  guest,
  onBack,
  onUpgrade,
  onHelp,
  onLogout,
}: Props & { guest?: boolean }) {
  const navigate = useNavigate();
  const { mode } = useTheme();
  // Login: nama dan foto disimpan di akun (ikut tampil di komentar). Tamu: hanya di HP ini.
  const me = useMe();
  const [localName, setLocalName] = useStored(`pf-name:${user.email}`, user.name);
  const [localPhoto, setLocalPhoto] = useStored(`pf-photo:${user.email}`, user.photo ?? '');
  const name = guest ? localName : me?.name || user.name;
  const photo = guest ? localPhoto : me?.photo ?? user.photo ?? '';
  const baseName = !guest && auth.currentUser ? defaultName({ ...auth.currentUser, displayName: auth.currentUser.providerData[0]?.displayName || null } as any) : user.name;
  const saveFail = () => window.alert('Gagal menyimpan. Coba lagi.');
  const setName = (v: string) => { if (guest) setLocalName(v); else saveMe({ name: v.slice(0, 40) }).catch(saveFail); };
  const setPhoto = (v: string) => { if (guest) setLocalPhoto(v); else saveMe({ photo: v }).catch(saveFail); };
  const [breaking, setBreaking] = useStored(`pf-breaking:${user.email}`, false);
  const [newsletter, setNewsletter] = useStored(`pf-news:${user.email}`, false);
  const [picked, setPicked] = useStored<string[]>('tn_topics', []);
  const [filterOpen, setFilterOpen] = useState(false);
  useEffect(() => { window.dispatchEvent(new Event('topics-updated')); }, [picked]);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const fileRef = useRef<HTMLInputElement>(null);

  const saveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.trim()) setName(draft.trim());
    setEditing(false);
  };

  const pickPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => { // dikecilkan supaya muat disimpan di HP
        const side = Math.min(img.width, img.height);
        const c = document.createElement('canvas'); c.width = c.height = 256;
        c.getContext('2d')?.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
        if (guest) setPhoto(c.toDataURL('image/jpeg', 0.85));
        else c.toBlob(blob => { if (blob) uploadAvatar(blob).then(setPhoto).catch(saveFail); }, 'image/jpeg', 0.85);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleCategory = (c: string) =>
    setPicked(picked.includes(c) ? picked.filter((x) => x !== c) : [...picked, c]);

  const settings = [
    { icon: 'bell' as const, title: 'Breaking News', desc: 'Notifikasi berita penting', on: breaking, set: setBreaking },
    { icon: 'mail' as const, title: 'Newsletter Harian', desc: 'Ringkasan berita setiap hari', on: newsletter, set: setNewsletter },
  ];

  return (
    <div className="pf">
      <style>{css}</style>
      <div className="pf-wrap">
        <div className="pf-head">
          <div className="pf-top">
            <button className="pf-icon" onClick={onBack ?? (() => goBack(navigate, '/'))} aria-label="Kembali"><Icon name="back" /></button>
            <h1>Profil</h1>
          </div>
          <div className="pf-user">
            <div className="pf-avatar">
              <div>{photo ? <img src={photo} alt="Foto profil" /> : name.charAt(0).toUpperCase()}</div>
              <button className="pf-cam" onClick={() => fileRef.current?.click()} aria-label="Ganti foto">
                <Icon name="camera" />
              </button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickPhoto} />
            </div>
            <div className="pf-id">
              {editing ? (
                <form className="pf-name" onSubmit={saveName}>
                  <input autoFocus value={draft} maxLength={40} aria-label="Nama"
                    onChange={(e) => setDraft(e.target.value)} />
                  <button className="pf-up" type="submit">Simpan</button>
                </form>
              ) : (
                <div className="pf-name">
                  <h2>{name}</h2>
                  {(me?.plan === 'elite' || me?.plan === 'pro') && <span style={{ fontSize: 12, padding: '2px 10px', borderRadius: 999, background: me.plan === 'elite' ? 'linear-gradient(120deg,#f5d77a,#c99a2e)' : 'var(--surface2)', color: me.plan === 'elite' ? '#1c1400' : 'var(--text)' }}>{me.plan === 'elite' ? 'Elite' : 'Pro'}</span>}
                  <button className="pf-icon" aria-label="Ganti nama"
                    onClick={() => { setDraft(name); setEditing(true); }}>
                    <Icon name="pen" />
                  </button>
                </div>
              )}
              <div className="pf-email">{user.email}</div>
            </div>
          </div>
          {(photo || name !== baseName) && (
            <div className="pf-reset">
              {photo && <button type="button" onClick={() => setPhoto('')}>Hapus foto</button>}
              {name !== baseName && <button type="button" onClick={() => { setName(baseName); setEditing(false); }}>Hapus nama</button>}
            </div>
          )}
        </div>

        <div className="pf-sheet">
          <div className="pf-stats">
            <div><b>{stats.read}</b>Dibaca</div>
            <div><b>{stats.saved}</b>Disimpan</div>
            <div><b>{stats.comments}</b>Komentar</div>
          </div>

          <div className="pf-plan">
            <div>
              <strong>Paket {me?.plan === 'elite' ? 'Elite' : me?.plan === 'pro' ? 'Pro' : 'Gratis'}</strong>
              <span>{me?.plan && me.plan !== 'gratis' ? 'Badge tampil di komentar lu' : <>Upgrade untuk akses penuh &amp; tanpa iklan</>}</span>
            </div>
            <button className="pf-up" onClick={onUpgrade ?? (() => navigate('/subscribe'))}>Upgrade</button>
          </div>

          <div>
            <h3>Tampilan</h3>
            <div className="pf-theme">
              {([['system', 'Sistem'], ['light', 'Terang'], ['dark', 'Gelap']] as [ThemeMode, string][]).map(([key, label]) => (
                <button key={key} aria-pressed={mode === key} onClick={() => setMode(key)}>{label}</button>
              ))}
            </div>
          </div>

          <div>
            <h3>Notifikasi</h3>
            {settings.map((s) => (
              <button key={s.title} className="pf-row" role="switch" aria-checked={s.on}
                onClick={() => s.set(!s.on)}>
                <span className="pf-badge"><Icon name={s.icon} /></span>
                <span><b>{s.title}</b><small>{s.on ? 'Aktif' : 'Nonaktif'}, {s.desc.toLowerCase()}</small></span>
                <span className={s.on ? 'pf-switch on' : 'pf-switch'}><i /></span>
              </button>
            ))}
            <button className="pf-row" onClick={onHelp ?? (() => navigate('/help'))}>
              <span className="pf-badge"><Icon name="help" /></span>
              <span><b>Bantuan &amp; FAQ</b><small>Pertanyaan umum dan kontak</small></span>
              <Icon name="next" />
            </button>
          </div>

          <div>
            <h3>Filter Berita</h3>
            <button className="pf-row" onClick={() => setFilterOpen(true)}>
              <span><b>Kategori</b><small>{picked.length ? TOPICS.filter(([v]) => picked.includes(v)).map(([, l]) => l).join(', ') : 'Semua berita'}</small></span>
              <Icon name="next" />
            </button>
          </div>

          {guest
            ? <button className="pf-up" onClick={() => navigate('/login')}>Masuk</button>
            : <button className="pf-out" onClick={onLogout ?? (async () => { await signOut(auth); localStorage.removeItem('admin_secret_code'); navigate('/'); })}><Icon name="out" />Keluar</button>}

          {filterOpen && (
            <div onClick={() => setFilterOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 210, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'flex-end' }}>
              <div role="dialog" aria-label="Kategori" onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 480, margin: '0 auto', background: 'var(--surface)', borderRadius: '28px 28px 0 0', padding: '20px 20px calc(20px + env(safe-area-inset-bottom, 0px))' }}>
                <h3>Kategori</h3>
                <div className="pf-chips">
                  <button aria-pressed={picked.length === 0} onClick={() => setPicked([])}>Semua</button>
                  {TOPICS.map(([v, l]) => (
                    <button key={v} aria-pressed={picked.includes(v)} onClick={() => toggleCategory(v)}>{l}</button>
                  ))}
                </div>
                <button className="pf-up" style={{ width: '100%', marginTop: 20 }} onClick={() => setFilterOpen(false)}>Selesai</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

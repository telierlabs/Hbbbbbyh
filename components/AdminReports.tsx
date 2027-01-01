import React, { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db } from '../services/firebase';
import { NewsArticle } from '../types';
import { listUsers, Reader } from '../services/userService';
import { listSubscribers } from '../services/subscriberService';
import Avatar from './Avatar';

const box: React.CSSProperties = { background: 'var(--surface)', borderRadius: '24px', padding: '16px' };
const mute: React.CSSProperties = { fontSize: '12px', color: 'var(--mute)', lineHeight: 1.6 };
const head: React.CSSProperties = { fontSize: '15px', color: 'var(--text)', margin: '0 0 8px' };
const pill = (on: boolean): React.CSSProperties => ({ flexShrink: 0, minHeight: '38px', padding: '0 16px', border: 'none', borderRadius: '999px', fontSize: '13px', cursor: 'pointer', background: on ? 'var(--text)' : 'var(--surface)', color: on ? 'var(--bg)' : 'var(--text)' });
const when = (t: number | string) => new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const rows = async (name: string, field: string, n: number): Promise<any[]> => {
  const snap = await getDocs(query(collection(db, name), orderBy(field, 'desc'), limit(n)));
  const out: any[] = [];
  snap.forEach((d: any) => out.push({ ...d.data(), id: d.id }));
  return out;
};

type View = 'jam' | 'pembaca' | 'produk' | 'email' | 'lamaran' | 'usulan';
const VIEWS: [View, string][] = [['jam', 'Jam ramai'], ['pembaca', 'Pembaca'], ['produk', 'Klik produk'], ['email', 'Email'], ['lamaran', 'Lamaran'], ['usulan', 'Usulan topik']];
const LOAD: Record<View, () => Promise<any>> = {
  jam: () => rows('analytics_daily', 'day', 30),
  pembaca: () => Promise.all([rows('analytics_visits', 't', 1000), listUsers()]),
  produk: () => rows('affiliate_clicks', 't', 500),
  email: () => listSubscribers(),
  lamaran: () => rows('applications', 'createdAt', 100),
  usulan: () => rows('suggestions', 'createdAt', 100),
};

const Empty = () => <div style={{ ...box, ...mute }}>Belum ada data.</div>;

const AdminReports: React.FC<{ articles: NewsArticle[] }> = ({ articles }) => {
  const [view, setView] = useState<View>('jam');
  const [data, setData] = useState<{ view: View; value: any } | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let dead = false;
    setData(null); setError(''); setCopied(false);
    LOAD[view]().then(value => { if (!dead) setData({ view, value }); })
      .catch(e => { if (!dead) setError(e?.code === 'permission-denied' ? 'Ditolak: pasang dulu aturan Firestore yang baru.' : e?.message || 'Gagal memuat.'); });
    return () => { dead = true; };
  }, [view, tick]);

  const remove = async (col: string, id: string) => {
    if (!window.confirm('Hapus data ini?')) return;
    await deleteDoc(doc(db, col, id));
    setData(d => d && { view: d.view, value: d.value.filter((x: any) => x.id !== id) });
  };

  const render = (v: any) => {
    if (view === 'jam') {
      const hours = Array.from({ length: 24 }, (_, h) => ({ h, n: v.reduce((a: number, d: any) => a + (d.byHour?.[String(h)] || 0), 0) }));
      const max = Math.max(1, ...hours.map(x => x.n));
      if (!hours.some(x => x.n)) return <Empty />;
      const sorted = [...hours].sort((a, b) => b.n - a.n);
      const name = (h: number) => `${String(h).padStart(2, '0')}.00`;
      return (
        <div style={box}>
          <p style={head}>Jam ramai dan sepi, 30 hari terakhir (WIB)</p>
          <p style={{ ...mute, margin: '0 0 4px' }}>Paling ramai: {sorted.slice(0, 3).map(x => name(x.h)).join(', ')}</p>
          <p style={{ ...mute, margin: '0 0 12px' }}>Paling sepi: {sorted.slice(-3).reverse().map(x => name(x.h)).join(', ')}</p>
          {hours.map(x => (
            <div key={x.h} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--mute)', marginBottom: '4px' }}>
              <span style={{ width: '40px' }}>{name(x.h)}</span>
              <span style={{ flex: 1, height: '10px', borderRadius: '999px', background: 'var(--surface2)' }}><span style={{ display: 'block', height: '100%', width: `${(x.n / max) * 100}%`, borderRadius: '999px', background: 'var(--text)' }} /></span>
              <span style={{ width: '40px', textAlign: 'right' }}>{x.n}</span>
            </div>
          ))}
        </div>
      );
    }
    if (view === 'pembaca') {
      const [visits, users] = v as [any[], Reader[]];
      const by = new Map<string, { pages: number; arts: Set<string>; last: number }>();
      visits.forEach(x => {
        const k = x.uid || `tamu:${x.vid}`;
        const r = by.get(k) || { pages: 0, arts: new Set<string>(), last: 0 };
        r.pages++; if (x.aid) r.arts.add(x.aid); r.last = Math.max(r.last, x.t);
        by.set(k, r);
      });
      const guests = [...by.keys()].filter(k => k.startsWith('tamu:')).length;
      const week = Date.now() - 7 * 86400000;
      const active = users.filter(u => Date.parse(u.lastSeen || '') > week).length;
      const paid = users.filter(u => u.plan === 'pro' || u.plan === 'elite').length;
      return (
        <>
          <div style={{ ...box, ...mute }}>{users.length} akun: {active} aktif 7 hari, {users.length - active} tidak aktif. Langganan {paid}, tidak langganan {users.length - paid}. Pengunjung tanpa login: {guests} perangkat. Dihitung dari {visits.length} kunjungan terakhir.</div>
          {users.map(u => {
            const r = by.get(u.uid);
            return (
              <div key={u.uid} style={box}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <Avatar name={u.name} photo={u.photo} size={36} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '14px', color: 'var(--text)', overflowWrap: 'anywhere' }}>{u.name}</div>
                    <div style={mute}>{r ? `${r.arts.size} artikel, ${r.pages} halaman` : 'Belum ada bacaan tercatat'}</div>
                  </div>
                </div>
                {r && r.arts.size > 0 && <div style={{ ...mute, marginTop: '8px' }}>{[...r.arts].slice(0, 5).map(a => <div key={a}>{articles.find(x => x.id === a)?.title || 'Artikel terhapus'}</div>)}</div>}
              </div>
            );
          })}
        </>
      );
    }
    if (view === 'produk') {
      if (!v.length) return <Empty />;
      const count = new Map<string, number>();
      v.forEach((c: any) => count.set(c.name, (count.get(c.name) || 0) + 1));
      return (
        <>
          <div style={box}>
            <p style={head}>{v.length} klik</p>
            {[...count].sort((a, b) => b[1] - a[1]).map(([n, c]) => <div key={n} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', fontSize: '13px', color: 'var(--text)', marginBottom: '6px' }}><span>{n}</span><span>{c}</span></div>)}
            <p style={{ ...mute, margin: '8px 0 0' }}>Yang tercatat klik, bukan pembelian. Jumlah pembelian hanya ada di dasbor afiliasi toko.</p>
          </div>
          {v.slice(0, 50).map((c: any) => <div key={c.id} style={box}><div style={{ fontSize: '13px', color: 'var(--text)', overflowWrap: 'anywhere' }}>{c.email || `Tamu ${String(c.vid).slice(0, 6)}`}</div><div style={mute}>{c.name}, {when(c.t)}</div></div>)}
        </>
      );
    }
    if (view === 'email') {
      if (!v.length) return <Empty />;
      return (
        <div style={box}>
          <p style={head}>{v.length} email langganan</p>
          {v.map((e: string) => <div key={e} style={{ fontSize: '13px', color: 'var(--text)', marginBottom: '6px', overflowWrap: 'anywhere' }}>{e}</div>)}
          <button type="button" style={{ ...pill(true), marginTop: '8px' }} onClick={() => navigator.clipboard.writeText(v.join(', ')).then(() => setCopied(true))}>{copied ? 'Tersalin' : 'Salin semua'}</button>
        </div>
      );
    }
    if (!v.length) return <Empty />;
    if (view === 'usulan') return v.map((s: any) => (
      <div key={s.id} style={box}>
        <div style={{ fontSize: '14px', color: 'var(--text)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{s.text}</div>
        <div style={{ ...mute, margin: '6px 0 8px' }}>{s.name}, {when(s.createdAt)}</div>
        <button type="button" style={{ ...pill(false), background: 'var(--surface2)' }} onClick={() => remove('suggestions', s.id)}>Hapus</button>
      </div>
    ));
    return v.map((a: any) => (
      <div key={a.id} style={box}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '8px' }}>
          {a.photo ? <img src={a.photo} alt="" style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover' }} /> : <Avatar name={a.name} size={56} />}
          <div><div style={{ fontSize: '15px', color: 'var(--text)' }}>{a.name}</div><div style={mute}>{a.position}, {when(a.createdAt)}</div></div>
        </div>
        <div style={{ fontSize: '13px', color: 'var(--text)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.6 }}>{a.about}</div>
        <div style={{ ...mute, marginTop: '8px', overflowWrap: 'anywhere' }}>
          <a href={`mailto:${a.email}`} style={{ color: 'var(--text)' }}>{a.email}</a>{a.phone ? `, ${a.phone}` : ''}
          {/^https:\/\//i.test(a.portfolio || '') && <div><a href={a.portfolio} target="_blank" rel="noopener noreferrer nofollow" style={{ color: 'var(--text)' }}>{a.portfolio}</a></div>}
        </div>
        <button type="button" style={{ ...pill(false), background: 'var(--surface2)', marginTop: '10px' }} onClick={() => remove('applications', a.id)}>Hapus</button>
      </div>
    ));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', gap: '6px', overflowX: 'auto' }}>
        {VIEWS.map(([k, l]) => <button key={k} type="button" aria-pressed={view === k} style={pill(view === k)} onClick={() => setView(k)}>{l}</button>)}
      </div>
      <button type="button" style={{ ...pill(false), alignSelf: 'flex-end' }} onClick={() => setTick(t => t + 1)}>Muat ulang</button>
      {error ? <div style={{ ...box, ...mute }}>{error}</div> : data?.view === view ? render(data.value) : <div style={{ ...box, ...mute }}>Memuat...</div>}
    </div>
  );
};

export default AdminReports;

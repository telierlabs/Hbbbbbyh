import React, { useEffect, useState } from 'react';
import { listUsers, Plan, Reader, setPlan } from '../services/userService';
import Avatar from './Avatar';

const box: React.CSSProperties = { background: 'var(--surface)', borderRadius: '24px', padding: '14px' };
const pill = (on: boolean): React.CSSProperties => ({ flexShrink: 0, minHeight: '36px', padding: '0 14px', border: 'none', borderRadius: '999px', fontSize: '13px', cursor: 'pointer', background: on ? 'var(--text)' : 'var(--surface2)', color: on ? 'var(--bg)' : 'var(--text)' });
const PLANS: [Plan, string][] = [['gratis', 'Gratis'], ['pro', 'Pro'], ['elite', 'Elite']];
const date = (s?: string) => (s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

const AdminUsers: React.FC = () => {
  const [users, setUsers] = useState<Reader[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Plan | ''>('');
  const fail = (e: any) => setError(e?.code === 'permission-denied' ? 'Ditolak: pasang dulu aturan Firestore yang baru.' : e?.message || 'Gagal memuat data user.');
  const load = () => { setError(''); setUsers(null); listUsers().then(setUsers).catch(fail); };
  useEffect(load, []);

  const change = async (u: Reader, plan: Plan) => {
    if ((u.plan || 'gratis') === plan || !window.confirm(`Ubah paket ${u.name} jadi ${plan}?`)) return;
    try { await setPlan(u, plan); setUsers(list => list!.map(x => (x.uid === u.uid ? { ...x, plan } : x))); } catch (e) { fail(e); }
  };

  const all = users || [];
  const week = Date.now() - 7 * 86400000;
  const active = all.filter(u => Date.parse(u.lastSeen || '') > week).length;
  const count = (p: Plan) => all.filter(u => (u.plan || 'gratis') === p).length;
  const shown = all.filter(u => (!filter || (u.plan || 'gratis') === filter) && `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <button type="button" style={{ ...pill(false), alignSelf: 'flex-end' }} onClick={load}>Muat ulang</button>
      {error && <div style={box}>{error}</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
        {[['Akun', all.length], ['Aktif 7 hari', active], ['Tidak aktif', all.length - active], ['Gratis', count('gratis')], ['Pro', count('pro')], ['Elite', count('elite')]].map(([l, n]) => (
          <div key={l} style={{ ...box, textAlign: 'center' }}><div style={{ fontSize: '22px', color: 'var(--text)' }}>{n}</div><div style={{ fontSize: '12px', color: 'var(--mute)' }}>{l}</div></div>
        ))}
      </div>
      <input type="search" aria-label="Cari user" placeholder="Cari nama atau email..." value={q} onChange={e => setQ(e.target.value)} style={{ width: '100%', boxSizing: 'border-box', padding: '12px 18px', border: 'none', outline: 'none' }} />
      <div style={{ display: 'flex', gap: '6px' }}>
        <button type="button" style={pill(!filter)} onClick={() => setFilter('')}>Semua</button>
        {PLANS.map(([v, l]) => <button key={v} type="button" style={pill(filter === v)} onClick={() => setFilter(v)}>{l}</button>)}
      </div>
      {!users && !error && <div style={box}>Memuat...</div>}
      {users && shown.length === 0 && <div style={{ ...box, fontSize: '13px', color: 'var(--mute)' }}>Tidak ada akun yang cocok.</div>}
      {shown.map(u => (
        <div key={u.uid} style={box}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <Avatar name={u.name} photo={u.photo} size={40} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '14px', color: 'var(--text)', overflowWrap: 'anywhere' }}>{u.name}</div>
              <div style={{ fontSize: '12px', color: 'var(--mute)', overflowWrap: 'anywhere' }}>{u.email}</div>
              <div style={{ fontSize: '12px', color: 'var(--mute)' }}>Daftar {date(u.createdAt)}, terakhir {date(u.lastSeen)}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px', marginTop: '10px' }}>
            {PLANS.map(([v, l]) => <button key={v} type="button" style={{ ...pill((u.plan || 'gratis') === v), flex: 1 }} onClick={() => change(u, v)}>{l}</button>)}
          </div>
        </div>
      ))}
    </div>
  );
};

export default AdminUsers;

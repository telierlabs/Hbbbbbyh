import React, { useEffect, useState } from 'react';
import { fetchByType } from '../services/productService';
import { dailyState, saveDaily } from '../services/daily';
import { todayKey } from '../services/topStories';
import { COUNTRIES } from '../countries';
import { card, pillStyle } from './Page';
import { UI, TX } from '../theme';

const shuffle = <T,>(a: T[]): T[] => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

const option: React.CSSProperties = { fontFamily: UI.font, width: '100%', minHeight: 48, padding: '10px 20px', borderRadius: 999, border: 'none', textAlign: 'left', fontSize: 15, cursor: 'pointer', background: 'var(--surface2)', color: 'var(--text)' };
const good: React.CSSProperties = { background: 'var(--text)', color: 'var(--bg)' };
const bad: React.CSSProperties = { background: '#b3404a', color: '#fff' };
const main: React.CSSProperties = { ...pillStyle(true), height: 44, marginTop: 14 };
const note: React.CSSProperties = { fontSize: 13, color: UI.textDim, lineHeight: 1.6, margin: '0 0 14px' };

/* ── Kuis harian ── */
interface Q { q: string; right: string; options: string[]; }
export const BANK: [string, string, string, string][] = [
  ['Apa ibukota Jepang?', 'Tokyo', 'Osaka', 'Kyoto'],
  ['Mata uang India adalah?', 'Rupee', 'Yen', 'Won'],
  ['Planet terdekat dari Matahari?', 'Merkurius', 'Venus', 'Mars'],
  ['Selat yang memisahkan Sumatra dan Semenanjung Malaysia?', 'Selat Malaka', 'Selat Sunda', 'Selat Hormuz'],
  ['Markas besar PBB ada di kota?', 'New York', 'Jenewa', 'London'],
  ['Singkatan AI berarti?', 'Artificial Intelligence', 'Automated Internet', 'Advanced Interface'],
  ['Bank sentral Indonesia adalah?', 'Bank Indonesia', 'Bank Mandiri', 'OJK'],
  ['Inflasi artinya?', 'Harga-harga naik secara umum', 'Harga-harga turun', 'Ekspor bertambah'],
  ['Negara dengan wilayah terluas di dunia?', 'Rusia', 'Kanada', 'Tiongkok'],
  ['Teleskop luar angkasa yang diluncurkan tahun 2021?', 'James Webb', 'Hubble', 'Kepler'],
  ['Organisasi negara Asia Tenggara disebut?', 'ASEAN', 'NATO', 'OPEC'],
  ['OPEC berkaitan dengan komoditas?', 'Minyak', 'Gandum', 'Emas'],
];
const toQ = (x: [string, string, string, string]): Q => ({ q: x[0], right: x[1], options: shuffle(x.slice(1)) });

export const DailyQuiz: React.FC = () => {
  const [qs, setQs] = useState<Q[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState('');
  const [score, setScore] = useState(0);
  const [before] = useState(dailyState);
  const [replay, setReplay] = useState(false);

  useEffect(() => {
    fetchByType('quiz').then(list => {
      // 3 soal atau lebih dari admin: bergiliran tiap hari. Kurang dari itu: ditambah soal bawaan.
      const own = list.map(x => toQ([x.question, x.right, x.wrong1, x.wrong2]));
      const start = Math.floor(Date.parse(todayKey()) / 86400000) * 3;
      const mine = own.length >= 3 ? [0, 1, 2].map(n => own[(start + n) % own.length]) : [...own];
      for (let n = 0; mine.length < 3; n++) mine.push(toQ(BANK[(start + n) % BANK.length]));
      setQs(mine);
    });
  }, []);

  if (before.done && !replay) return (
    <div style={{ ...card, textAlign: 'center' }}>
      <p style={{ fontSize: 17, margin: '0 0 8px' }}>Kuis hari ini sudah selesai</p>
      <p style={note}>Skor {before.score} dari 3, beruntun {before.streak} hari. Besok ada soal baru.</p>
      <button type="button" style={main} onClick={() => setReplay(true)}>Main lagi</button>
    </div>
  );
  if (!qs) return <p style={{ ...card, ...note, textAlign: 'center' }}>Menyiapkan soal...</p>;
  if (i >= qs.length) return (
    <div style={{ ...card, textAlign: 'center' }}>
      <div style={{ ...TX.num, fontSize: 48 }}>{score}/{qs.length}</div>
      <p style={note}>{score === qs.length ? 'Sempurna.' : 'Lumayan, besok coba lagi.'} Beruntun {dailyState().streak} hari.</p>
      <button type="button" style={main} onClick={() => { setQs(qs.map(q => ({ ...q, options: shuffle(q.options) }))); setI(0); setScore(0); setPicked(''); }}>Ulangi</button>
    </div>
  );

  const q = qs[i];
  const answer = (o: string) => { if (picked) return; setPicked(o); if (o === q.right) setScore(s => s + 1); };
  const next = () => { if (i + 1 === qs.length) saveDaily(score); setPicked(''); setI(i + 1); };
  return (
    <div style={card}>
      <p style={{ ...note, margin: '0 0 6px' }}>Soal {i + 1} dari {qs.length}</p>
      <p style={{ fontSize: 17, lineHeight: 1.45, margin: '0 0 14px' }}>{q.q}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {q.options.map(o => <button key={o} type="button" onClick={() => answer(o)} style={{ ...option, ...(picked && o === q.right ? good : picked === o ? bad : null) }}>{o}</button>)}
      </div>
      {picked && <button type="button" style={main} onClick={next}>{i + 1 === qs.length ? 'Lihat hasil' : 'Lanjut'}</button>}
    </div>
  );
};

/* ── Susun Kata ── */
const WORDS: [string, string][] = [
  ['INFLASI', 'Harga-harga naik'], ['SATELIT', 'Mengorbit di luar angkasa'], ['DIPLOMASI', 'Cara negara berunding'],
  ['ROBOTIK', 'Ilmu tentang robot'], ['EKSPOR', 'Menjual ke luar negeri'], ['ALGORITMA', 'Urutan langkah komputer'],
  ['INVESTASI', 'Menanam modal'], ['GALAKSI', 'Kumpulan bintang'], ['PARLEMEN', 'Tempat wakil rakyat'],
];

export const WordGame: React.FC = () => {
  const make = () => { const [word, hint] = WORDS[Math.floor(Math.random() * WORDS.length)]; let letters = shuffle(word.split('')); if (letters.join('') === word) letters = letters.reverse(); return { word, hint, letters }; };
  const [game, setGame] = useState(make);
  const [used, setUsed] = useState<number[]>([]);
  const typed = used.map(n => game.letters[n]).join('');
  const full = typed.length === game.word.length;
  const win = typed === game.word;
  const restart = () => { setGame(make()); setUsed([]); };
  return (
    <div style={{ ...card, textAlign: 'center' }}>
      <p style={note}>Petunjuk: {game.hint}</p>
      <div aria-live="polite" style={{ minHeight: 40, fontSize: 24, letterSpacing: '0.18em', marginBottom: 14, color: full && !win ? '#d9606a' : 'var(--text)' }}>{typed || '_'.repeat(game.word.length)}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
        {game.letters.map((c, n) => (
          <button key={`${game.word}-${n}`} type="button" disabled={used.includes(n)} onClick={() => setUsed([...used, n])}
            style={{ ...option, width: 46, minHeight: 46, padding: 0, textAlign: 'center', borderRadius: '50%', opacity: used.includes(n) ? 0.25 : 1 }}>{c}</button>
        ))}
      </div>
      {full && <p style={{ fontSize: 14, margin: '14px 0 0' }}>{win ? 'Benar.' : 'Belum pas, coba susun ulang.'}</p>}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
        {!win && used.length > 0 && <button type="button" style={{ ...pillStyle(false), height: 44, marginTop: 14, background: 'var(--surface2)' }} onClick={() => setUsed([])}>Ulang</button>}
        <button type="button" style={main} onClick={restart}>{win ? 'Kata berikutnya' : 'Ganti kata'}</button>
      </div>
    </div>
  );
};

/* ── Urutkan Waktu ── */
const EVENTS: [string, number][] = [
  ['Proklamasi kemerdekaan Indonesia', 1945], ['PBB berdiri', 1945.8], ['Konferensi Asia Afrika di Bandung', 1955],
  ['Manusia mendarat di Bulan', 1969], ['ASEAN lahir', 1967], ['Tembok Berlin runtuh', 1989],
  ['Google didirikan', 1998], ['iPhone pertama dirilis', 2007], ['Bitcoin mulai berjalan', 2009], ['ChatGPT diluncurkan', 2022],
];

export const TimeGame: React.FC = () => {
  const make = () => shuffle(EVENTS).slice(0, 4);
  const [events, setEvents] = useState(make);
  const [done, setDone] = useState<string[]>([]);
  const [wrong, setWrong] = useState('');
  const order = [...events].sort((a, b) => a[1] - b[1]);
  const pick = (t: string) => {
    if (order[done.length][0] === t) { setDone([...done, t]); setWrong(''); } else setWrong(t);
  };
  const finished = done.length === events.length;
  return (
    <div style={card}>
      <p style={note}>Ketuk dari kejadian paling lama ke paling baru.</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {events.map(([t, y]) => {
          const n = done.indexOf(t);
          return <button key={t} type="button" disabled={n >= 0} onClick={() => pick(t)} style={{ ...option, borderRadius: 24, ...(n >= 0 ? good : wrong === t ? bad : null) }}>{n >= 0 ? `${n + 1}. ${t} (${Math.floor(y)})` : t}</button>;
        })}
      </div>
      {finished && <p style={{ fontSize: 14, margin: '14px 0 0' }}>Semua urut. Mantap.</p>}
      <button type="button" style={main} onClick={() => { setEvents(make()); setDone([]); setWrong(''); }}>Acak lagi</button>
    </div>
  );
};

/* ── Cocokkan: negara dan ibukota ── */
const PAIRS: Record<string, string> = { id: 'Jakarta', jp: 'Tokyo', cn: 'Beijing', ru: 'Moskow', gb: 'London', de: 'Berlin', fr: 'Paris', au: 'Canberra', kr: 'Seoul', br: 'Brasilia', my: 'Kuala Lumpur', sa: 'Riyadh', ua: 'Kyiv', in: 'New Delhi' };

export const MatchGame: React.FC = () => {
  const make = () => {
    const codes = shuffle(Object.keys(PAIRS)).slice(0, 4);
    return shuffle(codes.flatMap(c => [{ code: c, text: COUNTRIES.find(x => x.code === c)?.name || c }, { code: c, text: PAIRS[c] }]));
  };
  const [tiles, setTiles] = useState(make);
  const [done, setDone] = useState<string[]>([]);
  const [first, setFirst] = useState<number | null>(null);
  const [miss, setMiss] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  useEffect(() => { if (!miss.length) return; const id = setTimeout(() => setMiss([]), 600); return () => clearTimeout(id); }, [miss]);
  const pick = (n: number) => {
    if (miss.length || done.includes(tiles[n].code) || first === n) return;
    if (first === null) return setFirst(n);
    setMoves(m => m + 1);
    if (tiles[first].code === tiles[n].code) setDone([...done, tiles[n].code]); else setMiss([first, n]);
    setFirst(null);
  };
  const finished = done.length === 4;
  return (
    <div style={card}>
      <p style={note}>Pasangkan negara dengan ibukotanya. Langkah: {moves}</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {tiles.map((t, n) => (
          <button key={t.text} type="button" onClick={() => pick(n)} style={{ ...option, textAlign: 'center', padding: '10px 12px', borderRadius: 24, minHeight: 60, ...(miss.includes(n) ? bad : first === n ? good : null), opacity: done.includes(t.code) ? 0.3 : 1 }}>{t.text}</button>
        ))}
      </div>
      {finished && <p style={{ fontSize: 14, margin: '14px 0 0' }}>Selesai dalam {moves} langkah.</p>}
      <button type="button" style={main} onClick={() => { setTiles(make()); setDone([]); setFirst(null); setMoves(0); }}>Acak lagi</button>
    </div>
  );
};

export const GAMES = [
  { kind: 'kata', title: 'Susun Kata', desc: 'Rangkai huruf jadi istilah berita', Comp: WordGame },
  { kind: 'urut', title: 'Urutkan Waktu', desc: 'Mana yang terjadi lebih dulu?', Comp: TimeGame },
  { kind: 'cocok', title: 'Cocokkan', desc: 'Pasangkan negara dan ibukota', Comp: MatchGame },
];
export const DAILY = { kind: 'harian', title: 'Kuis Harian', desc: '3 soal baru tiap hari', Comp: DailyQuiz };

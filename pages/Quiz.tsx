import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { getCountry } from '../countries';
import Page, { card, pillStyle } from '../components/Page';
import { GAMES, DAILY } from '../components/Games';
import WorldMap from '../components/WorldMap';
import { CHALLENGES, ROUNDS, Question, build } from '../quizData';
import { UI, TX } from '../theme';

const gridBg: React.CSSProperties = {
  background: '#f5f5f7',
  backgroundImage: 'linear-gradient(rgba(0,0,0,0.07) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,0.07) 1px,transparent 1px)',
  backgroundSize: '40px 40px',
};

// /quiz = daftar tantangan, /quiz/:kind = halaman tantangan itu sendiri
const Quiz: React.FC = () => {
  const navigate = useNavigate();
  const { kind } = useParams<{ kind?: string }>();
  const challenge = CHALLENGES.find(c => c.kind === kind);

  const [qs, setQs] = useState<Question[]>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  const restart = () => {
    if (!challenge) return;
    setQs(build(challenge.kind)); setIdx(0); setPicked(null); setScore(0);
  };
  useEffect(() => { window.scrollTo(0, 0); restart(); /* eslint-disable-next-line */ }, [kind]);

  const game = [DAILY, ...GAMES].find(g => g.kind === kind);
  if (game) return <Page offset key={game.kind} title={game.title} desc={game.desc} width={560}><game.Comp /></Page>;
  if (kind && !challenge) return <Navigate to="/quiz" replace />;

  const q = qs[idx];
  const done = !!challenge && qs.length > 0 && idx >= qs.length;

  const answer = (opt: string) => {
    if (picked || !q) return;
    setPicked(opt);
    if (opt === q.answer) setScore(s => s + 1);
  };

  const optStyle = (opt: string): React.CSSProperties => {
    const base: React.CSSProperties = { fontFamily: UI.font, width: '100%', textAlign: 'left', padding: '14px 20px', borderRadius: 999, fontSize: '15px', background: 'var(--surface)', border: 'none', color: UI.text, cursor: picked ? 'default' : 'pointer' };
    if (!picked || !q) return base;
    if (opt === q.answer) return { ...base, background: 'var(--text)', color: 'var(--bg)' };
    if (opt === picked) return { ...base, background: '#b3404a', color: '#fff' };
    return { ...base, color: UI.textMute };
  };

  const btnLight: React.CSSProperties = { ...pillStyle(true), height: 44 };
  const btnDark: React.CSSProperties = { ...pillStyle(false), height: 44 };

  if (!challenge) return (
    <Page offset title="Kuis dan Game" desc="Main sebentar, sekalian nambah tahu." width={720} wide>
      <button type="button" onClick={() => navigate('/quiz/harian')} style={{ ...card, width: '100%', border: 'none', textAlign: 'left', cursor: 'pointer', fontFamily: UI.font, background: 'var(--text)', color: 'var(--bg)' }}>
        <span style={{ display: 'block', fontSize: 18 }}>{DAILY.title}</span>
        <span style={{ display: 'block', fontSize: 13, marginTop: 6, opacity: 0.75 }}>{DAILY.desc}</span>
      </button>
      {([['Game ringan', GAMES], ['Tantangan dunia', CHALLENGES]] as const).map(([label, list]) => (
        <div key={label} style={{ marginTop: 28 }}>
          <span style={{ ...TX.sec, display: 'block', marginBottom: 14 }}>{label}</span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 10 }}>
            {list.map(c => (
              <button key={c.kind} type="button" onClick={() => navigate(`/quiz/${c.kind}`)} style={{ ...card, border: 'none', textAlign: 'left', cursor: 'pointer', fontFamily: UI.font, color: UI.text }}>
                <span style={{ display: 'block', fontSize: 15, marginBottom: 6 }}>{c.title}</span>
                <span style={{ ...TX.desc, fontSize: 13, display: 'block' }}>{c.desc}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </Page>
  );

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;900&family=Share+Tech+Mono&display=swap" rel="stylesheet" />
      <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>

        <div className="qz-container" style={{ padding: 'calc(72px + env(safe-area-inset-top, 0px)) 20px 20px' }}>
          <button type="button" onClick={() => navigate('/quiz')} style={{ ...btnDark, borderRadius: '999px', padding: '9px 16px', fontSize: '13px', marginBottom: '16px' }}>Kembali</button>
          <h1 style={{ fontFamily: UI.font, fontSize: '24px', color: UI.text, margin: '0 0 6px' }}>{challenge ? challenge.title : 'World Quiz'}</h1>
          <p style={{ fontFamily: UI.font, fontSize: '13px', color: UI.textDim, lineHeight: 1.6, margin: 0 }}>{challenge ? challenge.desc : 'Tantangan edukasi interaktif'}</p>
        </div>

        <div style={{ background: 'var(--bg)', padding: '0 20px 80px', position: 'relative', zIndex: 2 }}>
          <div className="qz-container">

            
            {/* SOAL */}
            {challenge && !done && q && (
              <div style={{ maxWidth: '640px', margin: '0 auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <span style={{ ...TX.meta, fontVariantNumeric: 'tabular-nums' }}>Soal {idx + 1}/{qs.length}</span>
                  <span style={{ ...TX.meta, color: '#3dff8b', fontVariantNumeric: 'tabular-nums' }}>Skor {score}</span>
                </div>
                <div style={{ height: '3px', background: 'var(--surface2)', borderRadius: '2px', marginBottom: '18px', overflow: 'hidden' }}>
                  <div style={{ width: `${(idx / qs.length) * 100}%`, height: '100%', background: '#3dff8b', transition: 'width 0.3s' }} />
                </div>
                {q.kind === 'map' && (
                  <div style={{ ...gridBg, borderRadius: '10px', padding: '6px 4px', marginBottom: '16px' }}>
                    <WorldMap counts={{}} activeCode={q.code} hideLabels />
                  </div>
                )}
                <p style={{ fontFamily: UI.font, fontSize: '20px', fontWeight: 600, lineHeight: 1.4, color: UI.text, margin: '0 0 16px' }}>{q.prompt}</p>
                <div style={{ display: 'grid', gap: '8px' }}>
                  {q.options.map(o => (
                    <button key={o} type="button" disabled={!!picked} onClick={() => answer(o)} style={optStyle(o)}>{o}</button>
                  ))}
                </div>
                {picked && (
                  <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                    <span style={{ fontFamily: UI.font, fontSize: '15px', fontWeight: 500, color: picked === q.answer ? UI.text : '#d9606a', lineHeight: 1.5 }}>
                      {picked === q.answer ? 'Benar!' : `Kurang tepat. Jawabannya ${q.answer}.`}
                      {q.kind === 'map' && ` (${getCountry(q.code)?.name})`}
                    </span>
                    <button type="button" onClick={() => { setPicked(null); setIdx(i => i + 1); }} style={{ ...btnLight, flexShrink: 0 }}>
                      {idx + 1 === qs.length ? 'Hasil' : 'Lanjut'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* HASIL */}
            {challenge && done && (
              <div style={{ textAlign: 'center', padding: '20px 0 4px' }}>
                <span style={{ ...TX.num, display: 'block', fontSize: '64px', color: UI.text, lineHeight: 1 }}>{score}/{qs.length}</span>
                <p style={{ fontFamily: UI.font, fontSize: '16px', color: UI.textDim, margin: '12px 0 22px' }}>
                  {score === qs.length ? 'Sempurna! Kamu jago banget.' : score >= 3 ? 'Mantap, tinggal sedikit lagi.' : 'Coba lagi, pasti naik skornya.'}
                </p>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button type="button" onClick={restart} style={btnLight}>Ulangi</button>
                  <button type="button" onClick={() => navigate('/quiz')} style={btnDark}>Tantangan lain</button>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      <style>{`
        @keyframes tn-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        .qz-container { max-width: 600px; margin: 0 auto; width: 100%; box-sizing: border-box; }
        @media (min-width: 640px) { .qz-container { max-width: 720px; } }


      `}</style>
    </>
  );
};

export default Quiz;

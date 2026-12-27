import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CHALLENGES } from '../quizData';
import { GAMES } from './Games';
import { TX } from '../theme';

// Section "World Quiz" di Home: kartu tantangan yang digeser ke samping, tanpa kartu pembungkus.
// Tiap tantangan punya halaman sendiri: /quiz/:kind
const WorldQuiz: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div style={{ background: 'var(--bg)', paddingTop: '24px', paddingBottom: '24px' }}>
      <div className="tn-container" style={{ padding: '0 20px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <span className="tn-sec-header" style={TX.sec}>Kuis dan Game</span>
          <button type="button" onClick={() => navigate('/quiz')} style={{ ...TX.action, background: 'none', border: 'none', padding: '8px 0', cursor: 'pointer' }}>
            Lihat semua
          </button>
        </div>
      </div>
      <div className="tn-container">
        <div className="wq-row" style={{ display: 'flex', gap: '10px', padding: '0 20px', scrollPadding: '0 20px', overflowX: 'auto', scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch', msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
          {[...GAMES, ...CHALLENGES].map(c => (
            <button
              key={c.kind}
              type="button"
              className="wq-card"
              onClick={() => navigate(`/quiz/${c.kind}`)}
              style={{ flexShrink: 0, scrollSnapAlign: 'start', width: '220px', textAlign: 'left', background: 'var(--surface)', border: 'none', borderRadius: '24px', padding: '18px 16px', cursor: 'pointer', transition: 'border-color 0.2s' }}
            >
              <span style={{ ...TX.title, display: 'block', marginBottom: '6px' }}>{c.title}</span>
              <span style={{ ...TX.desc, display: 'block' }}>{c.desc}</span>
            </button>
          ))}
        </div>
      </div>
      <style>{`

      `}</style>
    </div>
  );
};

export default WorldQuiz;

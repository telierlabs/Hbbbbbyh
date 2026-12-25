import React from 'react';
import { useNavigate } from 'react-router-dom';

const BackPill: React.FC<{ label?: string; overlay?: boolean }> = ({ label = 'Kembali', overlay }) => {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate('/'); }}
      style={{ fontFamily: "'Montserrat', sans-serif", border: 'none', borderRadius: '999px', cursor: 'pointer', minHeight: '40px', padding: '0 18px', fontSize: '13px',
        background: overlay ? 'rgba(0,0,0,0.6)' : 'var(--surface)', color: overlay ? '#fff' : 'var(--text)' }}>
      ← {label}
    </button>
  );
};

export default BackPill;

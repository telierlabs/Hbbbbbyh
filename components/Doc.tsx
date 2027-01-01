import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Page, { card } from './Page';
import { UI } from '../theme';

// Halaman teks dari footer: satu kartu per bagian.
const Doc: React.FC<{ title: string; desc: string; updated?: string; sections: [string, string[]][]; children?: React.ReactNode }> = ({ title, desc, updated = 'Januari 2027', sections, children }) => {
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <Page title={title} desc={desc}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {sections.map(([h, ps]) => (
          <section key={h} style={card}>
            <h2 style={{ fontSize: 16, margin: '0 0 8px', lineHeight: 1.4 }}>{h}</h2>
            {ps.map(p => <p key={p} style={{ fontSize: 14, lineHeight: 1.75, color: UI.textDim, margin: '0 0 10px' }}>{p}</p>)}
          </section>
        ))}
        {children}
      </div>
      <p style={{ fontSize: 12, color: UI.textMute, margin: '18px 0 0', lineHeight: 1.7 }}>Terakhir diperbarui {updated}. Pertanyaan: <Link to="/contact" style={{ color: UI.text }}>halaman Kontak</Link>.</p>
    </Page>
  );
};

export default Doc;

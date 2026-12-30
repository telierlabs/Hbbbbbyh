import React from 'react';
import Page, { card } from '../components/Page';
import { UI } from '../theme';

const Team: React.FC = () => (
  <Page title="Tim Redaksi" desc="Tim di balik TelierNews yang menghadirkan berita akurat dan mendalam.">
    <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 14 }}>
      <span style={{ width: 52, height: 52, flexShrink: 0, borderRadius: '50%', background: 'var(--text)', color: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>M</span>
      <span>
        <span style={{ display: 'block', fontSize: 16 }}>Muhamad Rivaldy</span>
        <span style={{ display: 'block', fontSize: 13, color: UI.textMute, marginTop: 4 }}>Founder dan Editor in Chief</span>
      </span>
    </div>
  </Page>
);

export default Team;

import React from 'react';
import Page, { card } from '../components/Page';
import { UI } from '../theme';
import Avatar from '../components/Avatar';
import { useAuthorProfile } from '../services/author';

const Team: React.FC = () => {
  const p = useAuthorProfile();
  const name = p?.name || 'Muhamad Rivaldy';
  return (
  <Page title="Tim Redaksi" desc="Tim di balik TelierNews yang menghadirkan berita akurat dan mendalam.">
    <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 14 }}>
      <Avatar name={name} photo={p?.photo} size={52} />
      <span>
        <span style={{ display: 'block', fontSize: 16 }}>{name}</span>
        <span style={{ display: 'block', fontSize: 13, color: UI.textMute, marginTop: 4 }}>Founder dan Editor in Chief</span>
      </span>
    </div>
  </Page>
  );
};

export default Team;

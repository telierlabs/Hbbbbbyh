import React from 'react';
import Page, { card } from '../components/Page';
import { UI } from '../theme';

const LIST: [string, string, string][] = [
  ['Kontak umum', 'contact@teliernews.com', 'mailto:contact@teliernews.com'],
  ['Kirim berita atau tips', 'news@teliernews.com', 'mailto:news@teliernews.com'],
  ['Redaksi dan editorial', 'editor@teliernews.com', 'mailto:editor@teliernews.com'],
  ['Administrasi', 'admin@teliernews.com', 'mailto:admin@teliernews.com'],
  ['WhatsApp', '+62 895 3861 24485', 'https://wa.me/62895386124485'],
];

const Contact: React.FC = () => (
  <Page title="Kontak" desc="Untuk kolaborasi, pertanyaan editorial, atau hal lainnya.">
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {LIST.map(([label, text, href]) => (
        <a key={href} href={href} style={{ ...card, display: 'block', textDecoration: 'none', color: UI.text }}>
          <span style={{ display: 'block', fontSize: 12, color: UI.textMute, marginBottom: 6 }}>{label}</span>
          <span style={{ display: 'block', fontSize: 15, wordBreak: 'break-word' }}>{text}</span>
        </a>
      ))}
      <div style={{ ...card, fontSize: 14, lineHeight: 1.7, color: UI.textDim }}>Untuk koreksi atau hak jawab, sertakan tautan artikel dan bukti pendukung. Untuk kerja sama atau iklan, sebutkan nama usaha, bentuk kerja sama, dan jadwal yang kamu mau.</div>
    </div>
  </Page>
);

export default Contact;

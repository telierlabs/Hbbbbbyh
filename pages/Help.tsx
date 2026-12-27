import React from 'react';
import { useNavigate } from 'react-router-dom';
import Page, { card, pillStyle } from '../components/Page';
import { UI } from '../theme';

const ITEMS: [string, string][] = [
  ['Cara berlangganan', 'Masukkan email di kotak pada halaman utama, atau buka halaman Langganan dari menu.'],
  ['Lupa password', 'Kirim email ke admin@teliernews.com dari alamat yang terdaftar, nanti dibantu reset.'],
  ['Menyimpan berita', 'Ketuk ikon bookmark di kartu berita. Daftarnya ada di ikon bookmark.'],
];
const MAILS: [string, string][] = [['Umum', 'contact@teliernews.com'], ['Berita', 'news@teliernews.com'], ['Editorial', 'editor@teliernews.com'], ['Admin', 'admin@teliernews.com']];

const Help: React.FC = () => {
  const navigate = useNavigate();
  return (
    <Page title="Bantuan" desc="Ada pertanyaan? Kami siap membantu.">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {ITEMS.map(([t, d]) => (
          <div key={t} style={card}>
            <h2 style={{ fontSize: 16, margin: '0 0 6px' }}>{t}</h2>
            <p style={{ fontSize: 14, lineHeight: 1.65, color: UI.textDim, margin: 0 }}>{d}</p>
          </div>
        ))}
        <div style={card}>
          <h2 style={{ fontSize: 16, margin: '0 0 10px' }}>Hubungi kami</h2>
          {MAILS.map(([l, m]) => <p key={m} style={{ fontSize: 14, margin: '8px 0 0', color: UI.textDim }}>{l}: <a href={`mailto:${m}`} style={{ color: UI.text }}>{m}</a></p>)}
        </div>
      </div>
      <button type="button" onClick={() => navigate('/contact')} style={{ ...pillStyle(true), height: 46, width: '100%', marginTop: 14 }}>Buka halaman kontak</button>
    </Page>
  );
};

export default Help;

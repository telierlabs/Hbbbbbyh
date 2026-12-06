// Satu sumber kebenaran untuk tema halaman (gelap / terang).
// Dipakai App.tsx (latar halaman) dan Header.tsx (warna navbar) supaya selalu sinkron.

// Halaman yang latarnya hitam (sesuai tema futuristik TelierNews).
// Halaman lain (artikel, About, Editorial, Privacy, Login, Admin, dll) latarnya putih.
const DARK_EXACT = ['/'];
const DARK_PREFIX = [
  '/instagram', '/tiktok', '/shop', '/deep-dive', '/world',
  '/quiz', '/category/', '/timeline/', '/profile', '/subscribe',
];

export const isDarkPath = (pathname: string): boolean =>
  DARK_EXACT.includes(pathname) ||
  DARK_PREFIX.some(p => pathname === p || pathname.startsWith(p.endsWith('/') ? p : `${p}/`));

export const THEME = {
  dark:  { bg: '#000000', fg: '#ffffff', border: 'rgba(255,255,255,0.12)' },
  light: { bg: '#ffffff', fg: '#111111', border: 'rgba(0,0,0,0.08)' },
};

export const themeFor = (pathname: string) => (isDarkPath(pathname) ? THEME.dark : THEME.light);

// ── TOKEN UI OVERLAY (menu hamburger, bookmark, notifikasi) ──────────────────
// Latar item tetap hitam seperti aslinya. Yang diubah: teks putih jelas, ukuran
// nyaman, berat font ringan (400-500), blur ringan HANYA di scrim belakang.
export const UI = {
  text:     '#FFFFFF',
  textSoft: '#E4E4E8',
  textMute: '#C2C2CA',
  line:     'rgba(255,255,255,0.12)',
  panelBg:  '#0a0a0a',
  sheetBg:  '#000000',
  cardBg:   '#0d0d0d',
  scrim:    'rgba(0,0,0,0.45)',
  blur:     'blur(4px)',
  danger:   '#FF8A80',
  font:     "'Montserrat', sans-serif",
} as const;

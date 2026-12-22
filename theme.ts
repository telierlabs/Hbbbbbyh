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
// Prinsip: SATU lapisan blur saja (di scrim layar penuh). Panel dibuat transparan
// di atasnya, jadi latar panel ikut tampak blur tanpa blur kedua (hemat GPU).
// Tanpa garis pemisah. Latar tetap hitam, bukan abu.
export const UI = {
  text:     '#FFFFFF',
  textDim:  '#D0D0D6',   // item tidak aktif (tetap kontras tinggi)
  textSoft: '#E4E4E8',
  textMute: '#C2C2CA',
  line:     'rgba(255,255,255,0.12)', // dipakai notifikasi
  cardBg:   '#0d0d0d',
  scrim:    'rgba(0,0,0,0.45)',
  blur:     'blur(4px)',
  glassMenu:  'rgba(10,10,10,0.6)',  // panel hamburger
  glassSheet: 'rgba(0,0,0,0.6)',     // panel bookmark
  glassBar:   'rgba(0,0,0,0.88)',    // bar atas bookmark yang menempel saat scroll
  danger:   '#FF8A80',
  font:     "'Montserrat', sans-serif",
} as const;

// ── TOKEN TIPOGRAFI ──
export const TX = {
  title:   { fontFamily: UI.font, fontSize: '22px', fontWeight: 700, lineHeight: 1.25 },
  heading: { fontFamily: UI.font, fontSize: '17px', fontWeight: 700, lineHeight: 1.3 },
  body:    { fontFamily: UI.font, fontSize: '14px', fontWeight: 500, lineHeight: 1.6 },
  meta:    { fontFamily: UI.font, fontSize: '12px', fontWeight: 600, lineHeight: 1.4 },
  label:   { fontFamily: UI.font, fontSize: '11px', fontWeight: 700, lineHeight: 1.4 },
} as const;

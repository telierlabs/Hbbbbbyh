// Satu sumber kebenaran untuk tema halaman (gelap / terang).
// Dipakai App.tsx (latar halaman) dan Header.tsx (warna navbar) supaya selalu sinkron.

// Halaman yang latarnya hitam (sesuai tema futuristik TelierNews).
// Halaman lain (artikel, About, Editorial, Privacy, Login, Admin, dll) latarnya putih.
const DARK_EXACT = ['/'];
const DARK_PREFIX = [
  '/instagram', '/tiktok', '/shop', '/deep-dive', '/world',
  '/quiz', '/category/', '/timeline', '/profile', '/subscribe', '/newsletter', '/jam', '/notifikasi',
];

export const isDarkPath = (pathname: string): boolean =>
  DARK_EXACT.includes(pathname) ||
  DARK_PREFIX.some(p => pathname === p || pathname.startsWith(p.endsWith('/') ? p : `${p}/`));

export const THEME = {
  dark:  { bg: '#000000', fg: '#ffffff', border: 'rgba(255,255,255,0.12)' },
  light: { bg: '#ffffff', fg: '#111111', border: 'rgba(0,0,0,0.08)' },
};

export const themeFor = (pathname: string) => (isDarkPath(pathname) ? THEME.dark : THEME.light);

// ── TOKEN UI OVERLAY (menu hamburger, bookmark, notifikasi) ──
export const UI = {
  text:     'var(--text)',
  textDim:  'var(--dim)',
  textSoft: 'var(--dim)',
  textMute: 'var(--mute)',
  line:     'var(--line)',
  cardBg:   'var(--surface)',
  scrim:    'rgba(0,0,0,0.45)',
  blur:     'none',
  glassMenu:  'var(--bg)',
  glassSheet: 'var(--bg)',
  glassBar:   'var(--bg)',
  danger:   '#FF8A80',
  font:     "'Montserrat', sans-serif",
} as const;

// ── TOKEN TIPOGRAFI ──
export const TX = {
  title:   { fontFamily: UI.font, fontSize: '20px', fontWeight: 500, lineHeight: 1.25 },
  heading: { fontFamily: UI.font, fontSize: '17px', fontWeight: 500, lineHeight: 1.3 },
  body:    { fontFamily: UI.font, fontSize: '14px', fontWeight: 500, lineHeight: 1.6 },
  meta:    { fontFamily: UI.font, fontSize: '12px', fontWeight: 600, lineHeight: 1.4 },
  label:   { fontFamily: UI.font, fontSize: '11px', fontWeight: 700, lineHeight: 1.4 },
  desc:    { fontFamily: UI.font, fontSize: '14px', fontWeight: 400, lineHeight: 1.6, color: UI.textDim },
  action:  { fontFamily: UI.font, fontSize: '14px', fontWeight: 500, color: UI.textDim },
  tag:     { fontFamily: UI.font, fontSize: '12px', fontWeight: 500, color: '#fff' },
  num:     { fontFamily: UI.font, fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
  lightLabel: { fontFamily: UI.font, fontSize: '12px', fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#555555' },
  sec:     { fontFamily: UI.font, fontSize: '17px', fontWeight: 500, letterSpacing: '0.03em', textTransform: 'uppercase', color: UI.text },
} as const;

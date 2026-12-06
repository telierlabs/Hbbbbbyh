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

import { NavigateFunction } from 'react-router-dom';

// Catatan halaman per posisi riwayat, supaya tombol "kembali" tidak bikin bolak-balik (Shop ⇄ produk).
const stack: string[] = [];
const index = (): number => (window.history.state && window.history.state.idx) || 0;

export const remember = (path: string) => { stack[index()] = path; };

// Tombol kembali: mundur satu langkah; kalau dibuka langsung dari link, pindah ke fallback tanpa menumpuk riwayat.
export const goBack = (navigate: NavigateFunction, fallback = '/') => {
  if (index() > 0) navigate(-1);
  else navigate(fallback, { replace: true });
};

// Tombol menuju halaman induk: kalau halaman itu persis di belakang, mundur saja.
export const goTo = (navigate: NavigateFunction, path: string) => {
  if (index() > 0 && stack[index() - 1] === path) navigate(-1);
  else navigate(path, { replace: true });
};

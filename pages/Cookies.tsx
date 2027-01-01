import React from 'react';
import Doc from '../components/Doc';

const Cookies: React.FC = () => (
  <Doc title="Kebijakan Cookie" desc="Apa saja yang disimpan di perangkatmu." sections={[
    ['Apa itu cookie dan penyimpanan lokal', ['Keduanya adalah data kecil yang disimpan peramban supaya situs bisa mengingatmu saat kembali.']],
    ['Yang wajib', ['Dipakai untuk menjaga kamu tetap login lewat Firebase.']],
    ['Preferensi', ['Menyimpan tampilan terang atau gelap, filter kategori, bookmark, dan ukuran huruf.']],
    ['Statistik', ['Penanda acak untuk membedakan pengunjung baru dan lama. Tidak berisi nama atau email.']],
    ['Iklan', ['Google AdSense dan mitranya dapat memasang cookie iklan sesuai kebijakan mereka.']],
    ['Mengatur cookie', ['Kamu bisa menghapus atau memblokirnya lewat pengaturan peramban. Beberapa fitur, seperti login dan bookmark, mungkin tidak berjalan.']],
  ]} />
);

export default Cookies;

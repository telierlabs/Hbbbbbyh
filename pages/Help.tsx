import React from 'react';
import Doc from '../components/Doc';

const Help: React.FC = () => (
  <Doc title="Pusat Bantuan" desc="Jawaban untuk hal yang paling sering ditanyakan." sections={[
    ['Membaca berita', ['Buka berita dari halaman utama, kategori, atau pencarian. Artikel panjang dibagi per halaman, dan ada tombol Baca semua halaman.']],
    ['Menyimpan berita', ['Ketuk ikon bookmark di kartu berita. Daftarnya ada di ikon bookmark, lengkap dengan pencarian dan pilihan kategori.']],
    ['Memilih topik', ['Di halaman Profil, pilih kategori yang kamu mau. Halaman utama dan daftar berita akan mengikuti pilihan itu. Kosongkan untuk melihat semuanya.']],
    ['Mendengarkan dan ukuran huruf', ['Di halaman artikel ada tombol Dengarkan dan tombol Aa untuk mengatur bacaan.']],
    ['Akun dan profil', ['Login untuk mengganti nama dan foto yang tampil di komentar. Tanpa login, komentar tampil sebagai Anonim.']],
    ['Paket Gratis, Pro, dan Elite', ['Gratis: semua berita umum dan komentar. Pro: badge Pro dan tanpa banner iklan. Elite: badge Elite, tanpa banner iklan, dan bisa mengusulkan topik Deep Dive.', 'Fitur berbayar lain yang tertulis di halaman Langganan menyusul saat pembayaran aktif.']],
    ['Notifikasi dan email', ['Izinkan notifikasi untuk menerima berita penting. Kamu bisa mencabutnya kapan saja lewat pengaturan peramban.']],
    ['Menghapus data', ['Kirim permintaan ke admin@teliernews.com dari email yang terdaftar.']],
  ]} />
);

export default Help;

import React from 'react';
import { Link } from 'react-router-dom';
import Doc from '../components/Doc';
import { card } from '../components/Page';
import { UI } from '../theme';

const Privacy: React.FC = () => (
  <Doc title="Kebijakan Privasi" desc="Data apa yang kami simpan, untuk apa, dan pilihan yang kamu punya." sections={[
    ['Data akun', ['Kalau kamu login, kami menyimpan nama, alamat email, foto profil, paket, serta waktu daftar dan terakhir aktif. Nama dan foto profil tampil di komentarmu.']],
    ['Data yang kamu kirim', ['Termasuk komentar, email yang kamu daftarkan di kotak langganan, usulan topik, dan data lamaran kerja (foto, nama, email, nomor kontak, cerita, dan portofolio).']],
    ['Data kunjungan', ['Kami mencatat halaman yang dibuka, waktu, jenis perangkat, peramban, sistem operasi, negara, asal kunjungan, dan penanda acak di perangkatmu. Kalau kamu sedang login, bacaanmu juga tercatat pada akunmu.', 'Alamat IP tidak disimpan. Untuk membatasi penyalahgunaan, kami hanya menyimpan sidik acak yang dibuat darinya.']],
    ['Klik produk', ['Saat menekan tombol beli atau iklan, kami mencatat produk yang diklik, waktunya, dan email akunmu kalau sedang login.']],
    ['Penggunaan data', ['Data dipakai untuk menjalankan fitur, memahami berita apa yang dibutuhkan pembaca, mengirim notifikasi atau email yang kamu minta, dan menjaga keamanan. Kami tidak menjual data pribadi.']],
    ['Penyedia layanan', ['Kami memakai Google Firebase untuk akun dan basis data, Vercel untuk hosting, Cloudinary untuk gambar, dan Google Gemini untuk fitur AI. Pertanyaan yang kamu ketik ke Cylen AI dikirim ke Gemini, jadi jangan masukkan data pribadi.']],
    ['Iklan pihak ketiga (Google AdSense)', ['Google dan mitra iklannya dapat memakai cookie untuk menayangkan iklan berdasarkan kunjunganmu ke situs ini atau situs lain. Personalisasi bisa dimatikan di Pengaturan Iklan Google (adssettings.google.com).']],
    ['Hak kamu', ['Kamu bisa meminta salinan, perbaikan, atau penghapusan datamu lewat admin@teliernews.com dari alamat email yang terdaftar.']],
  ]}>
    <p style={{ ...card, fontSize: 14, margin: 0, color: UI.textDim }}>Soal cookie, baca <Link to="/cookies" style={{ color: UI.text }}>Kebijakan Cookie</Link>.</p>
  </Doc>
);

export default Privacy;

import React from 'react';
import Doc from '../components/Doc';

const Terms: React.FC = () => (
  <Doc title="Ketentuan Layanan" desc="Aturan yang berlaku saat kamu memakai TelierNews." sections={[
    ['Menerima ketentuan', ['Dengan membuka atau memakai TelierNews, kamu menyetujui ketentuan ini. Kalau tidak setuju, mohon berhenti memakai layanan.']],
    ['Akun', ['Sebagian fitur, seperti menyimpan nama dan foto profil, memerlukan akun. Kamu bertanggung jawab menjaga akses akunmu.', 'Pembaca tanpa akun tetap bisa membaca dan berkomentar sebagai Anonim.']],
    ['Komentar', ['Dilarang mengirim ujaran kebencian, ancaman, pelecehan, data pribadi orang lain, spam, penipuan, atau konten yang melanggar hukum Indonesia.', 'Dilarang mengaku sebagai orang lain atau sebagai redaksi. Komentar yang melanggar dapat dihapus tanpa pemberitahuan.']],
    ['Paket langganan', ['Tersedia paket Gratis, Pro, dan Elite. Rincian dan harga ada di halaman Langganan. Pembayaran di situs belum aktif, sehingga paket saat ini diatur oleh redaksi.', 'Saat pembayaran sudah aktif, ketentuan tagihan, perpanjangan, dan pembatalan akan dijelaskan sebelum kamu membayar.']],
    ['Hak kekayaan intelektual', ['Artikel, desain, dan materi TelierNews milik PT Telier News AIX, kecuali disebutkan lain. Kamu boleh membagikan tautan dan mengutip singkat dengan menyebut sumber. Menyalin utuh atau memakainya untuk tujuan komersial memerlukan izin tertulis.']],
    ['Link afiliasi dan iklan', ['Beberapa produk memakai link afiliasi. Kalau kamu membeli lewat link itu, TelierNews bisa mendapat komisi. Transaksi, pengiriman, dan garansi sepenuhnya urusan toko tujuan.']],
    ['Fitur berbasis AI', ['Cylen AI dan ringkasan poin dibuat oleh model kecerdasan buatan dan bisa keliru. Periksa kembali isi artikel dan sumbernya sebelum mengambil keputusan.']],
    ['Batas tanggung jawab', ['Informasi disajikan dengan hati-hati, tetapi bukan nasihat keuangan, hukum, atau medis. Keputusan yang kamu ambil berdasarkan konten menjadi tanggung jawabmu.']],
    ['Perubahan', ['Ketentuan dapat berubah mengikuti perkembangan layanan. Versi terbaru selalu ada di halaman ini.']],
  ]} />
);

export default Terms;

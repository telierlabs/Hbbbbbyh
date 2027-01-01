import React from 'react';
import Doc from '../components/Doc';

const Editorial: React.FC = () => (
  <Doc title="Standar dan Kebijakan Editorial" desc="Cara TelierNews memilih, menulis, dan mengoreksi berita." sections={[
    ['Prinsip utama', ['Kami menyajikan berita yang akurat, berimbang, dan bertanggung jawab, dengan berpedoman pada Kode Etik Jurnalistik.']],
    ['Verifikasi', ['Fakta, angka, dan kutipan dicek ke sumbernya sebelum terbit. Informasi yang belum bisa dipastikan ditandai dengan jelas atau tidak ditayangkan.']],
    ['Sumber', ['Kami mengutamakan dokumen resmi, pernyataan langsung, dan media tepercaya. Sumber disebutkan selama tidak membahayakan narasumber.']],
    ['Opini dan berita', ['Tulisan opini diberi label terpisah dan mewakili pandangan penulisnya.']],
    ['Penggunaan AI', ['AI dipakai sebagai alat bantu, misalnya meringkas poin, menyusun tabel dari angka di artikel, dan menjawab pertanyaan pembaca. Keputusan untuk menerbitkan tetap di tangan redaksi.']],
    ['Independensi', ['Keputusan redaksi tidak ditentukan pengiklan, mitra afiliasi, atau kepentingan politik. Konten berbayar diberi keterangan.']],
    ['Koreksi dan hak jawab', ['Kalau ada kesalahan, kirim ke editor@teliernews.com beserta tautan artikelnya. Koreksi yang terbukti benar diperbarui pada artikel dengan keterangan waktu. Pihak yang diberitakan berhak mengirim hak jawab.']],
  ]} />
);

export default Editorial;

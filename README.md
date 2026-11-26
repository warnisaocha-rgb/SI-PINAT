# SI-PINAT — Sistem Rekomendasi Jalur Peminatan Teknik Komputer UNM

Aplikasi web pendukung keputusan jalur peminatan mahasiswa Program Studi **Teknik Komputer (TEKOM) FT-UNM** menggunakan metode **Fuzzy Logic Mamdani (Centroid)** dengan **Next.js App Router + TypeScript + MySQL (XAMPP)**.

## Fitur Utama
1. **Login Terbatas Database Prodi Teknik Komputer:** Hanya akun NIM Program Studi Teknik Komputer yang terdaftar di database (`students`) yang dapat masuk; program studi lain ditolak.
2. **Panduan Awal Interaktif:** Saat pertama kali masuk (`has_seen_onboarding = 0`), sistem menampilkan tur panduan langkah demi langkah yang dapat dibuka kembali kapan saja lewat tombol **Panduan**.
3. **3 Jalur Input Transkrip Nilai (32 MK Semester 1–4):**
   - **Input Manual per Semester** dengan kolom input ganda (pilih dari daftar huruf `A`–`E` atau ketik langsung) serta status kelulusan otomatis sesuai **Peraturan Rektor UNM Nomor 2 Tahun 2025**.
   - **Import Excel (`.xlsx`)** menggunakan template resmi (`Transkrip Nilai`).
   - **Upload PDF Transkrip Digital SIAKAD** dengan deteksi otomatis apabila berkas PDF merupakan hasil scan/foto tanpa lapisan teks.
4. **Tes Kompetensi (30 Soal, 15 Menit):** Urutan soal dan opsi (`A/B/C/D`) disusun unik per akun tanpa label kategori peminatan, dilengkapi perpindahan soal otomatis setelah memilih jawaban.
5. **Dasbor Hasil Podium & Surat Rekomendasi Resmi:** Setelah tes selesai, skor tes dikunci permanen di `student_test_scores`. Mahasiswa tetap dapat:
   - Melihat peringkat peminatan dengan tampilan podium (Peringkat #1 di tengah), rincian kurva & aturan Fuzzy Mamdani, serta arsip nilai 32 MK.
   - Mengedit nilai transkrip dan menghitung ulang rekomendasi otomatis memakai skor tes yang sudah terkunci.
   - Mengunduh atau mencetak **Surat Rekomendasi PA (`.pdf`)** berkop resmi JTIK FT-UNM.
   - Menghapus riwayat nilai untuk pengisian ulang tanpa membuka kembali soal tes.

## Cara Menjalankan Secara Lokal (Node.js + MySQL XAMPP)

1. Pastikan **Node.js (>= 20)** dan **MySQL di XAMPP** aktif (`127.0.0.1:3306`).
2. Pasang dependensi proyek:
   ```bash
   npm install
   ```
3. Salin `.env.example` menjadi `.env`, lalu sesuaikan konfigurasi MySQL dan `SESSION_SECRET` bila perlu:
   ```bash
   copy .env.example .env
   ```
4. Buat tabel database dan isi data awal mahasiswa:
   ```bash
   npm run db:setup
   ```
5. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
   Atau di Windows jalankan langsung `start_sipinat.bat`. Buka `http://localhost:3000`.

## Pengujian & Verifikasi Build
```bash
npm run typecheck
npm test
npm run build
```

## Menambah Daftar Mahasiswa TEKOM
Edit berkas `src/data/students_seed.json`, lalu jalankan ulang:
```bash
npm run db:setup
```

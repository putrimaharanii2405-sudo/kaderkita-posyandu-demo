# Alur Posyandu: Prototipe Rekomendasi KaderKita

Prototype web fungsional untuk demonstrasi skripsi Putri Maharani.

**Satu sasaran, satu kunjungan, data dilanjutkan secara bertahap antarmeja.** Prototipe ini bukan KaderKita resmi, bukan aplikasi klinis, bukan sistem pelaporan resmi, dan tidak terhubung ke data penduduk. Hanya gunakan profil demo yang tersedia dan angka fiktif.

## 1. Dasar rancangan

Rancangan mengikuti lima langkah pelayanan pada Panduan Pengelolaan Posyandu Bidang Kesehatan (Kementerian Kesehatan RI, 2023b, hlm. 22–25): pendaftaran, penimbangan/pengukuran/deteksi dini risiko, pencatatan, pelayanan kesehatan, penyuluhan kesehatan. Tahap pelayanan dapat disesuaikan dengan kondisi lokal. Pada aplikasi asli yang terdokumentasi dalam tangkapan layar KaderKita, terdapat pemilihan tanggal kegiatan Posyandu, kelompok siklus hidup, pencarian warga/identitas dan rekap data. Prototipe mempertahankan gagasan tersebut secara fungsional, dengan antarmuka web yang berbeda, bukan menyalin tampilan aplikasi resmi.

Temuan Bab 5 dan diskusi internal pada laporan PBL 3 memberi dasar kebutuhan mengurangi pengisian berulang serta meneruskan catatan dari meja ke meja. Status/checklist antarmeja masih merupakan rancangan usulan, bukan fitur yang telah dipastikan ada atau telah diuji dalam KaderKita asli.

| Meja | Proses usulan |
| --- | --- |
| 1 Pendaftaran | Pilih profil fiktif, konfirmasi identitas, buat satu kode kunjungan PG-xxx. |
| 2 Pengukuran | Isi hasil pengukuran sesuai kelompok siklus hidup contoh. |
| 3 Pencatatan | Tinjau hasil meja 2 yang sudah tersimpan, tanpa mengetik ulang, konfirmasi atau kembalikan untuk koreksi. |
| 4 Pelayanan kesehatan | Catat status pelayanan dan contoh hasil tambahan jika relevan. |
| 5 Penyuluhan | Catat topik edukasi, tindak lanjut, dan selesaikan kunjungan. |
| Ringkasan | Tampilkan antrean, catatan tertunda, kunjungan selesai, dan rekap CSV simulasi. |

Data demografi contoh disediakan untuk ibu hamil/menyusui, bayi dan balita, anak dan remaja, dewasa serta lansia. Formulir sengaja disederhanakan, bukan seluruh paket pelayanan klinis. Angka pengukuran hanya untuk ilustrasi; aplikasi tidak menentukan diagnosis atau interpretasi klinis.

## 2. Jalankan di laptop (Windows, macOS atau Linux)

1. Unduh paket ZIP, lalu klik kanan > Extract All / Ekstrak Semua.
2. Instal Node.js versi LTS (minimal Node 20) dari https://nodejs.org/ jika belum ada.
3. Buka folder hasil ekstraksi kaderkita-meja (folder yang berisi package.json, README.md, public, dan api).
4. Di Windows, klik kanan ruang kosong pada folder > Open in Terminal, atau ketik cmd pada address bar File Explorer lalu Enter.
5. Jalankan perintah berikut:

    npm start

6. Buka http://localhost:3000 di browser.
7. Jika ingin menjalankan pengujian model dan API, buka terminal lain pada folder yang sama, lalu jalankan:

    npm test

Tidak ada dependensi eksternal yang perlu diinstal. Jangan membuka public/index.html langsung dengan klik dua kali: aplikasi memakai JavaScript module dan server lokal.

Jika port 3000 sudah digunakan, pada PowerShell:

    $env:PORT="3001"
    npm start

Kemudian buka http://localhost:3001.

## 3. Contoh demonstrasi lengkap

1. Pada Ringkasan, klik **Mulai simulasi dari kosong** untuk mengosongkan data fiktif contoh (opsional).
2. Pilih **Meja 1**. Pilih Sasaran Demo 06, centang konfirmasi, lalu **Daftarkan & lanjut meja 2**.
3. Catat kode PG yang muncul. Kode ini tetap sama sampai selesai.
4. Di **Meja 2**, klik Isi data contoh atau masukkan angka contoh sendiri. Klik Simpan & lanjut ke meja 3.
5. Di **Meja 3**, tunjukkan bahwa berat badan dan tinggi badan sudah tampil dari catatan meja 2. Centang pemeriksaan dan lanjutkan. Untuk mendemonstrasikan koreksi, gunakan Kembalikan ke meja 2 sebelum konfirmasi.
6. Di **Meja 4**, pilih status pelayanan. Nilai tambahan hanya opsional untuk kelompok contoh yang relevan. Lanjutkan.
7. Di **Meja 5**, pilih edukasi dan tindak lanjut, centang kelengkapan, lalu klik Selesaikan kunjungan.
8. Ringkasan menunjukkan lima meja selesai. Tidak ada salinan kunjungan baru. CSV hanya rekap simulasi, bukan laporan resmi.

Tombol Tandai tertunda tidak menyimpan isian yang belum dikonfirmasi. Catatan tetap dalam antrean meja tersebut. Kader dapat melanjutkan ketika siap.

## 4. Unggah kode ke GitHub melalui browser

1. Masuk ke https://github.com/ dengan akun sendiri.
2. Klik ikon + > New repository. Gunakan nama misalnya alur-posyandu-demo. Pilih Private bila ingin kode privat. Akses penguji nantinya melalui URL Vercel, bukan repo.
3. Buat repository kosong. Jangan unggah file skripsi, PDF wawancara, tangkapan layar aplikasi asli, atau data penelitian.
4. Klik Upload files (atau Add file > Upload files).
5. Buka folder kaderkita-meja hasil ekstraksi. Unggah **isi di dalamnya**, termasuk folder public, api, tests, dan file konfigurasi package.json, server.mjs, vercel.json, README.md. Pastikan struktur folder tidak berubah.
6. Klik Commit changes. Jika .gitignore/.env.example tidak terlihat, tidak masalah untuk demo awal; jangan pernah unggah file .env berisi kredensial.

Struktur repo sesudah unggah:

    alur-posyandu-demo/
      api/
        session.js
      public/
        index.html
        styles.css
        app.js
        model.js
      tests/
        api.test.js
        model.test.js
      .env.example
      .gitignore
      package.json
      README.md
      server.mjs
      vercel.json

## 5. Deploy ke Vercel agar penguji bisa membuka web

1. Masuk ke https://vercel.com/ atau langsung https://vercel.com/new
2. Hubungkan akun GitHub yang berisi repositori tadi (izinkan repository yang diperlukan).
3. Pilih Import untuk alur-posyandu-demo.
4. Di Configure Project, Framework Preset: Other. Root Directory: folder akar repository yang berisi package.json. Output Directory: public (sudah diset di vercel.json). Build Command: kosong/tidak perlu.
5. Klik Deploy dan tunggu proses selesai.
6. Buka Visit/production URL yang benar-benar ditampilkan Vercel. Jangan menebak nama domain.
7. Uji di tab incognito atau perangkat lain: buka URL tanpa login, pastikan antarmuka muncul. Jika ada Vercel Authentication/Deployment Protection di project produksi, sesuaikan pengaturan akses sesuai pilihanmu supaya penguji dapat membuka URL. Jangan melonggarkan pengaturan project lain.

**Pada tahap ini tiap penguji dapat menjalankan simulasi sendiri, tetapi mode lokal tidak membagikan data antardevice.** Data lokal bertahan pada browser yang sama; mode ini cukup untuk demo mandiri.

Dokumentasi resmi: https://vercel.com/docs/git dan https://vercel.com/docs/builds/configure-a-build

## 6. Supaya catatan benar-benar dapat diteruskan di laptop/HP berbeda

### A. Uji terlebih dahulu di laptop

Saat menjalankan npm start, server pengembangan sudah menyimpan sesi bersama di memori. Klik **Sesi lintas perangkat > Buat sesi bersama**. Klik tombol tersebut lagi untuk menampilkan tautan masing-masing meja. Buka meja 1 dan 2 di dua tab atau jendela browser berbeda. Daftarkan sasaran demo di meja 1. Tab meja 2 pada sesi yang sama dapat melihat antrean dalam beberapa detik.

Untuk dua perangkat di Wi-Fi yang sama, dapat menjalankan server lokal pada seluruh interface (HOST=0.0.0.0):

    $env:HOST="0.0.0.0"
    npm start

Gunakan alamat IP LAN laptop server (lihat ipconfig) dengan port 3000 di perangkat kedua. Firewall mungkin perlu mengizinkan jaringan privat; jangan membuka port ke internet. Untuk situs publik, gunakan langkah B.

### B. Aktifkan database demo di Vercel (opsional, diperlukan untuk lintas perangkat publik)

1. Setelah deployment awal berhasil, buka https://vercel.com/marketplace/upstash
2. Pilih **Upstash for Redis** dan sambungkan ke project Vercel alur-posyandu-demo. Pilih paket sesuai kebutuhan dan cek batas/biayanya. Jangan memilih paket berbayar tanpa mempertimbangkan tagihan.
3. Buat atau pilih database demonstrasi, lalu hubungkan ke project dan environment Production.
4. Periksa Settings > Environment Variables. Kode mendukung:
   - UPSTASH_REDIS_REST_URL
   - UPSTASH_REDIS_REST_TOKEN
   - atau KV_REST_API_URL dan KV_REST_API_TOKEN.
   Integrasi biasanya menambahkan variabel ini. Apabila belum ada, masukkan REST URL serta REST Token read/write dari dashboard Upstash sendiri. Jangan menaruh token di kode, chat, README, atau public/; jangan gunakan token read-only untuk menulis.
5. Buat deployment baru (redeploy) agar environment baru digunakan.
6. Buka website production. Klik **Sesi lintas perangkat > Buat sesi bersama**. Setelah masuk ke sesi, klik **Sesi lintas perangkat** lagi dan bagikan tautan masing-masing meja.
7. Contoh: laptop A membuka tautan meja 1; HP B membuka tautan meja 2 dari sesi yang sama. Setelah pendaftaran tersimpan, HP B melihat antrean baru saat refresh otomatis (sekitar 2,5 detik ketika tab aktif dan tidak sedang mengisi form). Pengisian di HP B memperbarui catatan yang sama pada meja 3.

Sesi bersama memakai pengenal acak di URL, bukan nama/NIK. Setiap pemegang tautan sesi dapat mengubah data demo. Sesi disimpan dengan masa berlaku 24 jam sejak penulisan terakhir, kemudian dapat kembali pada data contoh. Server lokal menyimpan sesi di memori (hilang ketika server dihentikan). Vercel menyimpan data di Redis, bukan memori serverless. Karena ini demo publik tanpa otentikasi pengguna dan rate limit produksi, jangan gunakan data riil; bagikan hanya tautan sesi demo yang diperlukan, pantau kuota database, dan hentikan/lepaskan integrasi bila demo selesai.

Dokumentasi: https://vercel.com/docs/redis dan https://vercel.com/marketplace/upstash

## 7. Peta kode

- public/index.html: struktur halaman
- public/styles.css: desain responsif yang berbeda dari aplikasi asli
- public/app.js: antarmuka, pencarian, antrean, formulir, riwayat, dan sinkronisasi
- public/model.js: aturan satu kunjungan, tahapan, contoh kelompok siklus hidup, validasi data
- api/session.js: fungsi serverless Vercel, kontrol versi perubahan dan penyimpanan Redis
- server.mjs: server lokal tanpa dependensi
- tests/: pengujian model dan penggunaan dua klien API

## 8. Batas akademik

Sebut hasil ini sebagai **prototipe fungsional rancangan konseptual pencatatan bertahap antarmeja**, bukan aplikasi KaderKita resmi atau sistem yang sudah diterapkan. Penelitian tidak menguji efektivitas, kegunaan, kualitas data, keamanan klinis, atau integrasi pelaporan. Dukungan pengisian langsung merupakan usulan untuk mengurangi kebutuhan pemindahan data dari kertas, tidak untuk menghapus catatan manual yang masih diwajibkan pedoman. Sinkronisasi hanya berlaku dalam prototipe; tidak ada koneksi SATUSEHAT, ASIK, Sayang Warga, maupun KaderKita resmi.

Hasil uji kode: aturan lima tahap, pencegahan pendaftaran ganda, koreksi, validasi, pengosongan data, serta dua klien API pada sesi yang sama telah diuji menggunakan Node.js. Browser rendering dan deployment Vercel/Upstash riil perlu diuji setelah diunggah oleh pengguna.

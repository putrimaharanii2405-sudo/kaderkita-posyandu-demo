# KaderKita Multi-Meja — GitHub + Vercel + Supabase

Prototipe fungsional konseptual untuk skripsi. Gunakan **data fiktif**, bukan data warga asli. Tidak perlu instal Node.js atau terminal untuk menerbitkan website lewat Vercel.

## 1 — GitHub: unggah kode

1. Ekstrak ZIP, buka folder kaderkita-supabase.
2. Buka https://github.com/new dan masuk.
3. Repository name: kaderkita-posyandu-demo. Pilih Private.
4. Klik Create repository. Pada repo kosong, klik uploading an existing file (atau Add file > Upload files).
5. Dari dalam folder kaderkita-supabase, pilih semua isinya (bukan ZIP atau folder luar) dan seret ke halaman GitHub. Pastikan folder api dan public serta file package.json, vercel.json terlihat di akar repo.
6. Klik Commit changes.

## 2 — Supabase: buat database

1. Buka https://supabase.com/dashboard dan masuk. Klik New project.
2. Project name: kaderkita-demo; buat password database, pilih region terdekat bila tersedia, cek plan/biaya, klik Create new project. Tunggu hingga siap.
3. Di sidebar pilih SQL Editor, klik New query. Buka file supabase-setup.sql dari ZIP menggunakan Notepad, salin seluruh isi, tempel ke SQL Editor. Klik Run.
4. Jika sukses, Table Editor akan menampilkan posyandu_demo_sessions. Isinya masih kosong, ini normal.
5. Klik Connect di dashboard atau Settings > Data API untuk mencari Project URL (format https://...supabase.co).
6. Klik Settings > API Keys. Gunakan Secret key (sb_secret_...), bukan Publishable key. Jika perlu buat secret key baru. Kode juga mendukung key lama service_role (JWT) jika proyek belum memiliki secret key baru.
7. Jangan unggah kunci ke GitHub, masukkan ke chat, atau bagikan tangkapan layar yang memuat kunci. Simpan sementara secara aman untuk langkah 3.

## 3 — Vercel: hubungkan dan terbitkan

1. Buka https://vercel.com/new, masuk dengan GitHub. Izinkan akses ke repository baru.
2. Klik Import pada kaderkita-posyandu-demo.
3. Framework Preset: Other. Root Directory: ./ (biarkan default). Output Directory: public (sudah diatur). Build Command: kosong, jika perlu aktifkan Override dan kosongkan.
4. Di bagian Environment Variables, tambahkan dua baris:
   - SUPABASE_URL : Project URL dari Supabase.
   - SUPABASE_SECRET_KEY : Secret key Supabase. Jika memakai legacy service_role key, key itu juga diterima pada nama ini.
   Masukkan nilainya langsung ke Vercel dan jangan menambahkan NEXT_PUBLIC_.
5. Klik Deploy. Tunggu sampai selesai. Klik Visit atau buka Production URL dari Vercel.
6. Apabila sudah terlanjur Deploy sebelum memasukkan variabel, buka project Settings > Environment Variables, tambahkan dua baris tersebut (untuk Production), lalu Deployments > Redeploy. Perubahan variabel baru berlaku pada deployment baru.

## 4 — Cara membuktikan alur antarmeja

1. Buka URL Vercel, klik Sesi lintas perangkat, lalu Buat sesi bersama.
2. Klik Sesi lintas perangkat sekali lagi untuk melihat tautan Meja 1, Meja 2, dan seterusnya. Bagikan tautan sesi yang sama ke perangkat berbeda.
3. Di perangkat A (Meja 1), pilih Sasaran Demo 06, centang identitas, lalu daftarkan.
4. Di perangkat B (Meja 2), setelah beberapa detik, kunjungan PG yang sama akan muncul di antrean. Isi contoh BB dan TB lalu simpan.
5. Buka Meja 3, lihat pengukuran yang telah muncul tanpa input ulang. Centang verifikasi lalu lanjutkan sampai meja 5. Ringkasan memperlihatkan 5/5 tahap selesai.
6. Di Supabase Table Editor, tabel posyandu_demo_sessions akan berisi data sesi. Jangan gunakan data asli.

Mode lokal tanpa sesi bersama hanya membagikan data pada tab browser yang sama. Sesi bersama menggunakan Vercel Function + Supabase agar catatan berlanjut di perangkat berbeda. Pemegang tautan sesi dapat membaca dan mengubah data fiktif. Sesi aktif selama 24 jam sejak penulisan terakhir; baris yang telah kedaluwarsa dapat tetap berada di tabel sampai sesi dibuat ulang/dihapus. Demo belum memiliki autentikasi petugas atau pengaturan kuota/rate limit produksi. Hentikan penggunaan setelah sidang jika tidak dibutuhkan.

## Jika gagal

- Database belum terhubung: cek dua Environment Variables dan apakah SQL setup sudah berhasil dijalankan, kemudian Redeploy.
- Repo tidak muncul: pastikan Vercel dihubungkan ke akun GitHub dan diberi akses ke repo Private yang digunakan.
- Website 404: periksa repo berisi api/, public/, package.json dan vercel.json di akar, bukan di dalam folder ekstra. Pilih Framework Other, root ./ dan output public.
- Data tidak muncul di perangkat lain: kedua perangkat harus menggunakan tautan sesi yang sama, bukan hanya membuka URL utama. Tunggu refresh otomatis ketika tab aktif.
- Jangan kirim screenshot yang menampilkan key asli.

## Catatan bagi penguji

Prototipe mengikuti konsep lima langkah pelayanan pada Panduan Pengelolaan Posyandu Bidang Kesehatan (Kemenkes RI, 2023b, hlm. 22–25), dengan catatan kunjungan dilanjutkan antarmeja. Formulir hanya menggunakan data contoh yang disederhanakan dan tidak menentukan diagnosis klinis. Prototipe bukan produk resmi KaderKita, tidak terhubung ke database warga atau sistem pelaporan Kementerian Kesehatan, dan tidak membuktikan efektivitas rekomendasi terhadap kualitas data.

## Opsional: jalankan di laptop

Jika memiliki Node.js minimal versi 20, buka terminal pada folder yang berisi package.json dan jalankan npm start. Buka http://localhost:3000. npm test menjalankan delapan pengujian kode. Server lokal menggunakan penyimpanan memori untuk demonstrasi, bukan Supabase. Pengujian adapter Supabase memakai respons REST tiruan; deployment dan penggunaan project Supabase sungguhan belum diuji.

Dokumentasi resmi:
- https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://vercel.com/docs/git
- https://vercel.com/docs/environment-variables/managing-environment-variables

# KosKu di XAMPP

Website ini berjalan dengan PHP di Apache XAMPP dan menyimpan akun serta data aplikasi di MySQL/MariaDB.

## Menjalankan website ini

1. Pastikan XAMPP terpasang dan MySQL berjalan di XAMPP Control Panel.
2. Impor `database.sql` melalui `http://localhost/phpmyadmin`. File ini membuat database terpisah bernama `kosku_workspace`, jadi database aplikasi XAMPP lain tidak diubah.
3. Buka website dengan klik dua kali `start-kosku.bat`. Launcher menyalin proyek ini ke `C:\xampp\htdocs\kosku` (mengganti isi folder tujuan), menjalankan Apache XAMPP jika perlu, memastikan database bisa diakses, lalu membuka website di browser. Website bisa dibuka lagi di `http://localhost/kosku/`.

Apache dan MySQL XAMPP harus tersedia; MySQL harus berjalan sebelum launcher dibuka. Launcher akan memberi tahu jika Apache atau database belum siap. Konfigurasi database XAMPP umum (`127.0.0.1:3306`, user `root`, tanpa kata sandi) tersedia di `config.php`. Jika konfigurasi MySQL berbeda, atur variabel lingkungan `KOSKU_DB_HOST`, `KOSKU_DB_PORT`, `KOSKU_DB_NAME`, `KOSKU_DB_USER`, dan `KOSKU_DB_PASSWORD`.

## Dashboard admin

1. Buat akun biasa lewat `http://localhost/kosku/register.html`.
2. Di phpMyAdmin, pilih database `kosku_workspace`, buka tab SQL, lalu berikan peran admin kepada akun tersebut. Ganti email contoh dengan email yang didaftarkan:

   ```sql
   UPDATE users SET role = 'admin' WHERE email = 'admin@contoh.com';
   ```

3. Keluar lalu masuk kembali agar sesi memuat peran baru. Buka `http://localhost/kosku/admin.php`.

Dashboard menampilkan ringkasan akun, pemilik, listing yang menunggu persetujuan, dan ulasan. Tombol **Pasang Kos** hanya tampil untuk akun pemilik yang masuk. Listing baru otomatis berstatus menunggu dan tidak ditampilkan kepada pencari kos sampai admin memilih **Setujui**. Admin juga dapat menolak atau menghapus listing serta menghapus ulasan. Pembuatan admin sengaja tidak tersedia dari formulir pendaftaran.

Akun memakai `password_hash` PHP. Saat mendaftar, simpan kode pemulihan yang ditampilkan satu kali; kode itu diperlukan untuk mengubah kata sandi yang terlupa dan hanya bisa digunakan sekali. Kode tersimpan dalam bentuk hash di server. Akun lama tanpa kode dapat membuatnya dengan mengeklik nama akun setelah masuk dan menyetujui konfirmasi. Saat memperbarui profil, kode baru ditampilkan dan menggantikan kode sebelumnya. Simpan kode terbaru di tempat aman sebelum keluar.

Listing dan ulasan dibagikan oleh website ini; favorit serta chat tersimpan per akun/browser. Pesan chat dikirim ke inbox pemilik listing yang memiliki akun pemilik. Ini konfigurasi pengembangan lokal, bukan server produksi.

## Deploy statis ke GitHub Pages

Situs dapat dipublikasikan sebagai frontend statis melalui GitHub Pages. Pencarian, favorit, ulasan demo, dan akun demo menggunakan penyimpanan browser (`localStorage`).

Fitur PHP/MySQL (`api.php`, `admin.php`, dan database SQL) tidak berjalan di GitHub Pages. Untuk menggunakan akun lintas perangkat dan dashboard admin, deploy versi PHP ke hosting yang mendukung PHP dan MySQL.

Kode pemulihan pada akun demo GitHub Pages juga hanya berlaku di browser/perangkat tempat akun dibuat; itu bukan pemulihan akun server lintas perangkat.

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

Akun memakai `password_hash` PHP. Pengguna yang lupa kata sandi dapat mengirim permintaan melalui chat admin di halaman masuk. Admin harus memverifikasi identitas pemilik akun sebelum menerbitkan kode reset sekali pakai yang berlaku 15 menit. Pengguna yang masih masuk tetap dapat mengganti kata sandi dari menu profil.

Listing dan ulasan dibagikan oleh website ini; favorit serta chat tersimpan per akun/browser. Pada hosting PHP/MySQL, percakapan mendukung balasan dua arah dan diperbarui setiap lima detik saat chat terbuka. Chat hanya dapat dimulai pada listing yang terhubung ke akun pemilik terdaftar. Foto dan voice note disimpan sebagai media inline dengan batas ukuran; berbagi lokasi memerlukan HTTPS dan izin lokasi browser. Chat lintas akun tidak tersedia pada GitHub Pages yang statis.

## Deploy statis ke GitHub Pages

Situs dapat dipublikasikan sebagai frontend statis melalui GitHub Pages. Pencarian, favorit, ulasan demo, dan akun demo menggunakan penyimpanan browser (`localStorage`).

Fitur PHP/MySQL (`api.php`, `admin.php`, dan database SQL) tidak berjalan di GitHub Pages. Untuk menggunakan akun lintas perangkat dan dashboard admin, deploy versi PHP ke hosting yang mendukung PHP dan MySQL.

GitHub Pages tidak menjalankan PHP/MySQL, sehingga chat admin dan reset kata sandi lintas akun tidak tersedia pada versi statis. Gunakan versi PHP yang terhubung ke server KosKu untuk meminta bantuan admin. Pengguna demo masih dapat mengganti kata sandi dari menu profil pada browser/perangkat tempat akun dibuat.

## Menjalankan versi online dengan anggaran Rp0

GitHub tetap menjadi tempat sumber kode, tetapi GitHub Pages hanya melayani file statis dan tidak menjalankan PHP/MySQL. Salah satu opsi gratis yang menyatakan mendukung PHP, MySQL, SSL, dan subdomain gratis adalah [InfinityFree](https://www.infinityfree.com/). Dengan opsi ini, URL aplikasi memakai subdomain dari penyedia hosting, bukan URL `github.io`. Paket gratis dapat memiliki batas penggunaan dan tidak memberi jaminan operasional seperti hosting berbayar; tinjau ketentuan penyedia sebelum memakai data pengguna sungguhan.

1. Buat akun InfinityFree dan pilih subdomain gratis. Aktifkan SSL/HTTPS pada panel hosting sebelum menerima akun pengguna.
2. Buat database MySQL dari panel. Catat host, nama database, nama pengguna, dan kata sandi secara privat. Jangan kirim atau commit kredensial tersebut.
3. Pilih database yang dibuat di phpMyAdmin hosting, lalu impor `database.hosting.sql`. File ini membuat tabel tanpa mencoba membuat database baru.
4. Buat `config.local.php` berdasarkan `config.example.php`, lalu isi kredensial database hosting. File `config.local.php` diabaikan Git; jangan unggah ke repositori.
5. Unggah file aplikasi (`.php`, `.html`, `.css`, `.js`, dan `owner-avatar.svg`) ke direktori web utama akun hosting. Unggah `config.local.php` secara langsung lewat panel/file manager hosting. Jangan unggah `.git`, `.github`, `docs`, file SQL, atau `config.example.php`.
6. Pastikan halaman dibuka melalui HTTPS, lalu uji `https://SUBDOMAIN-ANDA/api.php?action=session` dan alur daftar/masuk. Buat backup database berkala melalui panel hosting.

Deploy ini saat ini dilakukan manual melalui file manager/FTP agar kata sandi FTP dan database tidak perlu disimpan di GitHub Actions. GitHub tetap sumber kode; setiap rilis perlu diunggah ke hosting. Database hosting dimulai kosong: akun dan data XAMPP lokal tidak ikut tersalin otomatis. GitHub Pages, jika masih aktif, tetap merupakan frontend statis dan bukan backend aplikasi.

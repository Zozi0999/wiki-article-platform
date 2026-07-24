# Ensiklo — Platform Artikel (demo)

Platform penerbitan artikel dengan tata letak terinspirasi gaya ensiklopedia daring (skin Vector 2022), dibuat dengan **HTML/CSS/JavaScript murni** — tanpa framework, tanpa proses build. Seluruh konten (logo, nama, teks) adalah placeholder orisinal, bukan salinan dari Wikipedia.

## Pilihan teknologi

- **Frontend:** HTML + CSS + vanilla JavaScript (SPA berbasis hash-routing `#/...`).
- **Penyimpanan:** `localStorage` di peramban — dipilih agar proyek bisa langsung dijalankan tanpa server/database. Cocok untuk demo/prototipe satu pengguna.
- Jika nanti perlu multi-pengguna atau data persisten lintas perangkat, lapisan `Store` di `app.js` bisa diganti dengan pemanggilan `fetch()` ke REST API (misalnya Node.js + Express + SQLite/Postgres) tanpa mengubah tampilan.

## Cara menjalankan

Tidak perlu instalasi apa pun. Pilih salah satu:

**Opsi 1 — buka langsung**
Klik dua kali `index.html`, atau buka lewat peramban:
```
file:///C:/Users/user/wiki-article-platform/index.html
```

**Opsi 2 — server statis lokal (disarankan, agar upload gambar & routing hash bekerja konsisten)**
```bash
cd wiki-article-platform
npx serve .
# atau
python -m http.server 8080
```
Lalu buka `http://localhost:8080` (atau port yang ditampilkan).

## Struktur berkas

```
wiki-article-platform/
├── index.html   # struktur halaman: header, sidebar, kontainer #app
├── style.css    # tema terang/gelap, layout mp-box, responsif
├── app.js       # router, render halaman, markdown parser, penyimpanan
└── README.md
```

## Fitur

- **Header**: tombol hamburger (buka/tutup sidebar di mobile), logo/nama situs, kolom pencarian dengan saran langsung, tombol ganti tema terang/gelap.
- **Sidebar**: Navigasi (Beranda, Daftar Isi, Artikel Acak, Tentang) dan Kontribusi (Bantuan, Unggah Artikel, Perubahan Terbaru).
- **Beranda**: kotak "Artikel Pilihan Hari Ini" (gambar mengambang + ringkasan), "Tahukah Anda…", "Berita Terkini", "Pada Hari Ini" — masing-masing dengan warna pastel berbeda.
- **Unggah Artikel**: judul, kategori, ringkasan, editor Markdown ringan dengan toolbar (tebal/miring/judul/daftar/tautan/gambar) + tombol pratinjau, unggah gambar pendukung (disimpan sebagai base64), opsi tandai sebagai artikel pilihan.
- **Daftar Isi**: daftar semua artikel dengan filter kategori.
- **Detail artikel**: tipografi bersih (heading, paragraf, gambar+caption, daftar), tombol hapus.
- **Pencarian**: mencari judul, ringkasan, dan isi artikel.
- **Perubahan Terbaru**: log artikel yang dibuat/dihapus.
- **Responsif**: sidebar menjadi drawer di layar sempit, grid kotak beranda menjadi satu kolom.

## Data awal (seed)

Saat pertama kali dibuka, situs otomatis mengisi 5 artikel contoh (fiktif, lintas kategori) agar tampilan beranda dan daftar isi tidak kosong. Data ini hanya dibuat sekali — menghapus artikel tidak akan memunculkannya kembali kecuali `localStorage` peramban dikosongkan.

## Batasan yang perlu diketahui

- Data tersimpan per-peramban/perangkat (tidak sinkron antar perangkat).
- Gambar disimpan sebagai base64 di `localStorage`, yang punya batas kapasitas (~5-10MB tergantung peramban) — cocok untuk demo, kurang cocok untuk produksi dengan banyak gambar besar.
- Tidak ada autentikasi pengguna; siapa pun yang membuka situs bisa mengunggah/menghapus artikel (sesuai untuk demo lokal, perlu ditambah backend + auth untuk multi-pengguna nyata).
# wiki-article-platform

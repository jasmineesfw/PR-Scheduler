# PR Scheduler 📚

Website penjadwalan pekerjaan rumah berbasis web dengan integrasi Google Spreadsheet.

## Struktur File

```
├── index.html              # Halaman utama aplikasi
├── style.css               # Custom CSS tambahan
├── script.js               # Logika JavaScript utama
├── google-apps-script.js   # Kode untuk Google Apps Script (backend)
└── README.md               # Dokumentasi ini
```

---

## Cara Menjalankan (Mode Demo)

Cukup buka `index.html` di browser. Aplikasi akan berjalan dengan data contoh lokal tanpa perlu koneksi ke Google Sheets.

---

## Cara Menghubungkan ke Google Spreadsheet

### Langkah 1 — Siapkan Google Spreadsheet

1. Buka [Google Sheets](https://sheets.google.com) dan buat spreadsheet baru
2. Beri nama sheet: **Sheet1**
3. Biarkan kosong — header akan dibuat otomatis oleh script

### Langkah 2 — Deploy Google Apps Script

1. Di spreadsheet, klik **Extensions > Apps Script**
2. Hapus semua kode default di editor
3. Buka file `google-apps-script.js` dari project ini
4. Copy seluruh isinya dan paste ke Apps Script Editor
5. Klik **Save** (ikon disket atau Ctrl+S)

### Langkah 3 — Deploy sebagai Web App

1. Klik **Deploy > New Deployment**
2. Klik ikon ⚙️ di sebelah "Select type", pilih **Web App**
3. Isi konfigurasi:
   - **Description**: PR Scheduler API
   - **Execute as**: Me
   - **Who has access**: Anyone
4. Klik **Deploy**
5. Klik **Authorize access** dan ikuti langkah otorisasi
6. **Copy URL** yang muncul (format: `https://script.google.com/macros/s/AKfycb.../exec`)

### Langkah 4 — Hubungkan ke Aplikasi

1. Buka file `script.js`
2. Temukan bagian `CONFIG` di baris atas:

```javascript
const CONFIG = {
  APPS_SCRIPT_URL: 'GANTI_DENGAN_URL_APPS_SCRIPT_KAMU',
  DEMO_MODE: true,
  URGENT_HOURS: 24,
};
```

3. Ganti `'GANTI_DENGAN_URL_APPS_SCRIPT_KAMU'` dengan URL yang kamu copy
4. Ubah `DEMO_MODE: true` menjadi `DEMO_MODE: false`
5. Simpan file dan refresh browser

### Langkah 5 — Verifikasi

Coba tambahkan PR baru. Jika berhasil, data akan muncul di Google Spreadsheet kamu secara real-time.

---

## Fitur Aplikasi

| Fitur | Keterangan |
|-------|-----------|
| ➕ Tambah PR | Form dengan validasi input |
| ✏️ Edit PR | Edit data PR yang sudah ada |
| 🗑️ Hapus PR | Konfirmasi sebelum menghapus |
| ✅ Checklist | Tandai PR selesai/belum selesai |
| 🔍 Filter | Filter berdasarkan status |
| 📊 Sort | Urutkan berdasarkan deadline atau nama |
| ⚠️ Notifikasi | Highlight deadline dekat (< 24 jam) |
| 🔴 Terlambat | Highlight PR yang sudah lewat deadline |

---

## Konfigurasi

Di `script.js`, kamu bisa mengubah:

```javascript
const CONFIG = {
  APPS_SCRIPT_URL: '...',  // URL Google Apps Script
  DEMO_MODE: true,          // true = data lokal, false = Google Sheets
  URGENT_HOURS: 24,         // Batas jam untuk notifikasi "deadline dekat"
};
```

---

## Teknologi

- **HTML5** — Struktur halaman
- **Tailwind CSS** — Styling utama (via CDN)
- **Vanilla JavaScript** — Logika aplikasi
- **Google Apps Script** — Backend API
- **Google Spreadsheet** — Database

---

## Catatan Penting

- Saat pertama kali deploy Apps Script, kamu perlu memberikan otorisasi akses ke Google Sheets
- Jika mendapat error CORS, pastikan deployment Apps Script menggunakan **"Anyone"** untuk akses
- Setiap kali mengubah kode Apps Script, buat **New Deployment** (bukan update) agar URL tetap valid

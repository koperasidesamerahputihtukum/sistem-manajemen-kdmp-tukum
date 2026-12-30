# KOPRIMA — KDMP Tukum

Sistem Manajemen Koperasi Desa Merah Putih Tukum. Aplikasi desktop Windows berbasis Electron, React, TypeScript, dan SQLite. Dirancang local-first dan dapat digunakan tanpa koneksi internet.

## Prinsip
- Satu akun Admin.
- Database SQLite lokal di direktori data pengguna.
- Tidak menggunakan Supabase/Firebase/cloud database.
- Tidak ada modul kasir/POS atau simpan pinjam.
- Backup dan pemulihan data lintas laptop.
- Modul persuratan, keanggotaan, pencatatan penjualan, persediaan, administrasi usaha, laporan, dan dokumentasi.

## Persiapan pengembangan
- Node.js LTS
- npm
- Windows 10/11 64-bit

## Menjalankan
```bash
npm install
npm run dev
```

## Build installer Windows
```bash
npm run build
```

Installer akan dihasilkan pada folder `release/`.

## Lokasi data
Data disimpan pada direktori userData Electron di dalam folder `KOPRIMA`, terpisah dari folder instalasi aplikasi agar tidak hilang ketika aplikasi diperbarui atau dipasang ulang.

## Catatan Tahap 1
Fondasi Electron, SQLite, layout dashboard, navigasi, informasi penyimpanan, serta operasi ekspor/impor database awal disiapkan. Form login Admin, migrasi skema terkelola, dan backup paket lengkap database + dokumen perlu diselesaikan dan diuji sebelum Tahap 1 dinyatakan final.

# NEXIO — One Platform, All Digital Needs

Aplikasi web full-stack (React + Vite + Express) yang menggabungkan marketplace produk digital & web hosting, pulsa/data, top up game, video Shorts, lowongan kerja Bos & Pegawai, program reward/misi harian, dompet digital QRIS, serta Panel Admin & Admin Darurat.

## Persyaratan

- **Node.js `>= 22.0.0`** (wajib agar `node server.ts` berjalan langsung di mode produksi)
- **npm**

## Struktur Folder

```text
.
├── server.ts            # Server Express (API, auth, keamanan, static build produksi)
├── index.html           # Entry HTML aplikasi
├── vite.config.ts       # Konfigurasi build Vite & Tailwind v4
├── package.json         # Script & dependensi
├── .env.example         # Contoh variabel environment (tanpa secret asli)
├── src/
│   ├── App.tsx          # Shell utama & navigasi
│   ├── components/      # Semua halaman & panel (User, Admin, Admin Darurat)
│   ├── data/            # Data katalog awal (mockCatalog.ts)
│   ├── types/           # Definisi tipe TypeScript
│   └── assets/images/   # Aset gambar resmi aplikasi
└── data/                # Data runtime (dikecualikan dari Git agar data user aman)
```

> **Catatan keamanan GitHub:** file `.env`, `data/*.json` (data user, transaksi, hash sandi admin), `data/uploads/`, dan screenshot referensi sementara sudah otomatis diabaikan oleh `.gitignore`. Saat server pertama kali dijalankan di server baru, folder & data awal platform akan dibuat otomatis.

## Cara Menjalankan di Lokal

1. Install dependensi:
   ```bash
   npm install
   ```
2. Salin contoh environment dan isi sesuai kebutuhan:
   ```bash
   cp .env.example .env
   ```
3. Jalankan mode development:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000`.

## Build & Jalankan Produksi

```bash
npm run build
NODE_ENV=production npm start
```

## Variabel Environment

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `PORT` | Opsional | Port server (default `3000`; biasanya diisi otomatis oleh hosting). |
| `SESSION_SECRET` | Disarankan | String acak panjang untuk menandatangani token sesi login. |
| `ADMIN_PASSCODE` | Opsional | Kata sandi Panel Admin Utama. Jika kosong, bisa dibuat 1x dari layar login Admin. |
| `EMERGENCY_ADMIN_PASSWORD` | Opsional | Kata sandi Admin Darurat (Admin ke-2). Jika kosong, bisa dibuat 1x dari layar Admin Darurat. |
| `APP_URL` | Opsional | URL publik aplikasi saat sudah di-deploy. |
| `GEMINI_API_KEY` | Opsional | Hanya diperlukan jika mengaktifkan integrasi API Gemini. |

## Panduan Singkat Hosting dari GitHub

Cocok untuk layanan berbasis Node.js (seperti **Cloud Run**, **Render**, **Railway**, atau **VPS**):

1. Hubungkan repository GitHub ke platform hosting pilihan.
2. Pilih runtime **Node.js 22**.
3. Atur perintah:
   - **Build Command:** `npm run build`
   - **Start Command:** `NODE_ENV=production npm start`
4. Tambahkan variabel environment dari `.env.example` (terutama `SESSION_SECRET`, `ADMIN_PASSCODE`, dan `EMERGENCY_ADMIN_PASSWORD`).
5. Untuk penyimpanan data jangka panjang di produksi, pasang volume persisten pada folder `data/`.

## Akses Panel Pengelola

- **Panel Admin Utama:** buka `#ops-panel` di akhir URL atau tekan `Ctrl + Shift + A` (atau ketuk logo 5x).
- **Panel Admin Darurat (Admin ke-2):** buka `#emergency-panel` atau tekan `Ctrl + Shift + E` atau tombol **Admin Darurat** di panel Admin.

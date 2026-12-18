# Personal Super App — Web (Next.js)

Versi web dari Personal Super App: **9 modul** dalam satu dashboard yang responsif, ringan, dan bisa di-install sebagai PWA. Dibangun dengan **Next.js 15 (App Router) + React 19 + TypeScript** dan CSS custom (tanpa framework UI berat).

## Menjalankan

```bash
cd web
npm install
npm run dev        # http://localhost:3001
```

Di halaman login, klik **"Coba Demo (Tanpa Login)"** — semua modul langsung terisi
data contoh yang tersimpan di `localStorage` browser (create / update / delete
tetap berfungsi, data bertahan setelah refresh, dan bisa di-reset dari Settings).
Mode demo **tidak memerlukan backend maupun database**.

## Modul

| Modul | Rute | Fitur |
| --- | --- | --- |
| Dashboard | `/dashboard` | Ringkasan statistik, habit 7 hari, langganan mendatang, quick access |
| Developer Journal | `/journal` | CRUD entri + pencarian + tag + favorit |
| Bug Tracker | `/bugs` | CRUD bug, status, severity, filter & pencarian |
| Job Tracker | `/jobs` | CRUD lamaran, filter status/sumber, detail interview & kontak, kelola website (`/jobs/websites`), statistik (`/jobs/stats`) |
| Project Manager | `/projects` | CRUD proyek, detail task & milestone (`/projects/[id]`), progres |
| Habit Tracker | `/habits` | CRUD habit, check-in harian, streak + heatmap 90 hari, daily metrics |
| Subscriptions | `/subscriptions` | CRUD langganan, ringkasan biaya, riwayat pembayaran |
| Inventory | `/inventory` | CRUD barang, kategori, nilai & garansi |
| Bookmarks | `/bookmarks` | CRUD bookmark, koleksi, rating, pencarian |
| Settings | `/settings` | Profil, tema terang/gelap, export JSON/CSV, reset data demo |

## Mode Login Asli (opsional)

Untuk memakai backend Next.js di folder `../backend` dan database PostgreSQL:

```bash
# di folder ../backend
npm run dev        # http://localhost:3000

# di folder web
# opsional, default sudah http://localhost:3000/api
NEXT_PUBLIC_API_URL=http://localhost:3000/api npm run build
```

Login/register di halaman awal akan memanggil `POST /api/auth` dan menyimpan
access/refresh token di `localStorage`. Semua request lain memakai header
`Authorization: Bearer <token>` dengan format endpoint yang sama seperti aplikasi
Flutter (`/api/journal`, `/api/jobs/websites`, dst.).

## Build produksi

```bash
npm run build
npm run start      # port 3001
```

Web app ini bisa di-deploy ke Vercel / Netlify / hosting statis apa pun.

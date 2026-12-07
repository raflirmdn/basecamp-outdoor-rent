# Basecamp Outdoor Rent

Sistem informasi penyewaan peralatan outdoor & manajemen ketersediaan stok berbasis cloud.

**Stack:** Next.js 14 (App Router, Server Actions) · TypeScript · Tailwind CSS · Prisma ORM · Neon Serverless PostgreSQL · Vercel

## Aktor & Fitur

| Aktor | Fitur |
|---|---|
| **Pelanggan** | Lihat katalog + stok real-time · buat pesanan (multi-alat, jaminan KTP/KTM/SIM, biaya otomatis) · riwayat & status · ubah/batalkan **hanya** saat *Menunggu Konfirmasi* |
| **Admin** | CRUD master peralatan · semua transaksi + filter status · Menunggu Konfirmasi → Sedang Disewa (stok berkurang) · Sedang Disewa → Selesai (stok kembali + denda otomatis) · batalkan/hapus transaksi · sewa langsung (walk-in) · dashboard stok & pendapatan |

Alur status: `Menunggu Konfirmasi → Sedang Disewa → Selesai` (atau `Dibatalkan`).

## Navigasi

- Publik: `/` · `/katalog` · `/login` · `/register`
- Pelanggan: `/pelanggan/pesanan` · `/pelanggan/pesanan/baru` · `/pelanggan/pesanan/[id]/edit`
- Admin: `/admin` · `/admin/peralatan` (+ `/baru`, `/[id]`) · `/admin/penyewaan` (+ `/baru`)

## Menjalankan Lokal

```bash
npm install
cp .env.example .env        # lalu isi DATABASE_URL, DIRECT_URL, AUTH_SECRET
npm run db:push             # membuat tabel di Neon
npm run db:seed             # 17 alat + 8 transaksi dummy + akun demo
npm run dev                 # http://localhost:3000
```

### Akun demo (dari seed) — ganti sebelum produksi

| Role | Email | Password |
|---|---|---|
| Admin | admin@basecamp.id | Admin123! |
| Pelanggan | budi@example.com | Pelanggan123! |

## Setup Neon

1. Buat project di https://neon.tech, lalu buka **Connect**.
2. `DATABASE_URL` → connection string **Pooled** (host mengandung `-pooler`).
3. `DIRECT_URL` → connection string **Direct** (tanpa `-pooler`), dipakai Prisma untuk `db push`.
4. Buat `AUTH_SECRET`: `openssl rand -base64 32`.

## Deploy ke GitHub + Vercel

```bash
git init && git add . && git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/USERNAME/basecamp-outdoor-rent.git
git push -u origin main
```

1. Di Vercel: **Add New → Project** → import repository.
2. Isi **Environment Variables**: `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` (opsional `DENDA_PERSEN_PER_HARI`).
3. Deploy. Setiap `git push` ke `main` otomatis memicu CI/CD.
4. Tabel & data dummy dibuat **sekali dari komputer lokal** (`npm run db:push && npm run db:seed`) ke database Neon yang sama — Vercel tidak menjalankannya saat build.

## Aturan Bisnis

- **Biaya** = `harga_sewa_hari × jumlah × durasi_hari` (durasi = selisih tanggal, minimal 1 hari).
- **Anti double-booking:** saat pesan/ubah, jumlah unit pada rentang tanggal yang beririsan (status Menunggu/Sedang Disewa) tidak boleh melebihi `stok_total`. Dicek dalam transaksi `Serializable`.
- **Stok fisik** (`stok_tersedia`) berkurang saat admin menyerahkan barang dan bertambah saat dikembalikan. Pembatalan sebelum pengambilan tidak mengubah stok.
- **Denda** = hari terlambat × tarif harian transaksi × `DENDA_PERSEN_PER_HARI`% (default 100%). Dokumen konsep belum menetapkan tarif denda, jadi ini asumsi yang bisa diubah via env atau `hitungDenda` di `src/lib/utils.ts`.
- Alat yang punya riwayat transaksi tidak bisa dihapus (ubah kondisi ke *rusak* atau stok 0).

## Keamanan

- Password di-hash `bcryptjs`; sesi berupa JWT (HS256) di cookie `httpOnly`.
- Otorisasi berlapis: `middleware.ts` (rute) + `requireRole()` di setiap halaman dan Server Action; kepemilikan pesanan dicek di query.
- Input divalidasi `zod`. Pendaftaran publik selalu berperan `pelanggan`; admin hanya dari seed.
- Belum ada rate limiting login — tambahkan (mis. Upstash) jika dipakai publik.

## Struktur

```
prisma/        schema.prisma, seed.ts
src/middleware.ts
src/lib/       db, session, utils, validators, rental (logika stok/denda)
src/components Navbar, BookingForm, AlatForm, ...
src/app/       actions/{auth,pelanggan,admin}.ts + halaman
```

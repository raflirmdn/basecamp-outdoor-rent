import { PrismaClient, type Jaminan, type StatusSewa } from "@prisma/client";
import bcrypt from "bcryptjs";
import { diffDays, hitungDenda, hitungDurasi, parseDate, todayWIB } from "../src/lib/utils";

const prisma = new PrismaClient();

const ALAT = [
  ["Tenda Dome 2P", "Tenda", 25000, 8],
  ["Tenda Dome 4P", "Tenda", 35000, 6],
  ["Tenda Family 6P", "Tenda", 60000, 3],
  ["Carrier 45L", "Tas & Carrier", 25000, 6],
  ["Carrier 60L", "Tas & Carrier", 30000, 8],
  ["Daypack 25L", "Tas & Carrier", 15000, 6],
  ["Sleeping Bag Polar", "Perlengkapan Tidur", 15000, 12],
  ["Matras Gulung", "Perlengkapan Tidur", 8000, 15],
  ["Hammock", "Perlengkapan Tidur", 15000, 6],
  ["Kompor Portable", "Peralatan Masak", 12000, 10],
  ["Nesting Set", "Peralatan Masak", 10000, 10],
  ["Cooler Box 25L", "Peralatan Masak", 20000, 4],
  ["Headlamp", "Penerangan", 8000, 15],
  ["Lampu Tenda LED", "Penerangan", 10000, 10],
  ["Trekking Pole (sepasang)", "Aksesoris", 10000, 10],
  ["Meja Lipat", "Aksesoris", 15000, 5],
  ["Kursi Lipat", "Aksesoris", 8000, 12],
] as const;

function tgl(offsetHari: number): Date {
  const d = parseDate(todayWIB());
  d.setUTCDate(d.getUTCDate() + offsetHari);
  return d;
}

async function main() {
  await prisma.detailPenyewaan.deleteMany();
  await prisma.penyewaan.deleteMany();
  await prisma.peralatan.deleteMany();
  await prisma.user.deleteMany();

  const hash = (p: string) => bcrypt.hashSync(p, 10);
  await prisma.user.create({
    data: { nama_lengkap: "Admin Basecamp", email: "admin@basecamp.id", password: hash("Admin123!"), no_hp: "081200000001", role: "admin" },
  });
  const pelanggan = [];
  for (const [nama, email, hp] of [
    ["Budi Santoso", "budi@example.com", "081200000002"],
    ["Siti Rahma", "siti@example.com", "081200000003"],
    ["Andi Pratama", "andi@example.com", "081200000004"],
  ]) {
    pelanggan.push(
      await prisma.user.create({
        data: { nama_lengkap: nama, email, password: hash("Pelanggan123!"), no_hp: hp, role: "pelanggan" },
      }),
    );
  }

  const alat: Record<string, { id_alat: number; harga: number }> = {};
  for (const [nama, kategori, harga, stok] of ALAT) {
    const a = await prisma.peralatan.create({
      data: { nama_alat: nama, kategori, harga_sewa_hari: harga, stok_total: stok, stok_tersedia: stok, kondisi: "baik" },
    });
    alat[nama] = { id_alat: a.id_alat, harga };
  }
  // contoh kondisi non-baik
  await prisma.peralatan.updateMany({ where: { nama_alat: "Hammock" }, data: { kondisi: "perlu_perawatan" } });

  type Trx = {
    user: number; sewa: number; kembali: number; jaminan: Jaminan; status: StatusSewa;
    dikembalikan?: number; items: [string, number][];
  };
  const trx: Trx[] = [
    { user: 0, sewa: -20, kembali: -17, jaminan: "KTP", status: "SELESAI", dikembalikan: -17, items: [["Tenda Dome 4P", 1], ["Carrier 60L", 2], ["Kompor Portable", 1]] },
    { user: 1, sewa: -15, kembali: -12, jaminan: "KTM", status: "SELESAI", dikembalikan: -10, items: [["Tenda Dome 2P", 1], ["Sleeping Bag Polar", 2], ["Headlamp", 2]] },
    { user: 2, sewa: -9, kembali: -7, jaminan: "SIM", status: "SELESAI", dikembalikan: -7, items: [["Carrier 45L", 1], ["Matras Gulung", 1]] },
    { user: 0, sewa: -5, kembali: -1, jaminan: "KTP", status: "SEDANG_DISEWA", items: [["Tenda Family 6P", 1], ["Nesting Set", 1], ["Lampu Tenda LED", 2]] },
    { user: 1, sewa: -1, kembali: 2, jaminan: "KTM", status: "SEDANG_DISEWA", items: [["Carrier 60L", 2], ["Trekking Pole (sepasang)", 2]] },
    { user: 2, sewa: 3, kembali: 5, jaminan: "SIM", status: "MENUNGGU_KONFIRMASI", items: [["Tenda Dome 4P", 2], ["Kursi Lipat", 4], ["Meja Lipat", 1]] },
    { user: 0, sewa: 7, kembali: 9, jaminan: "KTP", status: "MENUNGGU_KONFIRMASI", items: [["Daypack 25L", 2], ["Headlamp", 2]] },
    { user: 1, sewa: 4, kembali: 6, jaminan: "KTM", status: "DIBATALKAN", items: [["Cooler Box 25L", 1]] },
  ];

  for (const t of trx) {
    const sewa = tgl(t.sewa);
    const kembali = tgl(t.kembali);
    const durasi = hitungDurasi(sewa, kembali);
    const details = t.items.map(([nama, jumlah]) => ({
      id_alat: alat[nama].id_alat,
      jumlah_pinjam: jumlah,
      subtotal: alat[nama].harga * jumlah * durasi,
    }));
    const total = details.reduce((s, d) => s + d.subtotal, 0);
    let denda = 0;
    let tanggal_dikembalikan: Date | undefined;
    if (t.dikembalikan !== undefined) {
      tanggal_dikembalikan = tgl(t.dikembalikan);
      denda = hitungDenda(total, durasi, Math.max(0, diffDays(kembali, tanggal_dikembalikan)));
    }
    await prisma.penyewaan.create({
      data: {
        id_user: pelanggan[t.user].id_user,
        tanggal_sewa: sewa,
        tanggal_kembali: kembali,
        tanggal_dikembalikan,
        jaminan: t.jaminan,
        total_biaya: total,
        denda,
        status_sewa: t.status,
        detail: { create: details },
      },
    });
    // Sedang disewa -> stok fisik berkurang
    if (t.status === "SEDANG_DISEWA") {
      for (const d of details) {
        await prisma.peralatan.update({
          where: { id_alat: d.id_alat },
          data: { stok_tersedia: { decrement: d.jumlah_pinjam } },
        });
      }
    }
  }
  console.log("Seed selesai: 1 admin, 3 pelanggan, %d alat, %d transaksi.", ALAT.length, trx.length);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

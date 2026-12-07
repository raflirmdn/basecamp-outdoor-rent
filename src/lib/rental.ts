import "server-only";
import { Prisma } from "@prisma/client";
import { bookingSchema, type BookingInput } from "./validators";
import { diffDays, hitungDenda, hitungDurasi, parseDate, todayWIB } from "./utils";

export class AppError extends Error {}

export type Tx = Prisma.TransactionClient;

/** Membaca input form: field `jumlah_<id_alat>` + tanggal + jaminan. */
export function parseBooking(fd: FormData): BookingInput {
  const items: { id_alat: number; jumlah: number }[] = [];
  for (const [k, v] of fd.entries()) {
    if (k.startsWith("jumlah_")) {
      const jumlah = Number(v);
      const id_alat = Number(k.slice(7));
      if (Number.isInteger(jumlah) && jumlah > 0 && Number.isInteger(id_alat)) items.push({ id_alat, jumlah });
    }
  }
  const r = bookingSchema.safeParse({
    tanggal_sewa: fd.get("tanggal_sewa"),
    tanggal_kembali: fd.get("tanggal_kembali"),
    jaminan: fd.get("jaminan"),
    items,
  });
  if (!r.success) throw new AppError(r.error.issues[0]?.message ?? "Input tidak valid.");
  return r.data;
}

/**
 * Validasi ketersediaan (anti double-booking) + hitung biaya.
 * Stok yang sudah dipesan pada rentang tanggal yang beririsan
 * (status Menunggu Konfirmasi / Sedang Disewa) tidak boleh melebihi stok_total.
 */
export async function siapkanItem(tx: Tx, input: BookingInput, excludeId?: number) {
  if (input.tanggal_sewa < todayWIB()) throw new AppError("Tanggal sewa tidak boleh di masa lalu.");
  const sewa = parseDate(input.tanggal_sewa);
  const kembali = parseDate(input.tanggal_kembali);
  if (kembali < sewa) throw new AppError("Tanggal kembali tidak boleh sebelum tanggal sewa.");
  const durasi = hitungDurasi(sewa, kembali);

  const ids = input.items.map((i) => i.id_alat);
  if (new Set(ids).size !== ids.length) throw new AppError("Terdapat alat yang dipilih lebih dari sekali.");

  const alat = await tx.peralatan.findMany({ where: { id_alat: { in: ids } } });
  const alatMap = new Map(alat.map((a) => [a.id_alat, a]));

  const reserved = await tx.detailPenyewaan.groupBy({
    by: ["id_alat"],
    where: {
      id_alat: { in: ids },
      penyewaan: {
        status_sewa: { in: ["MENUNGGU_KONFIRMASI", "SEDANG_DISEWA"] },
        tanggal_sewa: { lte: kembali },
        tanggal_kembali: { gte: sewa },
        ...(excludeId ? { id_sewa: { not: excludeId } } : {}),
      },
    },
    _sum: { jumlah_pinjam: true },
  });
  const reservedMap = new Map(reserved.map((r) => [r.id_alat, r._sum.jumlah_pinjam ?? 0]));

  let total = 0;
  const details: { id_alat: number; jumlah_pinjam: number; subtotal: number }[] = [];
  for (const it of input.items) {
    const a = alatMap.get(it.id_alat);
    if (!a) throw new AppError("Alat yang dipilih tidak ditemukan.");
    if (a.kondisi === "rusak") throw new AppError(`${a.nama_alat} sedang tidak dapat disewa (kondisi rusak).`);
    const sisa = a.stok_total - (reservedMap.get(a.id_alat) ?? 0);
    if (it.jumlah > sisa) {
      throw new AppError(
        `Stok ${a.nama_alat} tidak mencukupi pada tanggal tersebut (tersisa ${Math.max(sisa, 0)} unit).`,
      );
    }
    const subtotal = a.harga_sewa_hari * it.jumlah * durasi;
    total += subtotal;
    details.push({ id_alat: a.id_alat, jumlah_pinjam: it.jumlah, subtotal });
  }
  return { sewa, kembali, durasi, total, details };
}

/** Menunggu Konfirmasi -> Sedang Disewa: stok_tersedia berkurang. */
export async function ambilBarang(tx: Tx, id_sewa: number) {
  const p = await tx.penyewaan.findUnique({
    where: { id_sewa },
    include: { detail: { include: { alat: true } } },
  });
  if (!p || p.status_sewa !== "MENUNGGU_KONFIRMASI")
    throw new AppError("Pesanan tidak berstatus Menunggu Konfirmasi.");
  for (const d of p.detail) {
    const r = await tx.peralatan.updateMany({
      where: { id_alat: d.id_alat, stok_tersedia: { gte: d.jumlah_pinjam } },
      data: { stok_tersedia: { decrement: d.jumlah_pinjam } },
    });
    if (r.count === 0)
      throw new AppError(`Stok fisik ${d.alat.nama_alat} belum tersedia (masih dipakai penyewa lain).`);
  }
  await tx.penyewaan.update({ where: { id_sewa }, data: { status_sewa: "SEDANG_DISEWA" } });
}

/** Sedang Disewa -> Selesai: stok kembali + denda otomatis jika terlambat. */
export async function kembalikanBarang(tx: Tx, id_sewa: number) {
  const p = await tx.penyewaan.findUnique({ where: { id_sewa }, include: { detail: true } });
  if (!p || p.status_sewa !== "SEDANG_DISEWA") throw new AppError("Pesanan tidak berstatus Sedang Disewa.");
  const hariTelat = Math.max(0, diffDays(p.tanggal_kembali, parseDate(todayWIB())));
  const durasi = hitungDurasi(p.tanggal_sewa, p.tanggal_kembali);
  const denda = hitungDenda(p.total_biaya, durasi, hariTelat);
  for (const d of p.detail) {
    await tx.peralatan.update({
      where: { id_alat: d.id_alat },
      data: { stok_tersedia: { increment: d.jumlah_pinjam } },
    });
  }
  await tx.penyewaan.update({
    where: { id_sewa },
    data: { status_sewa: "SELESAI", tanggal_dikembalikan: new Date(), denda },
  });
}

/** Jalankan aksi dan ubah error menjadi pesan ramah (tanpa melempar). */
export async function run<T>(fn: () => Promise<T>): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof AppError) return { ok: false, error: e.message };
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2034") return { ok: false, error: "Sistem sedang sibuk, silakan coba lagi." };
      if (e.code === "P2003")
        return { ok: false, error: "Data tidak dapat dihapus karena masih dipakai oleh data lain." };
      if (e.code === "P2002") return { ok: false, error: "Data sudah ada (duplikat)." };
    }
    console.error(e);
    return { ok: false, error: "Terjadi kesalahan pada server." };
  }
}

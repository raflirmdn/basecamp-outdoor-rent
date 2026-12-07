"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { AppError, ambilBarang, kembalikanBarang, parseBooking, run, siapkanItem } from "@/lib/rental";
import { alatSchema } from "@/lib/validators";
import type { FormState } from "@/lib/types";

function parseAlat(fd: FormData) {
  const r = alatSchema.safeParse({
    nama_alat: fd.get("nama_alat"),
    kategori: fd.get("kategori"),
    harga_sewa_hari: fd.get("harga_sewa_hari"),
    stok_total: fd.get("stok_total"),
    stok_tersedia: fd.get("stok_tersedia"),
    kondisi: fd.get("kondisi"),
  });
  if (!r.success) throw new AppError(r.error.issues[0].message);
  return r.data;
}

/* ---------- CRUD Peralatan ---------- */

export async function buatAlat(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireRole("admin");
  const r = await run(async () => {
    const data = parseAlat(fd);
    await db.peralatan.create({ data });
  });
  if (!r.ok) return { error: r.error };
  revalidatePath("/admin/peralatan");
  redirect("/admin/peralatan");
}

export async function ubahAlat(id_alat: number, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireRole("admin");
  const r = await run(async () => {
    const data = parseAlat(fd);
    await db.peralatan.update({ where: { id_alat }, data });
  });
  if (!r.ok) return { error: r.error };
  revalidatePath("/admin/peralatan");
  redirect("/admin/peralatan");
}

export async function hapusAlat(id_alat: number): Promise<void> {
  await requireRole("admin");
  const r = await run(async () => {
    const pakai = await db.detailPenyewaan.count({ where: { id_alat } });
    if (pakai > 0)
      throw new AppError("Alat memiliki riwayat transaksi sehingga tidak bisa dihapus. Ubah kondisi menjadi 'rusak' atau stok menjadi 0.");
    await db.peralatan.delete({ where: { id_alat } });
  });
  revalidatePath("/admin/peralatan");
  if (!r.ok) redirect(`/admin/peralatan?error=${encodeURIComponent(r.error)}`);
}

/* ---------- Transaksi Penyewaan ---------- */

async function ubahStatus(back: string, fn: () => Promise<void>) {
  await requireRole("admin");
  const r = await run(fn);
  revalidatePath("/admin");
  revalidatePath("/admin/penyewaan");
  revalidatePath("/admin/peralatan");
  revalidatePath("/katalog");
  if (!r.ok) redirect(`${back}?error=${encodeURIComponent(r.error)}`);
}

export async function konfirmasiPengambilan(id_sewa: number): Promise<void> {
  await ubahStatus("/admin/penyewaan", () =>
    db.$transaction((tx) => ambilBarang(tx, id_sewa), { isolationLevel: "Serializable" }),
  );
}

export async function selesaikanPenyewaan(id_sewa: number): Promise<void> {
  await ubahStatus("/admin/penyewaan", () =>
    db.$transaction((tx) => kembalikanBarang(tx, id_sewa), { isolationLevel: "Serializable" }),
  );
}

export async function batalkanTransaksi(id_sewa: number): Promise<void> {
  await ubahStatus("/admin/penyewaan", async () => {
    const r = await db.penyewaan.updateMany({
      where: { id_sewa, status_sewa: "MENUNGGU_KONFIRMASI" },
      data: { status_sewa: "DIBATALKAN" },
    });
    if (r.count === 0) throw new AppError("Hanya pesanan berstatus Menunggu Konfirmasi yang dapat dibatalkan.");
  });
}

/** Menghapus transaksi tidak valid. Jika sedang disewa, stok dikembalikan dulu. */
export async function hapusTransaksi(id_sewa: number): Promise<void> {
  await ubahStatus("/admin/penyewaan", () =>
    db.$transaction(async (tx) => {
      const p = await tx.penyewaan.findUnique({ where: { id_sewa }, include: { detail: true } });
      if (!p) throw new AppError("Transaksi tidak ditemukan.");
      if (p.status_sewa === "SEDANG_DISEWA") {
        for (const d of p.detail) {
          await tx.peralatan.update({
            where: { id_alat: d.id_alat },
            data: { stok_tersedia: { increment: d.jumlah_pinjam } },
          });
        }
      }
      await tx.penyewaan.delete({ where: { id_sewa } });
    }),
  );
}

/** Walk-in: admin mencatat sewa langsung, status langsung Sedang Disewa. */
export async function buatWalkIn(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireRole("admin");
  const r = await run(async () => {
    const input = parseBooking(fd);
    const id_user = Number(fd.get("id_user"));
    if (!Number.isInteger(id_user)) throw new AppError("Pilih pelanggan terlebih dahulu.");
    await db.$transaction(
      async (tx) => {
        const u = await tx.user.findFirst({ where: { id_user, role: "pelanggan" } });
        if (!u) throw new AppError("Pelanggan tidak ditemukan.");
        const x = await siapkanItem(tx, input);
        const p = await tx.penyewaan.create({
          data: {
            id_user,
            tanggal_sewa: x.sewa,
            tanggal_kembali: x.kembali,
            jaminan: input.jaminan,
            total_biaya: x.total,
            detail: { create: x.details },
          },
        });
        await ambilBarang(tx, p.id_sewa);
      },
      { isolationLevel: "Serializable" },
    );
  });
  if (!r.ok) return { error: r.error };
  revalidatePath("/admin/penyewaan");
  redirect("/admin/penyewaan");
}

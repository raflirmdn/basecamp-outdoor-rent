"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { AppError, parseBooking, run, siapkanItem } from "@/lib/rental";
import type { FormState } from "@/lib/types";

export async function buatPesanan(_prev: FormState, fd: FormData): Promise<FormState> {
  const session = await requireRole("pelanggan");
  const r = await run(async () => {
    const input = parseBooking(fd);
    await db.$transaction(
      async (tx) => {
        const x = await siapkanItem(tx, input);
        await tx.penyewaan.create({
          data: {
            id_user: session.id,
            tanggal_sewa: x.sewa,
            tanggal_kembali: x.kembali,
            jaminan: input.jaminan,
            total_biaya: x.total,
            status_sewa: "MENUNGGU_KONFIRMASI",
            detail: { create: x.details },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  });
  if (!r.ok) return { error: r.error };
  revalidatePath("/pelanggan/pesanan");
  redirect("/pelanggan/pesanan");
}

/** Hanya pemilik pesanan & hanya saat status Menunggu Konfirmasi. */
export async function ubahPesanan(id_sewa: number, _prev: FormState, fd: FormData): Promise<FormState> {
  const session = await requireRole("pelanggan");
  const r = await run(async () => {
    const input = parseBooking(fd);
    await db.$transaction(
      async (tx) => {
        const p = await tx.penyewaan.findFirst({
          where: { id_sewa, id_user: session.id, status_sewa: "MENUNGGU_KONFIRMASI" },
        });
        if (!p) throw new AppError("Pesanan tidak ditemukan atau sudah tidak dapat diubah.");
        const x = await siapkanItem(tx, input, id_sewa);
        await tx.detailPenyewaan.deleteMany({ where: { id_sewa } });
        await tx.penyewaan.update({
          where: { id_sewa },
          data: {
            tanggal_sewa: x.sewa,
            tanggal_kembali: x.kembali,
            jaminan: input.jaminan,
            total_biaya: x.total,
            detail: { create: x.details },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  });
  if (!r.ok) return { error: r.error };
  revalidatePath("/pelanggan/pesanan");
  redirect("/pelanggan/pesanan");
}

export async function batalkanPesanan(id_sewa: number): Promise<void> {
  const session = await requireRole("pelanggan");
  await db.penyewaan.updateMany({
    where: { id_sewa, id_user: session.id, status_sewa: "MENUNGGU_KONFIRMASI" },
    data: { status_sewa: "DIBATALKAN" },
  });
  revalidatePath("/pelanggan/pesanan");
}

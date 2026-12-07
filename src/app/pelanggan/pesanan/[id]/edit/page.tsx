import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import BookingForm from "@/components/BookingForm";
import { ubahPesanan } from "@/app/actions/pelanggan";
import { toDateStr, todayWIB } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EditPesanan({ params }: { params: { id: string } }) {
  const s = await requireRole("pelanggan");
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const p = await db.penyewaan.findFirst({ where: { id_sewa: id, id_user: s.id }, include: { detail: true } });
  if (!p) notFound();
  if (p.status_sewa !== "MENUNGGU_KONFIRMASI") redirect("/pelanggan/pesanan");
  const alat = await db.peralatan.findMany({ orderBy: [{ kategori: "asc" }, { nama_alat: "asc" }] });
  const jumlah: Record<number, number> = {};
  p.detail.forEach((d) => (jumlah[d.id_alat] = d.jumlah_pinjam));
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Ubah Pesanan #{p.id_sewa}</h1>
      <BookingForm
        action={ubahPesanan.bind(null, id)}
        alat={alat}
        today={todayWIB()}
        submitLabel="Simpan Perubahan"
        defaults={{
          tanggal_sewa: toDateStr(p.tanggal_sewa),
          tanggal_kembali: toDateStr(p.tanggal_kembali),
          jaminan: p.jaminan,
          jumlah,
        }}
      />
    </div>
  );
}

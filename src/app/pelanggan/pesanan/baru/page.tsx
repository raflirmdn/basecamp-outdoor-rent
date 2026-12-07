import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import BookingForm from "@/components/BookingForm";
import { buatPesanan } from "@/app/actions/pelanggan";
import { todayWIB } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PesananBaru({ searchParams }: { searchParams: { alat?: string } }) {
  await requireRole("pelanggan");
  const alat = await db.peralatan.findMany({ orderBy: [{ kategori: "asc" }, { nama_alat: "asc" }] });
  const today = todayWIB();
  const pre = Number(searchParams.alat);
  const jumlah: Record<number, number> = Number.isInteger(pre) && pre > 0 ? { [pre]: 1 } : {};
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Pesanan Baru</h1>
      <BookingForm
        action={buatPesanan}
        alat={alat}
        today={today}
        submitLabel="Ajukan Pesanan"
        defaults={{ tanggal_sewa: today, tanggal_kembali: today, jaminan: "KTP", jumlah }}
      />
    </div>
  );
}

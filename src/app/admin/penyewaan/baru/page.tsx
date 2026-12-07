import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import BookingForm from "@/components/BookingForm";
import { buatWalkIn } from "@/app/actions/admin";
import { todayWIB } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function WalkIn() {
  await requireRole("admin");
  const [alat, pelanggan] = await Promise.all([
    db.peralatan.findMany({ orderBy: [{ kategori: "asc" }, { nama_alat: "asc" }] }),
    db.user.findMany({
      where: { role: "pelanggan" },
      orderBy: { nama_lengkap: "asc" },
      select: { id_user: true, nama_lengkap: true, email: true },
    }),
  ]);
  const today = todayWIB();
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Sewa Langsung (Walk-in)</h1>
      <p className="mb-4 text-sm text-stone-600">Transaksi langsung berstatus Sedang Disewa dan stok otomatis berkurang.</p>
      <BookingForm
        action={buatWalkIn}
        alat={alat}
        pelanggan={pelanggan}
        today={today}
        submitLabel="Catat Penyewaan"
        defaults={{ tanggal_sewa: today, tanggal_kembali: today, jaminan: "KTP", jumlah: {} }}
      />
    </div>
  );
}

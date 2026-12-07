import Link from "next/link";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { diffDays, formatTanggal, parseDate, rupiah, todayWIB } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  await requireRole("admin");
  const [stok, menunggu, disewa, selesai, jadwal] = await Promise.all([
    db.peralatan.aggregate({ _sum: { stok_total: true, stok_tersedia: true }, _count: true }),
    db.penyewaan.count({ where: { status_sewa: "MENUNGGU_KONFIRMASI" } }),
    db.penyewaan.count({ where: { status_sewa: "SEDANG_DISEWA" } }),
    db.penyewaan.aggregate({ where: { status_sewa: "SELESAI" }, _sum: { total_biaya: true, denda: true } }),
    db.penyewaan.findMany({
      where: { status_sewa: "SEDANG_DISEWA" },
      orderBy: { tanggal_kembali: "asc" },
      include: { user: true, detail: { include: { alat: true } } },
    }),
  ]);
  const pendapatan = (selesai._sum.total_biaya ?? 0) + (selesai._sum.denda ?? 0);
  const today = parseDate(todayWIB());
  const stats = [
    ["Jenis alat", String(stok._count)],
    ["Unit tersedia", `${stok._sum.stok_tersedia ?? 0} / ${stok._sum.stok_total ?? 0}`],
    ["Menunggu konfirmasi", String(menunggu)],
    ["Sedang disewa", String(disewa)],
    ["Pendapatan (selesai)", rupiah(pendapatan)],
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard Admin</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map(([k, v]) => (
          <div key={k} className="card">
            <p className="text-xs text-stone-500">{k}</p>
            <p className="mt-1 text-xl font-bold text-emerald-800">{v}</p>
          </div>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Jadwal Pengembalian</h2>
          <Link href="/admin/penyewaan" className="text-sm text-emerald-700 underline">Kelola penyewaan →</Link>
        </div>
        {jadwal.length === 0 ? (
          <p className="text-sm text-stone-500">Tidak ada alat yang sedang disewa.</p>
        ) : (
          <table className="w-full">
            <thead><tr><th className="th">#</th><th className="th">Penyewa</th><th className="th">Alat</th><th className="th">Kembali</th></tr></thead>
            <tbody className="divide-y divide-stone-100">
              {jadwal.map((p) => {
                const telat = diffDays(p.tanggal_kembali, today);
                return (
                  <tr key={p.id_sewa}>
                    <td className="td">{p.id_sewa}</td>
                    <td className="td">{p.user.nama_lengkap}</td>
                    <td className="td">{p.detail.map((d) => `${d.alat.nama_alat} ×${d.jumlah_pinjam}`).join(", ")}</td>
                    <td className="td">
                      {formatTanggal(p.tanggal_kembali)}
                      {telat > 0 && <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-xs text-red-700">terlambat {telat} hari</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

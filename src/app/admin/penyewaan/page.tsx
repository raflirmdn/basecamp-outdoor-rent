import Link from "next/link";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import StatusBadge from "@/components/StatusBadge";
import ErrorBanner from "@/components/ErrorBanner";
import ConfirmButton from "@/components/ConfirmButton";
import { batalkanTransaksi, hapusTransaksi, konfirmasiPengambilan, selesaikanPenyewaan } from "@/app/actions/admin";
import { STATUS_LABEL, formatTanggal, rupiah } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUSES = Object.keys(STATUS_LABEL) as (keyof typeof STATUS_LABEL)[];

export default async function AdminPenyewaan({ searchParams }: { searchParams: { status?: string; error?: string } }) {
  await requireRole("admin");
  const status = STATUSES.find((s) => s === searchParams.status);
  const list = await db.penyewaan.findMany({
    where: status ? { status_sewa: status } : undefined,
    orderBy: { created_at: "desc" },
    include: { user: true, detail: { include: { alat: true } } },
  });
  const chip = (active: boolean) =>
    `rounded-full px-3 py-1 text-sm ${active ? "bg-emerald-700 text-white" : "bg-white border border-stone-300 text-stone-700 hover:bg-stone-50"}`;
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Transaksi Penyewaan</h1>
        <Link href="/admin/penyewaan/baru" className="btn btn-primary">+ Sewa Langsung (Walk-in)</Link>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/admin/penyewaan" className={chip(!status)}>Semua</Link>
        {STATUSES.map((s) => (
          <Link key={s} href={`/admin/penyewaan?status=${s}`} className={chip(status === s)}>{STATUS_LABEL[s]}</Link>
        ))}
      </div>
      <ErrorBanner message={searchParams.error} />
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead className="bg-stone-50">
            <tr>
              <th className="th">#</th><th className="th">Penyewa</th><th className="th">Alat</th><th className="th">Periode</th>
              <th className="th">Biaya</th><th className="th">Status</th><th className="th">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {list.length === 0 && <tr><td className="td text-stone-500" colSpan={7}>Tidak ada transaksi.</td></tr>}
            {list.map((p) => (
              <tr key={p.id_sewa}>
                <td className="td">{p.id_sewa}</td>
                <td className="td">{p.user.nama_lengkap}<div className="text-xs text-stone-500">Jaminan {p.jaminan}</div></td>
                <td className="td">{p.detail.map((d) => `${d.alat.nama_alat} ×${d.jumlah_pinjam}`).join(", ")}</td>
                <td className="td whitespace-nowrap">{formatTanggal(p.tanggal_sewa)} → {formatTanggal(p.tanggal_kembali)}</td>
                <td className="td whitespace-nowrap">
                  {rupiah(p.total_biaya)}
                  {p.denda > 0 && <div className="text-xs text-red-600">denda {rupiah(p.denda)}</div>}
                </td>
                <td className="td"><StatusBadge status={p.status_sewa} /></td>
                <td className="td">
                  <div className="flex flex-wrap gap-1">
                    {p.status_sewa === "MENUNGGU_KONFIRMASI" && (
                      <>
                        <form action={konfirmasiPengambilan.bind(null, p.id_sewa)}>
                          <ConfirmButton message="Verifikasi jaminan & serahkan barang?" className="btn btn-primary btn-sm">Serahkan</ConfirmButton>
                        </form>
                        <form action={batalkanTransaksi.bind(null, p.id_sewa)}>
                          <ConfirmButton message="Batalkan pesanan ini?">Batalkan</ConfirmButton>
                        </form>
                      </>
                    )}
                    {p.status_sewa === "SEDANG_DISEWA" && (
                      <form action={selesaikanPenyewaan.bind(null, p.id_sewa)}>
                        <ConfirmButton message="Barang sudah dikembalikan? Denda dihitung otomatis." className="btn btn-primary btn-sm">Selesai</ConfirmButton>
                      </form>
                    )}
                    <form action={hapusTransaksi.bind(null, p.id_sewa)}>
                      <ConfirmButton message="Hapus transaksi ini secara permanen?" className="btn btn-danger btn-sm">Hapus</ConfirmButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

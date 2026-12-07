import Link from "next/link";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import StatusBadge from "@/components/StatusBadge";
import ConfirmButton from "@/components/ConfirmButton";
import { batalkanPesanan } from "@/app/actions/pelanggan";
import { formatTanggal, rupiah } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PesananSaya() {
  const s = await requireRole("pelanggan");
  const list = await db.penyewaan.findMany({
    where: { id_user: s.id },
    orderBy: { created_at: "desc" },
    include: { detail: { include: { alat: true } } },
  });
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pesanan Saya</h1>
        <Link href="/pelanggan/pesanan/baru" className="btn btn-primary">+ Pesanan Baru</Link>
      </div>
      {list.length === 0 && <p className="text-stone-500">Belum ada pesanan. Mulai dari katalog.</p>}
      <div className="space-y-4">
        {list.map((p) => (
          <div key={p.id_sewa} className="card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">Pesanan #{p.id_sewa}</p>
              <StatusBadge status={p.status_sewa} />
            </div>
            <p className="mt-1 text-sm text-stone-600">
              {formatTanggal(p.tanggal_sewa)} → {formatTanggal(p.tanggal_kembali)} · Jaminan {p.jaminan}
            </p>
            <ul className="mt-3 list-inside list-disc text-sm">
              {p.detail.map((d) => (
                <li key={d.id_detail}>{d.alat.nama_alat} × {d.jumlah_pinjam} — {rupiah(d.subtotal)}</li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm">
                Total: <b>{rupiah(p.total_biaya)}</b>
                {p.denda > 0 && <span className="text-red-600"> + denda {rupiah(p.denda)}</span>}
                {p.tanggal_dikembalikan && (
                  <span className="text-stone-500"> · dikembalikan {formatTanggal(p.tanggal_dikembalikan, "Asia/Jakarta")}</span>
                )}
              </p>
              {p.status_sewa === "MENUNGGU_KONFIRMASI" && (
                <div className="flex gap-2">
                  <Link href={`/pelanggan/pesanan/${p.id_sewa}/edit`} className="btn btn-outline btn-sm">Ubah</Link>
                  <form action={batalkanPesanan.bind(null, p.id_sewa)}>
                    <ConfirmButton message="Batalkan pesanan ini?" className="btn btn-danger btn-sm">Batalkan</ConfirmButton>
                  </form>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

import Link from "next/link";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import ErrorBanner from "@/components/ErrorBanner";
import ConfirmButton from "@/components/ConfirmButton";
import { hapusAlat } from "@/app/actions/admin";
import { rupiah } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminPeralatan({ searchParams }: { searchParams: { error?: string } }) {
  await requireRole("admin");
  const alat = await db.peralatan.findMany({ orderBy: [{ kategori: "asc" }, { nama_alat: "asc" }] });
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Master Peralatan</h1>
        <Link href="/admin/peralatan/baru" className="btn btn-primary">+ Tambah Alat</Link>
      </div>
      <ErrorBanner message={searchParams.error} />
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead className="bg-stone-50">
            <tr>
              <th className="th">Nama</th><th className="th">Kategori</th><th className="th">Harga/hari</th>
              <th className="th">Stok (tersedia/total)</th><th className="th">Kondisi</th><th className="th">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {alat.map((a) => (
              <tr key={a.id_alat}>
                <td className="td font-medium">{a.nama_alat}</td>
                <td className="td">{a.kategori}</td>
                <td className="td">{rupiah(a.harga_sewa_hari)}</td>
                <td className="td">{a.stok_tersedia} / {a.stok_total}</td>
                <td className="td capitalize">{a.kondisi.replace("_", " ")}</td>
                <td className="td">
                  <div className="flex gap-2">
                    <Link href={`/admin/peralatan/${a.id_alat}`} className="btn btn-outline btn-sm">Edit</Link>
                    <form action={hapusAlat.bind(null, a.id_alat)}>
                      <ConfirmButton message={`Hapus ${a.nama_alat}?`} className="btn btn-danger btn-sm">Hapus</ConfirmButton>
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

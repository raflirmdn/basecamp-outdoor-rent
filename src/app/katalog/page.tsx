import Link from "next/link";
import { db } from "@/lib/db";
import AlatCard from "@/components/AlatCard";
import { KATEGORI } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function KatalogPage({ searchParams }: { searchParams: { kategori?: string } }) {
  const kategori = (KATEGORI as readonly string[]).includes(searchParams.kategori ?? "")
    ? searchParams.kategori
    : undefined;
  const alat = await db.peralatan.findMany({
    where: kategori ? { kategori } : undefined,
    orderBy: [{ kategori: "asc" }, { nama_alat: "asc" }],
  });
  const chip = (active: boolean) =>
    `rounded-full px-3 py-1 text-sm ${active ? "bg-emerald-700 text-white" : "bg-white border border-stone-300 text-stone-700 hover:bg-stone-50"}`;
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Katalog Peralatan</h1>
      <p className="mb-4 text-sm text-stone-600">Sisa stok tampil real-time. Pilih alat lalu ajukan penyewaan.</p>
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/katalog" className={chip(!kategori)}>Semua</Link>
        {KATEGORI.map((k) => (
          <Link key={k} href={`/katalog?kategori=${encodeURIComponent(k)}`} className={chip(kategori === k)}>{k}</Link>
        ))}
      </div>
      {alat.length === 0 ? (
        <p className="text-stone-500">Belum ada alat pada kategori ini.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {alat.map((a) => <AlatCard key={a.id_alat} {...a} />)}
        </div>
      )}
    </div>
  );
}

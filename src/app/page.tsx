import Link from "next/link";
import { db } from "@/lib/db";
import AlatCard from "@/components/AlatCard";

export const dynamic = "force-dynamic";

export default async function Home() {
  const alat = await db.peralatan.findMany({ orderBy: { id_alat: "asc" }, take: 4 });
  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-emerald-900 px-6 py-12 text-center text-white">
        <h1 className="text-3xl font-bold sm:text-4xl">Sewa Peralatan Outdoor, Tanpa Ribet</h1>
        <p className="mx-auto mt-3 max-w-2xl text-emerald-100">
          Cek stok real-time, pesan online, dan ambil di basecamp. Tenda, carrier, alat masak, penerangan, dan
          perlengkapan tidur siap menemani pendakianmu.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/katalog" className="btn bg-white text-emerald-900 hover:bg-emerald-50">Lihat Katalog</Link>
          <Link href="/register" className="btn border border-emerald-300 text-white hover:bg-emerald-800">Daftar</Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ["📦", "Stok Real-time", "Ketersediaan alat selalu terbarui dan mencegah double-booking."],
          ["🧾", "Biaya Otomatis", "Estimasi total dihitung otomatis dari harga, jumlah, dan durasi."],
          ["⏱️", "Denda Transparan", "Denda keterlambatan dihitung otomatis saat barang dikembalikan."],
        ].map(([i, t, d]) => (
          <div key={t} className="card text-center">
            <div className="text-3xl">{i}</div>
            <h3 className="mt-2 font-semibold">{t}</h3>
            <p className="mt-1 text-sm text-stone-600">{d}</p>
          </div>
        ))}
      </section>

      {alat.length > 0 && (
        <section>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-xl font-bold">Peralatan Populer</h2>
            <Link href="/katalog" className="text-sm text-emerald-700 underline">Semua alat →</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {alat.map((a) => <AlatCard key={a.id_alat} {...a} />)}
          </div>
        </section>
      )}
    </div>
  );
}

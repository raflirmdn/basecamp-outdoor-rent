import Link from "next/link";
import { KATEGORI_ICON, rupiah } from "@/lib/utils";

type Props = {
  id_alat: number;
  nama_alat: string;
  kategori: string;
  harga_sewa_hari: number;
  stok_total: number;
  stok_tersedia: number;
  kondisi: string;
};

export default function AlatCard(a: Props) {
  const habis = a.stok_tersedia <= 0 || a.kondisi === "rusak";
  return (
    <div className="card flex flex-col">
      <div className="mb-3 flex h-24 items-center justify-center rounded-lg bg-emerald-50 text-5xl">
        {KATEGORI_ICON[a.kategori] ?? "🏕️"}
      </div>
      <p className="text-xs text-stone-500">{a.kategori}</p>
      <h3 className="font-semibold">{a.nama_alat}</h3>
      <p className="mt-1 text-lg font-bold text-emerald-800">
        {rupiah(a.harga_sewa_hari)} <span className="text-xs font-normal text-stone-500">/ hari</span>
      </p>
      <p className={`mt-1 text-sm ${habis ? "text-red-600" : "text-stone-600"}`}>
        {a.kondisi === "rusak" ? "Sedang tidak tersedia" : `Stok tersedia: ${a.stok_tersedia} / ${a.stok_total}`}
      </p>
      <div className="mt-auto pt-4">
        {habis ? (
          <span className="btn btn-outline w-full cursor-not-allowed opacity-60">Stok habis</span>
        ) : (
          <Link href={`/pelanggan/pesanan/baru?alat=${a.id_alat}`} className="btn btn-primary w-full">
            Sewa sekarang
          </Link>
        )}
      </div>
    </div>
  );
}

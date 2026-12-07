import Link from "next/link";
import { getSession } from "@/lib/session";
import { logout } from "@/app/actions/auth";

export default async function Navbar() {
  const s = await getSession();
  const link = "rounded-md px-3 py-1.5 text-sm text-stone-100 hover:bg-emerald-800";
  return (
    <header className="bg-emerald-900">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-1 px-4 py-3">
        <Link href="/" className="mr-4 text-lg font-bold text-white">
          ⛺ Basecamp Outdoor Rent
        </Link>
        <Link href="/katalog" className={link}>Katalog</Link>
        {s?.role === "pelanggan" && (
          <Link href="/pelanggan/pesanan" className={link}>Pesanan Saya</Link>
        )}
        {s?.role === "admin" && (
          <>
            <Link href="/admin" className={link}>Dashboard</Link>
            <Link href="/admin/peralatan" className={link}>Peralatan</Link>
            <Link href="/admin/penyewaan" className={link}>Penyewaan</Link>
          </>
        )}
        <div className="ml-auto flex items-center gap-2">
          {s ? (
            <>
              <span className="hidden text-sm text-emerald-100 sm:inline">
                {s.nama} · {s.role === "admin" ? "Admin" : "Pelanggan"}
              </span>
              <form action={logout}>
                <button className="btn btn-sm bg-white text-emerald-900 hover:bg-emerald-50">Keluar</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={link}>Masuk</Link>
              <Link href="/register" className="btn btn-sm bg-white text-emerald-900 hover:bg-emerald-50">Daftar</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

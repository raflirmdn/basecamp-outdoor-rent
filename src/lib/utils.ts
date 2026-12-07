export const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);

/** Tanggal hari ini (WIB) dalam format YYYY-MM-DD */
export function todayWIB(): string {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

export function parseDate(s: string): Date {
  return new Date(`${s}T00:00:00.000Z`);
}

export function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function diffDays(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

/** Durasi sewa dalam hari (minimal 1 hari) */
export function hitungDurasi(sewa: Date, kembali: Date): number {
  return Math.max(1, diffDays(sewa, kembali));
}

/** Denda = hari terlambat x tarif harian transaksi x persen per hari */
export function hitungDenda(totalBiaya: number, durasi: number, hariTelat: number): number {
  if (hariTelat <= 0) return 0;
  const persen = Number(process.env.DENDA_PERSEN_PER_HARI ?? 100);
  return Math.round((totalBiaya / durasi) * hariTelat * (persen / 100));
}

export function formatTanggal(d: Date | string, timeZone = "UTC"): string {
  return new Date(d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone,
  });
}

export const STATUS_LABEL = {
  MENUNGGU_KONFIRMASI: "Menunggu Konfirmasi",
  SEDANG_DISEWA: "Sedang Disewa",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
} as const;

export const KATEGORI = [
  "Tenda",
  "Tas & Carrier",
  "Perlengkapan Tidur",
  "Peralatan Masak",
  "Penerangan",
  "Aksesoris",
] as const;

export const KATEGORI_ICON: Record<string, string> = {
  Tenda: "⛺",
  "Tas & Carrier": "🎒",
  "Perlengkapan Tidur": "🛌",
  "Peralatan Masak": "🍳",
  Penerangan: "🔦",
  Aksesoris: "🧭",
};

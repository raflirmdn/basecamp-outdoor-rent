import { STATUS_LABEL } from "@/lib/utils";

const COLOR: Record<string, string> = {
  MENUNGGU_KONFIRMASI: "bg-amber-100 text-amber-800",
  SEDANG_DISEWA: "bg-blue-100 text-blue-800",
  SELESAI: "bg-emerald-100 text-emerald-800",
  DIBATALKAN: "bg-stone-200 text-stone-600",
};

export default function StatusBadge({ status }: { status: keyof typeof STATUS_LABEL }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${COLOR[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

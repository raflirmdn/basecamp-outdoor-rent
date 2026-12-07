import { requireRole } from "@/lib/session";
import AlatForm from "@/components/AlatForm";
import { buatAlat } from "@/app/actions/admin";

export default async function AlatBaru() {
  await requireRole("admin");
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Tambah Alat</h1>
      <AlatForm action={buatAlat} />
    </div>
  );
}

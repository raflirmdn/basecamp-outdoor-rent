import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import AlatForm from "@/components/AlatForm";
import { ubahAlat } from "@/app/actions/admin";

export const dynamic = "force-dynamic";

export default async function EditAlat({ params }: { params: { id: string } }) {
  await requireRole("admin");
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const a = await db.peralatan.findUnique({ where: { id_alat: id } });
  if (!a) notFound();
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Edit Alat</h1>
      <AlatForm action={ubahAlat.bind(null, id)} defaults={a} />
    </div>
  );
}

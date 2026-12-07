"use client";

import { useFormState } from "react-dom";
import Link from "next/link";
import SubmitButton from "./SubmitButton";
import ErrorBanner from "./ErrorBanner";
import { KATEGORI } from "@/lib/utils";
import type { FormState } from "@/lib/types";

type Props = {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  defaults?: {
    nama_alat: string;
    kategori: string;
    harga_sewa_hari: number;
    stok_total: number;
    stok_tersedia: number;
    kondisi: string;
  };
};

export default function AlatForm({ action, defaults }: Props) {
  const [state, formAction] = useFormState(action, {} as FormState);
  return (
    <form action={formAction} className="card max-w-xl space-y-4">
      <ErrorBanner message={state.error} />
      <div>
        <label className="label" htmlFor="nama_alat">Nama alat</label>
        <input id="nama_alat" name="nama_alat" required defaultValue={defaults?.nama_alat} className="input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="kategori">Kategori</label>
          <select id="kategori" name="kategori" defaultValue={defaults?.kategori ?? KATEGORI[0]} className="input">
            {KATEGORI.map((k) => <option key={k}>{k}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="kondisi">Kondisi</label>
          <select id="kondisi" name="kondisi" defaultValue={defaults?.kondisi ?? "baik"} className="input">
            <option value="baik">Baik</option>
            <option value="perlu_perawatan">Perlu perawatan</option>
            <option value="rusak">Rusak</option>
          </select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="harga_sewa_hari">Harga sewa / hari (Rp)</label>
          <input id="harga_sewa_hari" name="harga_sewa_hari" type="number" min={1000} step={500} required
            defaultValue={defaults?.harga_sewa_hari} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="stok_total">Stok total</label>
          <input id="stok_total" name="stok_total" type="number" min={0} required
            defaultValue={defaults?.stok_total} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="stok_tersedia">Stok tersedia</label>
          <input id="stok_tersedia" name="stok_tersedia" type="number" min={0} required
            defaultValue={defaults?.stok_tersedia} className="input" />
        </div>
      </div>
      <div className="flex gap-2">
        <SubmitButton>Simpan</SubmitButton>
        <Link href="/admin/peralatan" className="btn btn-outline">Batal</Link>
      </div>
    </form>
  );
}

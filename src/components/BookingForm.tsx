"use client";

import { useState } from "react";
import { useFormState } from "react-dom";
import SubmitButton from "./SubmitButton";
import ErrorBanner from "./ErrorBanner";
import { hitungDurasi, rupiah } from "@/lib/utils";
import type { FormState } from "@/lib/types";

type AlatOpt = {
  id_alat: number;
  nama_alat: string;
  kategori: string;
  harga_sewa_hari: number;
  stok_tersedia: number;
  stok_total: number;
  kondisi: string;
};

type Props = {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  alat: AlatOpt[];
  defaults: { tanggal_sewa: string; tanggal_kembali: string; jaminan: string; jumlah: Record<number, number> };
  today: string;
  submitLabel: string;
  pelanggan?: { id_user: number; nama_lengkap: string; email: string }[];
};

export default function BookingForm({ action, alat, defaults, today, submitLabel, pelanggan }: Props) {
  const [state, formAction] = useFormState(action, {} as FormState);
  const [sewa, setSewa] = useState(defaults.tanggal_sewa);
  const [kembali, setKembali] = useState(defaults.tanggal_kembali);
  const [qty, setQty] = useState<Record<number, number>>(defaults.jumlah);

  const valid = !!sewa && !!kembali && kembali >= sewa;
  const durasi = valid ? hitungDurasi(new Date(`${sewa}T00:00:00Z`), new Date(`${kembali}T00:00:00Z`)) : 0;
  const perHari = alat.reduce((s, a) => s + a.harga_sewa_hari * (qty[a.id_alat] ?? 0), 0);

  return (
    <form action={formAction} className="space-y-6">
      <ErrorBanner message={state.error} />

      {pelanggan && (
        <div className="card">
          <label className="label" htmlFor="id_user">Pelanggan</label>
          <select id="id_user" name="id_user" required className="input" defaultValue="">
            <option value="" disabled>-- Pilih pelanggan --</option>
            {pelanggan.map((p) => (
              <option key={p.id_user} value={p.id_user}>
                {p.nama_lengkap} ({p.email})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="card grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="tanggal_sewa">Tanggal sewa</label>
          <input id="tanggal_sewa" name="tanggal_sewa" type="date" required min={today} value={sewa}
            onChange={(e) => setSewa(e.target.value)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="tanggal_kembali">Tanggal kembali</label>
          <input id="tanggal_kembali" name="tanggal_kembali" type="date" required min={sewa || today} value={kembali}
            onChange={(e) => setKembali(e.target.value)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="jaminan">Jaminan</label>
          <select id="jaminan" name="jaminan" required defaultValue={defaults.jaminan} className="input">
            <option value="KTP">KTP</option>
            <option value="KTM">KTM</option>
            <option value="SIM">SIM</option>
          </select>
        </div>
      </div>

      <div className="card">
        <h2 className="mb-3 font-semibold">Pilih alat & jumlah unit</h2>
        <div className="divide-y divide-stone-100">
          {alat.map((a) => {
            const off = a.kondisi === "rusak" || a.stok_total <= 0;
            return (
              <div key={a.id_alat} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{a.nama_alat}</p>
                  <p className="text-xs text-stone-500">
                    {a.kategori} · {rupiah(a.harga_sewa_hari)}/hari · stok total {a.stok_total}
                    {off && " · tidak tersedia"}
                  </p>
                </div>
                <input
                  type="number"
                  name={`jumlah_${a.id_alat}`}
                  aria-label={`Jumlah ${a.nama_alat}`}
                  min={0}
                  max={a.stok_total}
                  disabled={off}
                  value={qty[a.id_alat] ?? 0}
                  onChange={(e) => setQty({ ...qty, [a.id_alat]: Math.max(0, Number(e.target.value) || 0) })}
                  className="input w-20 text-center"
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <p className="text-stone-500">
            Durasi: <b>{durasi} hari</b> · Tarif per hari: <b>{rupiah(perHari)}</b>
          </p>
          <p className="text-lg font-bold text-emerald-800">Estimasi total: {rupiah(perHari * durasi)}</p>
        </div>
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}

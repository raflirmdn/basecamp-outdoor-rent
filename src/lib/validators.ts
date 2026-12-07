import { z } from "zod";
import { KATEGORI } from "./utils";

const tgl = (label: string) =>
  z
    .string({ required_error: `${label} wajib diisi` })
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} tidak valid`);

export const bookingSchema = z.object({
  tanggal_sewa: tgl("Tanggal sewa"),
  tanggal_kembali: tgl("Tanggal kembali"),
  jaminan: z.enum(["KTP", "KTM", "SIM"], { errorMap: () => ({ message: "Pilih jenis jaminan" }) }),
  items: z
    .array(
      z.object({
        id_alat: z.number().int().positive(),
        jumlah: z.number().int().min(1).max(100),
      }),
    )
    .min(1, "Pilih minimal satu alat dengan jumlah lebih dari 0"),
});
export type BookingInput = z.infer<typeof bookingSchema>;

export const alatSchema = z
  .object({
    nama_alat: z.string().trim().min(3, "Nama alat minimal 3 karakter").max(100),
    kategori: z.enum(KATEGORI, { errorMap: () => ({ message: "Kategori tidak valid" }) }),
    harga_sewa_hari: z.coerce.number().int("Harga harus bilangan bulat").min(1000, "Harga minimal Rp1.000").max(10_000_000),
    stok_total: z.coerce.number().int().min(0, "Stok total tidak boleh negatif").max(10000),
    stok_tersedia: z.coerce.number().int().min(0, "Stok tersedia tidak boleh negatif").max(10000),
    kondisi: z.enum(["baik", "perlu_perawatan", "rusak"], { errorMap: () => ({ message: "Kondisi tidak valid" }) }),
  })
  .refine((v) => v.stok_tersedia <= v.stok_total, {
    message: "Stok tersedia tidak boleh melebihi stok total",
    path: ["stok_tersedia"],
  });

export const registerSchema = z.object({
  nama_lengkap: z.string().trim().min(3, "Nama lengkap minimal 3 karakter").max(100),
  email: z.string().trim().toLowerCase().email("Format email tidak valid"),
  no_hp: z.string().trim().regex(/^[0-9+\-\s]{8,20}$/, "Nomor HP tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter").max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

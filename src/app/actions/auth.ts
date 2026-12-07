"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/session";
import { loginSchema, registerSchema } from "@/lib/validators";
import type { FormState } from "@/lib/types";

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  const ok = user ? await bcrypt.compare(parsed.data.password, user.password) : false;
  if (!user || !ok) return { error: "Email atau password salah." };

  await createSession({ id: user.id_user, role: user.role, nama: user.nama_lengkap });
  redirect(user.role === "admin" ? "/admin" : "/katalog");
}

export async function register(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse({
    nama_lengkap: fd.get("nama_lengkap"),
    email: fd.get("email"),
    no_hp: fd.get("no_hp"),
    password: fd.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const exists = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (exists) return { error: "Email sudah terdaftar." };

  // Pendaftaran publik SELALU berperan pelanggan. Admin hanya dibuat lewat seed.
  const user = await db.user.create({
    data: {
      nama_lengkap: parsed.data.nama_lengkap,
      email: parsed.data.email,
      no_hp: parsed.data.no_hp,
      password: await bcrypt.hash(parsed.data.password, 10),
      role: "pelanggan",
    },
  });
  await createSession({ id: user.id_user, role: "pelanggan", nama: user.nama_lengkap });
  redirect("/katalog");
}

export async function logout() {
  destroySession();
  redirect("/");
}

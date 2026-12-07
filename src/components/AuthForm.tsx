"use client";

import { useFormState } from "react-dom";
import Link from "next/link";
import SubmitButton from "./SubmitButton";
import ErrorBanner from "./ErrorBanner";
import type { FormState } from "@/lib/types";

export default function AuthForm({
  mode,
  action,
}: {
  mode: "login" | "register";
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
}) {
  const [state, formAction] = useFormState(action, {} as FormState);
  const isReg = mode === "register";
  return (
    <form action={formAction} className="card mx-auto max-w-md space-y-4">
      <h1 className="text-xl font-bold">{isReg ? "Daftar Akun Pelanggan" : "Masuk"}</h1>
      <ErrorBanner message={state.error} />
      {isReg && (
        <>
          <div>
            <label className="label" htmlFor="nama_lengkap">Nama lengkap</label>
            <input id="nama_lengkap" name="nama_lengkap" required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="no_hp">No. HP</label>
            <input id="no_hp" name="no_hp" required inputMode="tel" className="input" />
          </div>
        </>
      )}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required minLength={isReg ? 6 : 1}
          autoComplete={isReg ? "new-password" : "current-password"} className="input" />
      </div>
      <SubmitButton className="btn btn-primary w-full">{isReg ? "Daftar" : "Masuk"}</SubmitButton>
      <p className="text-center text-sm text-stone-500">
        {isReg ? (
          <>Sudah punya akun? <Link className="text-emerald-700 underline" href="/login">Masuk</Link></>
        ) : (
          <>Belum punya akun? <Link className="text-emerald-700 underline" href="/register">Daftar</Link></>
        )}
      </p>
    </form>
  );
}

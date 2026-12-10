"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

function messageFrom(error: unknown) { return error instanceof Error ? error.message : "server"; }

export default function ResetPasswordPage({ searchParams }: { searchParams: { token?: string } }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const router = useRouter();
  const activeLocale = ["en", "id", "es"].includes(locale) ? locale : "en";
  const token = searchParams.token ?? "";
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function translateError(key: string) { return t.has(`errors.${key}`) ? t(`errors.${key}` as any) : t("errors.server" as any); }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault(); setError("");
    if (password !== passwordConfirm) { setError(translateError("passwordMismatch")); return; }
    setPending(true);
    try {
      const response = await fetch("/api/auth/reset-password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, password, passwordConfirm }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "invalidToken");
      router.push(`/${activeLocale}/login`); router.refresh();
    } catch (err) { setError(translateError(messageFrom(err))); } finally { setPending(false); }
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-16"><div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">{t("resetPasswordTitle" as any)}</h1><p className="mt-2 text-sm text-slate-600">{t("resetPasswordSubtitle" as any)}</p>
      {!token ? <p role="alert" className="mt-6 text-sm text-red-700">{translateError("invalidToken")}</p> : <form className="mt-8 space-y-4" onSubmit={onSubmit}>
        <div><label htmlFor="password" className="block text-sm font-medium text-slate-700">{t("password")}</label><input id="password" type="password" required minLength={8} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
        <div><label htmlFor="passwordConfirm" className="block text-sm font-medium text-slate-700">{t("passwordConfirm" as any)}</label><input id="passwordConfirm" type="password" required value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}<button type="submit" disabled={pending} className="w-full rounded-lg bg-brand-600 py-2 text-sm font-medium text-white disabled:opacity-50">{t("resetPasswordButton" as any)}</button>
      </form>}
      <p className="mt-6 text-center text-sm"><Link href={`/${activeLocale}/login`} className="font-medium text-brand-600 hover:text-brand-700">{t("loginLink")}</Link></p>
    </div></div>
  );
}

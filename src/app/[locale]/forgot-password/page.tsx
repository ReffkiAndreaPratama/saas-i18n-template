"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

export default function ForgotPasswordPage() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const activeLocale = ["en", "id", "es"].includes(locale) ? locale : "en";
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault(); setPending(true);
    try {
      await fetch("/api/auth/forgot-password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, locale: activeLocale }) });
      setSent(true);
    } catch { /* Keep response non-enumerating. */ }
    finally { setPending(false); }
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-16"><div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">{t("forgotPasswordTitle" as any)}</h1><p className="mt-2 text-sm text-slate-600">{t("forgotPasswordSubtitle" as any)}</p>
      {sent ? <p role="status" className="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{t("forgotPasswordSent" as any)}</p> : <form className="mt-8 space-y-4" onSubmit={onSubmit}>
        <label htmlFor="email" className="block text-sm font-medium text-slate-700">{t("email")}</label><input id="email" name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /><button type="submit" disabled={pending} className="w-full rounded-lg bg-brand-600 py-2 text-sm font-medium text-white disabled:opacity-50">{t("forgotPasswordButton" as any)}</button>
      </form>}
      <p className="mt-6 text-center text-sm"><Link href={`/${activeLocale}/login`} className="font-medium text-brand-600 hover:text-brand-700">{t("loginLink")}</Link></p>
    </div></div>
  );
}

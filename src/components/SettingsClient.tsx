"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import type { SafeUser, UserSettings } from "@/lib/db";

function messageFrom(error: unknown) { return error instanceof Error ? error.message : "server"; }

export function SettingsClient({
  initialUser,
  initialSettings,
  activeLocale,
}: {
  initialUser: SafeUser;
  initialSettings: UserSettings;
  activeLocale: string;
}) {
  const t = useTranslations("Settings");
  const router = useRouter();
  const [name, setName] = useState(initialUser.name);
  const [email, setEmail] = useState(initialUser.email);
  const [locale, setLocale] = useState(initialSettings.locale);
  const [theme, setTheme] = useState(initialSettings.theme);
  const [notifications, setNotifications] = useState(initialSettings.notifications);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [passwordSaved, setPasswordSaved] = useState("");
  const [pending, setPending] = useState(false);

  function translateError(key: string) {
    return t.has(`errors.${key}`) ? t(`errors.${key}` as any) : t("errors.server" as any);
  }

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault(); setPending(true); setError(""); setSaved("");
    try {
      const response = await fetch("/api/account", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, email }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "server");
      setSaved(t("profileSaved")); router.refresh();
    } catch (err) { setError(translateError(messageFrom(err))); } finally { setPending(false); }
  }

  async function savePreferences(event: React.FormEvent) {
    event.preventDefault(); setPending(true); setError(""); setSaved("");
    try {
      const response = await fetch("/api/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ locale, theme, notifications }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "server");
      setSaved(t("preferencesSaved"));
      if (locale !== activeLocale && typeof window !== "undefined") {
        const parts = window.location.pathname.split("/");
        if (["en", "id", "es"].includes(parts[1])) parts[1] = locale;
        router.replace(parts.join("/") + window.location.search);
      } else router.refresh();
    } catch (err) { setError(translateError(messageFrom(err))); } finally { setPending(false); }
  }

  async function savePassword(event: React.FormEvent) {
    event.preventDefault(); setPending(true); setError(""); setPasswordSaved("");
    try {
      const response = await fetch("/api/account/password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ currentPassword, newPassword, passwordConfirm }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "server");
      setCurrentPassword(""); setNewPassword(""); setPasswordConfirm(""); setPasswordSaved(t("passwordSaved"));
    } catch (err) { setError(translateError(messageFrom(err))); } finally { setPending(false); }
  }

  return (
    <div className="max-w-3xl space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">{t("profile")}</h2>
        <form onSubmit={saveProfile} className="mt-4 grid gap-4">
          <div><label htmlFor="settings-name" className="block text-sm font-medium text-slate-700">{t("name")}</label><input id="settings-name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          <div><label htmlFor="settings-email" className="block text-sm font-medium text-slate-700">{t("email")}</label><input id="settings-email" type="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          <button type="submit" disabled={pending} className="w-fit rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{t("save")}</button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">{t("preferences")}</h2>
        <form onSubmit={savePreferences} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="settings-locale" className="block text-sm font-medium text-slate-700">{t("language")}</label><select id="settings-locale" value={locale} onChange={(e) => setLocale(e.target.value as UserSettings["locale"])} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="en">English</option><option value="id">Bahasa Indonesia</option><option value="es">Español</option></select></div>
          <div><label htmlFor="settings-theme" className="block text-sm font-medium text-slate-700">{t("theme")}</label><select id="settings-theme" value={theme} onChange={(e) => setTheme(e.target.value as UserSettings["theme"])} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="system">{t("themeSystem")}</option><option value="light">{t("themeLight")}</option><option value="dark">{t("themeDark")}</option></select></div>
          <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2"><input type="checkbox" checked={notifications} onChange={(e) => setNotifications(e.target.checked)} /> {t("notifications")}</label>
          <button type="submit" disabled={pending} className="w-fit rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 sm:col-span-2">{t("save")}</button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">{t("password")}</h2>
        <form onSubmit={savePassword} className="mt-4 grid gap-4">
          <div><label htmlFor="current-password" className="block text-sm font-medium text-slate-700">{t("currentPassword")}</label><input id="current-password" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          <div><label htmlFor="new-password" className="block text-sm font-medium text-slate-700">{t("newPassword")}</label><input id="new-password" type="password" required minLength={8} maxLength={128} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          <div><label htmlFor="password-confirm" className="block text-sm font-medium text-slate-700">{t("passwordConfirm")}</label><input id="password-confirm" type="password" required value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></div>
          <button type="submit" disabled={pending || newPassword !== passwordConfirm} className="w-fit rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{t("changePassword")}</button>
        </form>
      </section>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {saved && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{saved}</p>}
      {passwordSaved && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{passwordSaved}</p>}
    </div>
  );
}

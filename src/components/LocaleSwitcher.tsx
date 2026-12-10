"use client";

import { useLocale, useTranslations } from "next-intl";
import { routing, usePathname, useRouter } from "@/i18n/routing";

export function LocaleSwitcher() {
  const t = useTranslations("LanguageSwitcher");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <>
      <label htmlFor="locale-switcher" className="sr-only">{t("label")}</label>
      <select
        id="locale-switcher"
        aria-label={t("label")}
        className="rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-700"
        value={locale}
        onChange={(e) => {
          const next = e.target.value;
          const currentPathname = pathname || "/";
          const search = typeof window === "undefined" ? "" : window.location.search;
          const hash = typeof window === "undefined" ? "" : window.location.hash;
          router.replace(`${currentPathname}${search}${hash}` as any, { locale: next } as any);
        }}
      >
        {routing.locales.map((locale) => (
          <option key={locale} value={locale}>{locale.toUpperCase()}</option>
        ))}
      </select>
    </>
  );
}

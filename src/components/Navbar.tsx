import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { LocaleSwitcher } from "./LocaleSwitcher";

export function Navbar() {
  const t = useTranslations("Nav");
  const locale = useLocale();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/80 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href={`/${locale}`} className="text-lg font-bold text-slate-900">
          {t("brand")}
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          <Link href={`/${locale}/#features`} className="text-sm text-slate-600 hover:text-slate-900">
            {t("features")}
          </Link>
          <Link href={`/${locale}/pricing`} className="text-sm text-slate-600 hover:text-slate-900">
            {t("pricing")}
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <LocaleSwitcher />
          <Link
            href={`/${locale}/login`}
            className="hidden rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:block"
          >
            {t("login")}
          </Link>
          <Link
            href={`/${locale}/register`}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            {t("register")}
          </Link>
        </div>
      </nav>
    </header>
  );
}

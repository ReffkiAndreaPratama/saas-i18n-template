"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

export type DashboardSection = "overview" | "projects" | "customers" | "settings";

export function DashboardShell({
  locale,
  userName,
  title,
  active,
  children,
}: {
  locale: string;
  userName: string;
  title: string;
  active: DashboardSection;
  children: React.ReactNode;
}) {
  const t = useTranslations("Dashboard");
  const router = useRouter();
  const activeLocale = locale;

  const links: { key: DashboardSection; href: string }[] = [
    { key: "overview", href: `/${activeLocale}/dashboard` },
    { key: "projects", href: `/${activeLocale}/dashboard/projects` },
    { key: "customers", href: `/${activeLocale}/dashboard/customers` },
    { key: "settings", href: `/${activeLocale}/dashboard/settings` },
  ];

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.push(`/${activeLocale}`);
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white md:block">
        <div className="flex h-16 items-center px-6 text-lg font-bold text-slate-900">
          {t("title")}
        </div>
        <nav className="mt-6 space-y-1 px-4">
          {links.map((link) => {
            const isActive = active === link.key;
            return (
              <Link
                key={link.key}
                href={link.href}
                className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive
                    ? "bg-brand-50 text-brand-600"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {t(`sidebar.${link.key === "overview" ? "overview" : link.key}` as any)}
              </Link>
            );
          })}
          <Link
            href={`/${activeLocale}`}
            className="mt-4 block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
          >
            {t("sidebar.backToHome")}
          </Link>
          <button
            type="button"
            onClick={logout}
            className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
          >
            {t("sidebar.logout" as any)}
          </button>
        </nav>
      </aside>

      {/* Keep navigation available on small screens without removing the desktop sidebar. */}
      <div className="border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <div className="mb-2 font-semibold text-slate-900">{t("title")}</div>
        <nav className="flex flex-wrap gap-2">
          {links.map((link) => (
            <Link key={link.key} href={link.href} className="rounded-md px-2 py-1 text-sm text-slate-700 hover:bg-slate-100">
              {t(`sidebar.${link.key === "overview" ? "overview" : link.key}` as any)}
            </Link>
          ))}
        </nav>
      </div>

      <main className="ml-0 p-8 md:ml-64">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
              <p className="mt-1 text-sm text-slate-600">
                {t("welcome" as any)} {userName ? `· ${userName}` : ""}
              </p>
            </div>
          </div>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}

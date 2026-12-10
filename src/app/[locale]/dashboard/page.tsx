import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DashboardShell } from "@/components/DashboardShell";
import { getCurrentUser } from "@/lib/auth";
import { getDashboard, type Activity } from "@/lib/db";

export const dynamic = "force-dynamic";

function formatDate(value: string, locale: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function ActivityList({ items, locale, empty }: { items: Activity[]; locale: string; empty: string }) {
  if (items.length === 0) return <p className="mt-2 text-sm text-slate-500">{empty}</p>;

  return (
    <ul className="mt-4 space-y-3">
      {items.map((item) => (
        <li key={item.id} className="flex flex-col gap-1 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-slate-700">{item.message}</span>
          <time className="text-xs text-slate-500" dateTime={item.created_at}>
            {formatDate(item.created_at, locale)}
          </time>
        </li>
      ))}
    </ul>
  );
}

export default async function DashboardPage({
  params: { locale },
}: {
  params: { locale: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const t = await getTranslations({ locale, namespace: "Dashboard" });
  const { stats, activity } = getDashboard(user.id);

  const cards = [
    { key: "projects", value: stats.projects },
    { key: "customers", value: stats.customers },
    { key: "activeProjects", value: stats.activeProjects },
    { key: "completedProjects", value: stats.completedProjects },
  ];

  return (
    <DashboardShell
      locale={locale}
      userName={user.name}
      title={t("title")}
      active="overview"
    >
      <p className="-mt-4 text-sm text-slate-600">{t("welcome")}</p>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ key, value }) => (
          <div key={key} className="rounded-xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-500">{t(`stats.${key}` as any)}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-slate-900">{t("recentActivity")}</h2>
        <ActivityList items={activity} locale={locale} empty={t("activityEmpty")} />
      </section>
    </DashboardShell>
  );
}

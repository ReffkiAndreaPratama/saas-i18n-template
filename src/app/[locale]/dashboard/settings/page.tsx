import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DashboardShell } from "@/components/DashboardShell";
import { SettingsClient } from "@/components/SettingsClient";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  params: { locale },
}: {
  params: { locale: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const t = await getTranslations({ locale, namespace: "Settings" });
  const settings = getSettings(user.id);

  return (
    <DashboardShell locale={locale} userName={user.name} title={t("title")} active="settings">
      <SettingsClient initialUser={user} initialSettings={settings} activeLocale={locale} />
    </DashboardShell>
  );
}

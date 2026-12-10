import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DashboardShell } from "@/components/DashboardShell";
import { CustomersClient } from "@/components/CustomersClient";
import { getCurrentUser } from "@/lib/auth";
import { listCustomers } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CustomersPage({
  params: { locale },
}: {
  params: { locale: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const t = await getTranslations({ locale, namespace: "Customers" });
  const customers = listCustomers(user.id);

  return (
    <DashboardShell locale={locale} userName={user.name} title={t("title")} active="customers">
      <CustomersClient initialCustomers={customers} />
    </DashboardShell>
  );
}

import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DashboardShell } from "@/components/DashboardShell";
import { ProjectsClient } from "@/components/ProjectsClient";
import { getCurrentUser } from "@/lib/auth";
import { listProjects } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ProjectsPage({
  params: { locale },
}: {
  params: { locale: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const t = await getTranslations({ locale, namespace: "Projects" });
  const projects = listProjects(user.id);

  return (
    <DashboardShell locale={locale} userName={user.name} title={t("title")} active="projects">
      <ProjectsClient initialProjects={projects} />
    </DashboardShell>
  );
}

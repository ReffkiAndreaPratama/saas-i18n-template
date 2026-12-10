import { getTranslations } from "next-intl/server";

export default async function CareersPage({ params: { locale } }: { params: { locale: string } }) {
  const t = await getTranslations({ locale, namespace: "Info" });
  return <div className="mx-auto max-w-3xl px-4 py-16"><h1 className="text-3xl font-bold text-slate-900">{t("careersTitle")}</h1><p className="mt-4 leading-7 text-slate-600">{t("careersBody")}</p></div>;
}

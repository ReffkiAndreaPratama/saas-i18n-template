import { getTranslations } from "next-intl/server";

export default async function PrivacyPage({ params: { locale } }: { params: { locale: string } }) {
  const t = await getTranslations({ locale, namespace: "Info" });
  return <div className="mx-auto max-w-3xl px-4 py-16"><h1 className="text-3xl font-bold text-slate-900">{t("privacyTitle")}</h1><p className="mt-4 leading-7 text-slate-600">{t("privacyBody")}</p></div>;
}

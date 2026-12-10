import { setRequestLocale } from "next-intl/server";
import { PricingSection } from "@/components/Features";

export default function Pricing({
  params: { locale },
}: {
  params: { locale: string };
}) {
  setRequestLocale(locale);
  return <PricingSection />;
}

import { setRequestLocale } from "next-intl/server";

import PaginaCommandCenter from "@/components/home/PaginaCommandCenter";
import PieSitio from "@/components/layout/PieSitio";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return {
    title:
      locale === "es"
        ? "Mundial 2026 — Command Center"
        : "World Cup 2026 — Command Center",
  };
}

export default async function PaginaInicio({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <PaginaCommandCenter pie={<PieSitio />} />;
}

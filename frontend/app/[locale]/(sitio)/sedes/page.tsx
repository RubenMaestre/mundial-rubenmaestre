import { setRequestLocale } from "next-intl/server";

import PaginaSedes from "@/components/sedes/PaginaSedes";
import { obtenerSedes } from "@/lib/api";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return {
    title: locale === "es" ? "Sedes y estadios" : "Venues & stadiums",
  };
}

export default async function PaginaSedesRuta({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const sedes = await obtenerSedes();

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1">
      <PaginaSedes sedes={sedes ?? []} />
    </main>
  );
}

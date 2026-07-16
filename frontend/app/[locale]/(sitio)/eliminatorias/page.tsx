import { setRequestLocale } from "next-intl/server";

import PaginaEliminatorias from "@/components/eliminatorias/PaginaEliminatorias";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ fase?: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return {
    title: locale === "es" ? "Eliminatorias" : "Knockout",
  };
}

export default async function PaginaEliminatoriasRuta({
  params,
  searchParams,
}: Props) {
  const { locale } = await params;
  const { fase } = await searchParams;
  setRequestLocale(locale);

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1">
      <PaginaEliminatorias locale={locale} faseInicial={fase ?? "dieciseisavos"} />
    </main>
  );
}

import { setRequestLocale } from "next-intl/server";

import PaginaSelecciones from "@/components/selecciones/PaginaSelecciones";
import { obtenerGrupos, obtenerSelecciones } from "@/lib/api";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return {
    title: locale === "es" ? "Selecciones" : "Teams",
  };
}

export default async function PaginaSeleccionesRuta({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [selecciones, grupos] = await Promise.all([
    obtenerSelecciones(),
    obtenerGrupos(),
  ]);

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1">
      <PaginaSelecciones
        selecciones={selecciones ?? []}
        grupos={grupos ?? []}
      />
    </main>
  );
}

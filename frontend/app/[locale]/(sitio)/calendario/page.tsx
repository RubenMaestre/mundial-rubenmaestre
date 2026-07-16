import { getTranslations, setRequestLocale } from "next-intl/server";

import EstadoVacioCalendario from "@/components/calendario/EstadoVacioCalendario";
import FiltrosCalendario, {
  type FiltrosCalendarioUrl,
} from "@/components/calendario/FiltrosCalendario";
import ListaPartidosPorDiaConRefresco from "@/components/calendario/ListaPartidosPorDiaConRefresco";
import {
  obtenerGrupos,
  obtenerPartidos,
  obtenerSelecciones,
} from "@/lib/api";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<FiltrosCalendarioUrl>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return {
    title: locale === "es" ? "Calendario" : "Schedule",
  };
}

export default async function PaginaCalendario({ params, searchParams }: Props) {
  const { locale } = await params;
  const filtrosUrl = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("Calendario");

  const filtrosApi = {
    fecha: filtrosUrl.fecha,
    grupo: filtrosUrl.grupo,
    seleccion: filtrosUrl.seleccion,
    espana: filtrosUrl.espana === "true",
    estado: filtrosUrl.estado,
    fase: filtrosUrl.fase,
    proximos: filtrosUrl.proximos === "true",
  };

  const [partidos, grupos, selecciones] = await Promise.all([
    obtenerPartidos(filtrosApi),
    obtenerGrupos(),
    obtenerSelecciones(),
  ]);

  const lista = partidos ?? [];
  const hayFiltros = Object.values(filtrosUrl).some(Boolean);

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 md:px-10 md:py-12">
      <header className="mb-8 md:mb-10">
        <p className="text-xs font-light uppercase tracking-[0.25em] text-mundial-cyan/80">
          {t("etiqueta")}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white md:text-4xl">
          {t("titulo")}
        </h1>
        <p className="mt-3 max-w-2xl text-sm font-light leading-relaxed text-slate-400 md:text-base">
          {t("subtitulo")}
        </p>
      </header>

      <FiltrosCalendario
        filtrosActuales={filtrosUrl}
        grupos={grupos ?? []}
        selecciones={selecciones ?? []}
      />

      <div className="mt-8 md:mt-10">
        {lista.length === 0 && !hayFiltros ? (
          <EstadoVacioCalendario
            titulo={t("vacio.titulo")}
            mensaje={t("vacio.mensaje")}
          />
        ) : (
          <ListaPartidosPorDiaConRefresco
            filtros={filtrosApi}
            partidosInicial={lista}
            locale={locale}
            resaltarEspanaEnCalendario
            vacioFiltrado={
              hayFiltros
                ? {
                    titulo: t("vacio.filtrado_titulo"),
                    mensaje: t("vacio.filtrado_mensaje"),
                  }
                : null
            }
          />
        )}
      </div>
    </main>
  );
}

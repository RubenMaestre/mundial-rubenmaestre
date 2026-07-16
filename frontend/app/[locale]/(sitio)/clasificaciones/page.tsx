import { getTranslations, setRequestLocale } from "next-intl/server";

import ClasificadosProvisionalEliminatoriasCTA from "@/components/clasificaciones/ClasificadosProvisionalEliminatoriasCTA";
import HubRankingsGrupoTresColumnas from "@/components/clasificaciones/HubRankingsGrupoTresColumnas";
import PartidosGrupoPorJornada from "@/components/clasificaciones/PartidosGrupoPorJornada";
import SeccionHubClasificacion from "@/components/clasificaciones/SeccionHubClasificacion";
import SelectorGrupoClasificacion from "@/components/clasificaciones/SelectorGrupoClasificacion";
import SituacionGrupoPanel from "@/components/clasificaciones/SituacionGrupoPanel";
import TablaClasificacion from "@/components/clasificaciones/TablaClasificacion";
import {
  obtenerClasificacion,
  obtenerGrupos,
  obtenerHubGrupoClasificacion,
  obtenerPartidos,
  obtenerSeleccionDetalle,
  obtenerSeleccionEspana,
} from "@/lib/api";
import {
  construirJugadoresGrupoDesdeSelecciones,
  hubRankingsGrupoConPlaceholders,
  seleccionesDelGrupoHub,
} from "@/lib/hubRankingsPlaceholders";
import { textoSituacionGrupo } from "@/lib/situacionGrupoNarrativa";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ grupo?: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return {
    title: locale === "es" ? "Clasificaciones" : "Standings",
  };
}

export default async function PaginaClasificaciones({
  params,
  searchParams,
}: Props) {
  const { locale } = await params;
  const { grupo: grupoUrl } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("Clasificaciones");

  const grupos = (await obtenerGrupos()) ?? [];
  const grupoActivo =
    grupoUrl && grupos.some((g) => g.slug === grupoUrl)
      ? grupoUrl
      : grupos[0]?.slug ?? "";

  const [filas, espana, partidosGrupo, hubRankings] = await Promise.all([
    grupoActivo ? obtenerClasificacion(grupoActivo) : Promise.resolve([]),
    obtenerSeleccionEspana(),
    grupoActivo
      ? obtenerPartidos({ grupo: grupoActivo, fase: "grupos" })
      : Promise.resolve([]),
    grupoActivo
      ? obtenerHubGrupoClasificacion(grupoActivo, 10)
      : Promise.resolve(null),
  ]);

  const partidosLista = partidosGrupo ?? [];
  const hub = hubRankings ?? {
    goleadores: [],
    asistentes: [],
    disciplina: [],
  };

  const slugsSelecciones = seleccionesDelGrupoHub(filas ?? [], partidosLista)
    .map((s) => s.slug)
    .filter(Boolean);

  const plantillasGrupo =
    grupoActivo && slugsSelecciones.length > 0
      ? await Promise.all(slugsSelecciones.map((slug) => obtenerSeleccionDetalle(slug)))
      : [];

  const jugadoresGrupo = construirJugadoresGrupoDesdeSelecciones(plantillasGrupo);

  const hubVista = hubRankingsGrupoConPlaceholders(
    grupoActivo || "grupo",
    hub,
    jugadoresGrupo,
  );

  const etiquetasTabla = {
    pos: t("tabla.pos"),
    seleccion: t("tabla.seleccion"),
    pj: t("tabla.pj"),
    g: t("tabla.g"),
    e: t("tabla.e"),
    p: t("tabla.p"),
    gf: t("tabla.gf"),
    gc: t("tabla.gc"),
    dg: t("tabla.dg"),
    pts: t("tabla.pts"),
  };

  const grupoNombre =
    grupos.find((g) => g.slug === grupoActivo)?.nombre ?? "";

  const lineasSituacion =
    filas && filas.length > 0
      ? textoSituacionGrupo(filas, partidosLista, t)
      : [];

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 md:px-10 md:py-12">
      <header className="mb-8">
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

      {grupos.length === 0 ? (
        <div className="tarjeta-mundial px-6 py-14 text-center">
          <h2 className="text-lg font-bold text-white">{t("vacio.grupos_titulo")}</h2>
          <p className="mt-2 text-sm font-light text-slate-400">
            {t("vacio.grupos_mensaje")}
          </p>
        </div>
      ) : (
        <>
          <SelectorGrupoClasificacion
            grupos={grupos}
            grupoActivo={grupoActivo}
          />

          <div className="mt-10">
            <div className="mb-8 border-b border-white/10 pb-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-mundial-cyan/70">
                {t("bloque_grupo_kicker")}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white md:text-3xl">
                {grupoNombre}
              </h2>
            </div>

            <SeccionHubClasificacion indice={1} titulo={t("secciones.partidos")}>
              <PartidosGrupoPorJornada
                key={grupoActivo}
                partidos={partidosLista}
                locale={locale}
              />
            </SeccionHubClasificacion>

            <SeccionHubClasificacion indice={2} titulo={t("secciones.clasificacion")}>
              {!filas || filas.length === 0 ? (
                <div className="tarjeta-mundial px-6 py-12 text-center">
                  <p className="text-sm font-light text-slate-400">
                    {t("vacio.tabla_mensaje")}
                  </p>
                </div>
              ) : (
                <TablaClasificacion
                  filas={filas}
                  etiquetas={etiquetasTabla}
                  destacarSlug={espana?.slug}
                />
              )}
            </SeccionHubClasificacion>

            <SituacionGrupoPanel
              indice={3}
              titulo={t("secciones.situacion")}
              lineas={lineasSituacion}
              vacio={t("vacio.situacion_tabla")}
            />

            <SeccionHubClasificacion indice={4} titulo={t("secciones.rankings")}>
              <HubRankingsGrupoTresColumnas
                goleadores={hubVista.goleadores}
                asistentes={hubVista.asistentes}
                disciplina={hubVista.disciplina}
              />
            </SeccionHubClasificacion>

            <ClasificadosProvisionalEliminatoriasCTA
              filas={filas}
              titulo={t("clasificados_momento.titulo")}
              vacio={t("clasificados_momento.vacio")}
              cta={t("clasificados_momento.cta_eliminatorias")}
            />
          </div>
        </>
      )}
    </main>
  );
}

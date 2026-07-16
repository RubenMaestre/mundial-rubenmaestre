import { ArrowLeft, Calendar, Coins, Trophy, User } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import SeleccionListaPartidosVivoClient from "@/components/selecciones/SeleccionListaPartidosVivoClient";
import PlantillaSeleccion from "@/components/selecciones/PlantillaSeleccion";
import {
  CaminoHaciaLaFinalBlock,
  EliminatoriasSeleccionBlock,
  EstadisticasTorneoSeleccionBlock,
  HistorialMundialStatsBlock,
  JugadoresDestacadosBlock,
  SituacionGrupoBlock,
  UltimosResultadosBlock,
  tieneFilasHistorialMundial,
} from "@/components/selecciones/FichaSeleccionExtras";
import TablaClasificacion from "@/components/clasificaciones/TablaClasificacion";
import { Link } from "@/i18n/navigation";
import {
  obtenerClasificacion,
  obtenerEsquemasBracketMundial,
  obtenerPartidos,
  obtenerSeleccionDetalle,
  obtenerUltimosPartidosExternosSeleccion,
  type HistorialMundialStatsCaja,
  type SeleccionDetalle,
} from "@/lib/api";
import { cargarTraduccionesPlantillaSeleccion } from "@/lib/plantillaSeleccionServer";
import { emojiBandera, srcBanderaSeleccion } from "@/lib/banderas";

type Props = { params: Promise<{ locale: string; slug: string }> };

function textoValorPlantillaMillones(
  raw: string | number | null | undefined,
  locale: string,
): string | null {
  if (raw == null || raw === "") return null;
  const n =
    typeof raw === "number" ? raw : parseFloat(String(raw).replace(",", "."));
  if (Number.isNaN(n)) return null;
  const fmt = new Intl.NumberFormat(locale === "es" ? "es-ES" : "en-GB", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n);
  return `${fmt} M€`;
}

type TraduccionesDetalleSeleccion = Awaited<
  ReturnType<typeof getTranslations<"Selecciones.detalle">>
>;

function FichaFifaSeleccion({
  seleccion,
  locale,
  t,
}: {
  seleccion: SeleccionDetalle;
  locale: string;
  t: TraduccionesDetalleSeleccion;
}) {
  return (
    <div className="space-y-4">
      <dl className="tarjeta-mundial space-y-4 p-5">
        {seleccion.confederacion?.trim() ? (
          <div>
            <dt className="text-xs uppercase tracking-wider text-slate-500">
              {t("confederacion_ficha")}
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-200">
              {seleccion.confederacion}
            </dd>
          </div>
        ) : null}
        {seleccion.posicion_ranking_fifa != null ||
        seleccion.puntos_ranking_fifa != null ? (
          <div>
            <dt className="flex items-center gap-1 text-xs uppercase tracking-wider text-slate-500">
              <Trophy className="h-3.5 w-3.5" aria-hidden />
              {t("posicion_ranking_fifa")}
            </dt>
            {seleccion.posicion_ranking_fifa != null ? (
              <dd className="mt-1 text-2xl font-bold tabular-nums text-white">
                #{seleccion.posicion_ranking_fifa}
              </dd>
            ) : null}
            {seleccion.puntos_ranking_fifa != null ? (
              <dd className="mt-1 text-sm tabular-nums text-slate-400">
                {seleccion.puntos_ranking_fifa.toLocaleString(
                  locale === "es" ? "es-ES" : "en-GB",
                )}{" "}
                <span className="font-normal text-slate-500">
                  {t("puntos_ranking_fifa")}
                </span>
              </dd>
            ) : null}
          </div>
        ) : null}
        {textoValorPlantillaMillones(seleccion.valor_mercado_millones_eur, locale) ? (
          <div>
            <dt className="flex items-center gap-1 text-xs uppercase tracking-wider text-slate-500">
              <Coins className="h-3.5 w-3.5" aria-hidden />
              {t("valor_plantilla_millones")}
            </dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums text-white">
              {textoValorPlantillaMillones(
                seleccion.valor_mercado_millones_eur,
                locale,
              )}
            </dd>
          </div>
        ) : null}
        {seleccion.entrenador ? (
          <div>
            <dt className="flex items-center gap-1 text-xs uppercase tracking-wider text-slate-500">
              <User className="h-3.5 w-3.5" aria-hidden />
              {t("entrenador")}
            </dt>
            <dd className="mt-1 text-sm text-slate-200">{seleccion.entrenador}</dd>
          </div>
        ) : null}
        <div>
          <dt className="text-xs uppercase tracking-wider text-slate-500">
            {t("codigo_fifa")}
          </dt>
          <dd className="mt-1 text-sm tabular-nums text-slate-300">
            {seleccion.codigo_fifa || seleccion.codigo_iso}
          </dd>
        </div>
        {seleccion.grupo ? (
          <div>
            <dt className="text-xs uppercase tracking-wider text-slate-500">
              {t("grupo")}
            </dt>
            <dd className="mt-1">
              <Link
                href="/grupos"
                className="text-sm font-medium text-mundial-cyan hover:text-mundial-acento"
              >
                {seleccion.grupo.nombre}
              </Link>
            </dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}

export async function generateMetadata({ params }: Props) {
  const { slug, locale } = await params;
  const sel = await obtenerSeleccionDetalle(slug);
  if (!sel) {
    return { title: locale === "es" ? "Selección" : "Team" };
  }
  const torneo = locale === "es" ? "Mundial 2026" : "World Cup 2026";
  const texto =
    (sel.descripcion && sel.descripcion.replace(/\s+/g, " ").trim()) ||
    sel.nombre_oficial ||
    sel.nombre;
  const description =
    texto.length > 165 ? `${texto.slice(0, 162).trimEnd()}…` : texto;
  return {
    title: `${sel.nombre} — ${torneo}`,
    description,
    openGraph: {
      title: `${sel.nombre} — ${torneo}`,
      description,
      type: "website",
    },
  };
}

export default async function PaginaDetalleSeleccion({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Selecciones.detalle");
  const tTabla = await getTranslations("Clasificaciones.tabla");
  const tClasificaciones = await getTranslations("Clasificaciones");

  const seleccion = await obtenerSeleccionDetalle(slug);
  if (!seleccion) notFound();

  const jugadores = seleccion.jugadores ?? [];
  const { buildEtiquetas, etiquetaPosicion } =
    await cargarTraduccionesPlantillaSeleccion();

  const grupoSlug = seleccion.grupo?.slug ?? null;

  const [
    proximos,
    todos,
    clasificacionGrupo,
    clasificacionGlobal,
    bracket,
    externos,
    partidosGrupo,
    finalizadosTorneo,
  ] = await Promise.all([
    obtenerPartidos({ seleccion: slug, proximos: true }),
    obtenerPartidos({ seleccion: slug }),
    grupoSlug ? obtenerClasificacion(grupoSlug) : Promise.resolve(null),
    obtenerClasificacion(),
    obtenerEsquemasBracketMundial(),
    obtenerUltimosPartidosExternosSeleccion(slug),
    grupoSlug ? obtenerPartidos({ grupo: grupoSlug }) : Promise.resolve(null),
    obtenerPartidos({ seleccion: slug, estado: "finalizado" }),
  ]);

  const partidosMostrar = proximos?.length ? proximos : (todos ?? []).slice(0, 5);

  const filaClasificacionSeleccion =
    clasificacionGrupo?.find((f) => f.seleccion_slug === slug) ?? null;

  const itemsUltimosExternos =
    externos?.fuente === "api_football" && externos.items?.length
      ? externos.items
      : [];

  const hayBloqueEditorial =
    Boolean(seleccion.descripcion?.trim()) ||
    Boolean(seleccion.historial_mundialista?.trim());

  const historialStatsRaw = seleccion.historial_mundial_stats;
  const historialStats =
    historialStatsRaw && typeof historialStatsRaw === "object"
      ? (historialStatsRaw as HistorialMundialStatsCaja)
      : undefined;
  const mostrarHistorialStats = tieneFilasHistorialMundial(historialStats);

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 md:px-10 md:py-12">
      <Link
        href="/selecciones"
        className="mb-8 inline-flex items-center gap-2 text-sm font-light text-slate-400 transition hover:text-mundial-acento"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t("volver")}
      </Link>

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-5xl">
          {srcBanderaSeleccion(seleccion.codigo_iso, seleccion.bandera) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={srcBanderaSeleccion(seleccion.codigo_iso, seleccion.bandera)!}
              alt=""
              className="h-12 w-12 object-contain"
            />
          ) : (
            <span aria-hidden>{emojiBandera(seleccion.codigo_iso)}</span>
          )}
        </div>
        <div>
          <p className="text-xs font-light uppercase tracking-wider text-slate-500">
            {seleccion.confederacion}
            {seleccion.grupo?.nombre ? ` · ${seleccion.grupo.nombre}` : ""}
          </p>
          <h1 className="mt-1 text-3xl font-bold text-white md:text-4xl">
            {seleccion.nombre}
          </h1>
          {seleccion.nombre_oficial ? (
            <p className="mt-1 text-sm text-slate-400">{seleccion.nombre_oficial}</p>
          ) : null}
        </div>
      </div>

      {hayBloqueEditorial ? (
        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="space-y-4 lg:col-span-8">
              {seleccion.descripcion ? (
                <div className="tarjeta-mundial p-5">
                  <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    {t("descripcion")}
                  </h2>
                  <p className="mt-2 text-sm font-light leading-relaxed text-slate-300">
                    {seleccion.descripcion}
                  </p>
                </div>
              ) : null}
              {seleccion.historial_mundialista ? (
                <div className="tarjeta-mundial p-5">
                  <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    {t("historial")}
                  </h2>
                  <p className="mt-2 whitespace-pre-line text-sm font-light leading-relaxed text-slate-300">
                    {seleccion.historial_mundialista}
                  </p>
                </div>
              ) : null}

              <div
                className={`mt-8 grid gap-8 items-start ${
                  mostrarHistorialStats ? "lg:grid-cols-2" : ""
                }`}
              >
                {mostrarHistorialStats && historialStats ? (
                  <HistorialMundialStatsBlock stats={historialStats} t={t} />
                ) : null}
                <div className="min-w-0">
                  <UltimosResultadosBlock
                    itemsExternos={itemsUltimosExternos}
                    partidosTorneoFinalizados={finalizadosTorneo ?? []}
                    nombreSeleccion={seleccion.nombre}
                    slug={slug}
                    locale={locale}
                    t={t}
                  />
                </div>
              </div>
            </div>

            <aside className="lg:col-span-4">
              <FichaFifaSeleccion seleccion={seleccion} locale={locale} t={t} />
              <div className="mt-6">
                <JugadoresDestacadosBlock
                  jugadores={jugadores}
                  slugSeleccion={slug}
                  t={t}
                />
              </div>
            </aside>
          </div>
      ) : (
        <>
          <div className="mt-8 lg:max-w-md">
            <FichaFifaSeleccion seleccion={seleccion} locale={locale} t={t} />
            <div className="mt-6">
              <JugadoresDestacadosBlock
                jugadores={jugadores}
                slugSeleccion={slug}
                t={t}
              />
            </div>
          </div>
          <div
            className={`mt-8 grid gap-8 items-start ${
              mostrarHistorialStats ? "lg:grid-cols-2" : ""
            }`}
          >
            {mostrarHistorialStats && historialStats ? (
              <HistorialMundialStatsBlock stats={historialStats} t={t} />
            ) : null}
            <div className="min-w-0">
              <UltimosResultadosBlock
                itemsExternos={itemsUltimosExternos}
                partidosTorneoFinalizados={finalizadosTorneo ?? []}
                nombreSeleccion={seleccion.nombre}
                slug={slug}
                locale={locale}
                t={t}
              />
            </div>
          </div>
        </>
      )}

      <div className="mt-10 space-y-10">
        <section aria-labelledby="seleccion-partidos-titulo">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <h2
              id="seleccion-partidos-titulo"
              className="text-lg font-bold text-white"
            >
              {t("partidos")}
            </h2>
            <div className="flex flex-wrap gap-3">
              <Link
                href={`/selecciones/${slug}/datos`}
                className="inline-flex items-center gap-1 text-sm text-mundial-cyan hover:text-mundial-acento"
              >
                {t("ir_datos_torneo")} →
              </Link>
              <Link
                href={`/calendario?seleccion=${slug}`}
                className="inline-flex items-center gap-1 text-sm text-mundial-cyan hover:text-mundial-acento"
              >
                <Calendar className="h-4 w-4" aria-hidden />
                {t("ver_calendario")}
              </Link>
            </div>
          </div>
          {partidosMostrar.length === 0 ? (
            <p className="tarjeta-mundial p-6 text-sm font-light text-slate-400">
              {t("sin_partidos")}
            </p>
          ) : (
            <SeleccionListaPartidosVivoClient
              slug={slug}
              locale={locale}
              partidosMostrarInicial={partidosMostrar}
            />
          )}
        </section>

        {grupoSlug &&
        clasificacionGrupo &&
        clasificacionGrupo.length > 0 ? (
          <section aria-labelledby="seleccion-clasificacion-titulo">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
              <h2
                id="seleccion-clasificacion-titulo"
                className="text-lg font-bold text-white"
              >
                {t("clasificacion_del_grupo")}
                {seleccion.grupo?.nombre ? (
                  <span className="ml-2 font-light text-slate-400">
                    · {seleccion.grupo.nombre}
                  </span>
                ) : null}
              </h2>
              <Link
                href={`/clasificaciones?grupo=${grupoSlug}`}
                className="text-sm text-mundial-cyan hover:text-mundial-acento"
              >
                {t("ver_hub_grupo")} →
              </Link>
            </div>
            <TablaClasificacion
              filas={clasificacionGrupo}
              etiquetas={{
                pos: tTabla("pos"),
                seleccion: tTabla("seleccion"),
                pj: tTabla("pj"),
                g: tTabla("g"),
                e: tTabla("e"),
                p: tTabla("p"),
                gf: tTabla("gf"),
                gc: tTabla("gc"),
                dg: tTabla("dg"),
                pts: tTabla("pts"),
              }}
              destacarSlug={slug}
            />
            {clasificacionGrupo.length > 0 &&
            partidosGrupo &&
            partidosGrupo.length > 0 ? (
              <div className="mt-8">
                <SituacionGrupoBlock
                  filasClasificacion={clasificacionGrupo}
                  partidosGrupo={partidosGrupo}
                  slug={slug}
                  tClas={tClasificaciones}
                />
              </div>
            ) : null}
          </section>
        ) : null}

        <PlantillaSeleccion
          seleccionSlug={slug}
          jugadores={jugadores}
          etiquetas={buildEtiquetas(jugadores.length)}
          etiquetaPosicion={etiquetaPosicion}
        />

        {seleccion.estadisticas_torneo ? (
          <EstadisticasTorneoSeleccionBlock stats={seleccion.estadisticas_torneo} t={t} />
        ) : null}

        {bracket &&
        grupoSlug &&
        clasificacionGrupo &&
        clasificacionGrupo.length > 0 ? (
          <CaminoHaciaLaFinalBlock
            slug={slug}
            nombreSeleccion={seleccion.nombre}
            grupoNombre={seleccion.grupo?.nombre ?? null}
            filaSeleccion={filaClasificacionSeleccion}
            clasificacionCompleta={clasificacionGlobal}
            r32={bracket.r32}
            elim={bracket.elim}
            locale={locale}
            t={t}
          />
        ) : null}

        <EliminatoriasSeleccionBlock
          partidos={todos ?? []}
          slug={slug}
          locale={locale}
          t={t}
        />
      </div>
    </main>
  );
}

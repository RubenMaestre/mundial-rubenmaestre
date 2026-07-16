import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import FichaPartidoBloquesApiFootball from "@/components/ficha-partido/FichaPartidoBloquesApiFootball";
import FichaPartidoBloqueSede from "@/components/ficha-partido/FichaPartidoBloqueSede";
import FichaPartidoCaminoTitulo from "@/components/ficha-partido/FichaPartidoCaminoTitulo";
import FichaPartidoClasificacionGrupo from "@/components/ficha-partido/FichaPartidoClasificacionGrupo";
import FichaPartidoHero from "@/components/ficha-partido/FichaPartidoHero";
import FichaPartidoInfoRapida from "@/components/ficha-partido/FichaPartidoInfoRapida";
import { lineasUltimosResultadosFichaPartido } from "@/components/selecciones/FichaSeleccionExtras";
import FichaPartidoMismoGrupo from "@/components/ficha-partido/FichaPartidoMismoGrupo";
import FichaPartidoResultadoClient from "@/components/ficha-partido/FichaPartidoResultadoClient";
import { Link } from "@/i18n/navigation";
import {
  obtenerClasificacion,
  obtenerEstadioDetalle,
  obtenerPartidoPorNumero,
  obtenerPartidos,
  obtenerSeleccionDetalle,
  obtenerUltimosPartidosExternosSeleccion,
  type ClasificacionFila,
} from "@/lib/api";
import { etiquetasCaminoAlTitulo, type FaseCamino } from "@/lib/fichaPartidoCamino";
import { formatearDiaCalendario, formatearHora } from "@/lib/fechas";
import { API_FOOTBALL_STAT_TRADUCCION_KEYS } from "@/lib/apiFootballSnapshotUi";

type Props = {
  params: Promise<{ locale: string; numero: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, numero } = await params;
  const numeroInt = parseInt(numero, 10);
  if (Number.isNaN(numeroInt)) {
    return { title: locale === "es" ? "Partido" : "Match" };
  }
  const partido = await obtenerPartidoPorNumero(numeroInt);
  if (!partido) {
    return { title: locale === "es" ? "Partido" : "Match" };
  }
  const t = await getTranslations({ locale, namespace: "Partido" });
  const tituloCorto = t("meta_titulo", {
    local: partido.seleccion_local_nombre,
    visitante: partido.seleccion_visitante_nombre,
  });
  const cuando =
    partido.fecha_hora_espana != null
      ? `${formatearDiaCalendario(partido.fecha_hora_espana, locale)} · ${formatearHora(partido.fecha_hora_espana, locale)}${
          locale === "es"
            ? " (hora peninsular en España)"
            : " (Spain — mainland & Balearic Islands)"
        }`
      : locale === "es"
        ? "Horario por confirmar"
        : "Kick-off time TBC";
  const description = t("meta_og_descripcion", {
    numero: partido.numero_partido,
    fase: partido.fase_etiqueta,
    local: partido.seleccion_local_nombre,
    visitante: partido.seleccion_visitante_nombre,
    estadio: partido.estadio_nombre,
    sede: partido.sede_nombre,
    cuando,
    estado: partido.estado_etiqueta,
  });
  const ogTitle = t("meta_og_titulo", {
    local: partido.seleccion_local_nombre,
    visitante: partido.seleccion_visitante_nombre,
    numero: partido.numero_partido,
  });
  const path = `/${locale}/partidos/${numeroInt}`;
  return {
    title: tituloCorto,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: ogTitle,
      description,
      url: path,
      siteName: "Mundial 2026 Data Room",
      locale: locale === "es" ? "es_ES" : "en_US",
      type: "website",
      images: [
        {
          url: "/logo/card_og_mundial.png",
          width: 1536,
          height: 1024,
          alt: ogTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: ["/logo/card_og_mundial.png"],
    },
  };
}

function posicionEnGrupo(
  filas: ClasificacionFila[] | null | undefined,
  slug: string,
): number | null {
  if (!filas?.length) return null;
  const f = filas.find((r) => r.seleccion_slug === slug);
  return f?.posicion ?? null;
}

export default async function PaginaPartido({ params }: Props) {
  const { locale, numero } = await params;
  const numeroInt = parseInt(numero, 10);
  if (Number.isNaN(numeroInt)) notFound();

  setRequestLocale(locale);
  const t = await getTranslations("Partido");
  const tf = await getTranslations("Partido.ficha");
  const tUlt = await getTranslations("Selecciones.detalle");
  const tElimFases = await getTranslations("Eliminatorias.fases");

  const partido = await obtenerPartidoPorNumero(numeroInt);
  if (!partido) notFound();

  const grupoSlug = partido.grupo_slug;

  const [
    estadio,
    localDet,
    visitDet,
    clasificacion,
    partidosGrupo,
    partidosLocal,
    partidosVisitante,
    externosLocal,
    externosVisitante,
  ] = await Promise.all([
    obtenerEstadioDetalle(partido.estadio_slug),
    obtenerSeleccionDetalle(partido.seleccion_local_slug),
    obtenerSeleccionDetalle(partido.seleccion_visitante_slug),
    grupoSlug ? obtenerClasificacion(grupoSlug) : Promise.resolve(null),
    grupoSlug ? obtenerPartidos({ grupo: grupoSlug }) : Promise.resolve(null),
    obtenerPartidos({ seleccion: partido.seleccion_local_slug }),
    obtenerPartidos({ seleccion: partido.seleccion_visitante_slug }),
    obtenerUltimosPartidosExternosSeleccion(partido.seleccion_local_slug),
    obtenerUltimosPartidosExternosSeleccion(partido.seleccion_visitante_slug),
  ]);

  const filasClasif = clasificacion ?? null;
  const listaGrupo = partidosGrupo ?? [];
  const listaLocal = partidosLocal ?? [];
  const listaVisit = partidosVisitante ?? [];

  const itemsUltimosExtLocal =
    externosLocal?.fuente === "api_football" && externosLocal.items?.length
      ? externosLocal.items
      : [];
  const itemsUltimosExtVisit =
    externosVisitante?.fuente === "api_football" && externosVisitante.items?.length
      ? externosVisitante.items
      : [];

  const finalizadosTorneoLocal = listaLocal.filter((p) => p.estado === "finalizado");
  const finalizadosTorneoVisit = listaVisit.filter((p) => p.estado === "finalizado");

  const ultimosLineasLocal = lineasUltimosResultadosFichaPartido({
    itemsExternos: itemsUltimosExtLocal,
    partidosTorneoFinalizados: finalizadosTorneoLocal,
    nombreSeleccion: partido.seleccion_local_nombre,
    slug: partido.seleccion_local_slug,
    locale,
    t: tUlt as (key: string, values?: Record<string, string | number>) => string,
  });
  const ultimosLineasVisitante = lineasUltimosResultadosFichaPartido({
    itemsExternos: itemsUltimosExtVisit,
    partidosTorneoFinalizados: finalizadosTorneoVisit,
    nombreSeleccion: partido.seleccion_visitante_nombre,
    slug: partido.seleccion_visitante_slug,
    locale,
    t: tUlt as (key: string, values?: Record<string, string | number>) => string,
  });

  const pasosCamino = etiquetasCaminoAlTitulo(
    partido.fase,
    partido.grupo_nombre,
    (clave: FaseCamino) => tElimFases(clave),
  );

  const tzSede = partido.zona_horaria_sede?.trim();
  const pieZonaIana =
    tzSede && tzSede.length > 0 ? tf("hero.zona_iana", { tz: tzSede }) : undefined;

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10 md:px-10 md:py-12">
      <Link
        href="/calendario"
        className="mb-8 inline-flex items-center gap-2 text-sm font-light text-slate-400 transition hover:text-mundial-acento"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t("volver_calendario")}
      </Link>

      <div className="space-y-12 md:space-y-14">
        <FichaPartidoHero
          partido={partido}
          locale={locale}
          etiquetas={{
            horaEspana: tf("hero.hora_espana"),
            etiquetaColumnaLocal: tf("hero.hora_local_en_sede", {
              sede: partido.sede_nombre || "—",
            }),
            horaLocalSinDato: tf("hero.hora_local_sin_dato"),
            deltaIgual: tf("hero.delta_igual"),
            deltaMenos: tf("hero.delta_menos"),
            deltaMas: tf("hero.delta_mas"),
            pieZonaIana,
            verGrupo: tf("hero.ver_grupo"),
            verSede: tf("hero.ver_sede"),
            jornadaGrupoSeparador: tf("hero.jornada_grupo_sep"),
            anadirCalendario: tf("hero.anadir_calendario"),
            compartir: tf("hero.compartir"),
            compartirEn: tf("hero.compartir_en"),
            compartirCopiarEnlace: tf("hero.compartir_copiar_enlace"),
            compartirX: tf("hero.compartir_x"),
            compartirWhatsapp: tf("hero.compartir_whatsapp"),
            compartirFacebook: tf("hero.compartir_facebook"),
            compartirLinkedin: tf("hero.compartir_linkedin"),
            compartirNativo: tf("hero.compartir_nativo"),
            copiado: tf("hero.copiado"),
            compartirNoDisponible: tf("hero.compartir_no"),
            rtveLogoAlt: tf("hero.rtve_logo_alt"),
          }}
        />

        <section aria-labelledby="ficha-resultado-titulo">
          <h2
            id="ficha-resultado-titulo"
            className="mb-4 text-sm font-medium uppercase tracking-[0.14em] text-slate-400"
          >
            {tf("resultado.titulo")}
          </h2>
          <FichaPartidoResultadoClient
            numeroPartido={partido.numero_partido}
            partidoInicial={partido}
            locale={locale}
            etiquetas={{
              cuentaAtras: tf("resultado.cuenta_atras"),
              esperandoInicio: tf("resultado.esperando_inicio"),
              actualizacionAuto: tf("resultado.actualizacion_auto"),
              enDirecto: tf("resultado.en_directo"),
              final: tf("resultado.final"),
              minutoPlaceholder: tf("resultado.minuto_placeholder"),
              sinMarcador: tf("resultado.sin_marcador"),
              minutoDesdeApi: tf("resultado.minuto_desde_api"),
            }}
          />
        </section>

        <FichaPartidoInfoRapida
          nombreLocal={partido.seleccion_local_nombre}
          slugLocal={partido.seleccion_local_slug}
          nombreVisitante={partido.seleccion_visitante_nombre}
          slugVisitante={partido.seleccion_visitante_slug}
          local={localDet}
          visitante={visitDet}
          posicionLocal={posicionEnGrupo(filasClasif, partido.seleccion_local_slug)}
          posicionVisitante={posicionEnGrupo(filasClasif, partido.seleccion_visitante_slug)}
          ultimosLineasLocal={ultimosLineasLocal}
          ultimosLineasVisitante={ultimosLineasVisitante}
          etiquetas={{
            titulo: tf("info.titulo"),
            rankingFifa: tf("info.ranking_fifa"),
            entrenador: tf("info.entrenador"),
            posicionGrupo: tf("info.posicion_grupo"),
            sinPosicion: tf("info.sin_posicion"),
            ultimos5Titulo: tf("info.ultimos_5"),
            ultimosVacio: tUlt("ultimos_resultados.vacio"),
            verSeleccion: tf("info.ver_seleccion"),
          }}
        />

        {grupoSlug && filasClasif && filasClasif.length > 0 ? (
          <FichaPartidoClasificacionGrupo
            filas={filasClasif}
            grupoSlug={grupoSlug}
            destacarSlugs={[partido.seleccion_local_slug, partido.seleccion_visitante_slug]}
            etiquetas={{
              titulo: tf("clasificacion.titulo"),
              verCompleta: tf("clasificacion.ver_completa"),
              pos: tf("clasificacion.pos"),
              equipo: tf("clasificacion.equipo"),
              pts: tf("clasificacion.pts"),
            }}
          />
        ) : null}

        {estadio ? (
          <FichaPartidoBloqueSede
            estadio={estadio}
            locale={locale}
            etiquetas={{
              titulo: tf("sede.titulo"),
              capacidad: tf("sede.capacidad"),
              espectadores: tf("sede.espectadores"),
              verFichaSede: tf("sede.ver_ficha"),
            }}
          />
        ) : null}

        <FichaPartidoBloquesApiFootball
          partidoInicial={partido}
          numeroPartido={partido.numero_partido}
          locale={locale}
          jugadoresLocal={localDet?.jugadores ?? []}
          jugadoresVisitante={visitDet?.jugadores ?? []}
          etiquetas={{
            timelineTitulo: tf("api_snapshot.timeline_titulo"),
            timelinePartidoSinComenzar: tf("api_snapshot.timeline_partido_sin_comenzar"),
            timelineSinEventos: tf("api_snapshot.timeline_sin_eventos"),
            plantillasTitulo: tf("api_snapshot.plantillas_titulo"),
            plantillaConvocatoria: tf("api_snapshot.plantilla_convocatoria"),
            statsTitulo: tf("api_snapshot.stats_titulo"),
            statsColLocal: tf("api_snapshot.stats_col_local"),
            statsColVisitante: tf("api_snapshot.stats_col_visitante"),
            statsColMetrica: tf("api_snapshot.stats_col_metrica"),
            titulares: tf("api_snapshot.titulares"),
            suplentes: tf("api_snapshot.suplentes"),
            sistema: tf("api_snapshot.sistema"),
            jugadoresTitulo: tf("api_snapshot.jugadores_titulo"),
            tablaJugador: tf("api_snapshot.tabla_jugador"),
            tablaRating: tf("api_snapshot.tabla_rating"),
            min: tf("api_snapshot.min"),
            eventos: {
              ev_goal: tf("api_snapshot.ev_goal"),
              ev_own_goal: tf("api_snapshot.ev_own_goal"),
              ev_penalty: tf("api_snapshot.ev_penalty"),
              ev_free_kick: tf("api_snapshot.ev_free_kick"),
              ev_corner: tf("api_snapshot.ev_corner"),
              ev_card_generic: tf("api_snapshot.ev_card_generic"),
              ev_yellow: tf("api_snapshot.ev_yellow"),
              ev_red: tf("api_snapshot.ev_red"),
              ev_second_yellow: tf("api_snapshot.ev_second_yellow"),
              ev_var: tf("api_snapshot.ev_var"),
              ev_assist_prefix: tf("api_snapshot.ev_assist_prefix"),
            },
            statEtiquetas: Object.fromEntries(
              API_FOOTBALL_STAT_TRADUCCION_KEYS.map((k) => [
                k,
                (tf as (key: string) => string)(`api_snapshot.${k}`),
              ]),
            ),
          }}
        />

        {grupoSlug && listaGrupo.length > 0 ? (
          <FichaPartidoMismoGrupo
            partidos={listaGrupo}
            numeroActual={partido.numero_partido}
            locale={locale}
            etiquetas={{
              titulo: tf("mismo_grupo.titulo"),
              vacio: tf("mismo_grupo.vacio"),
            }}
          />
        ) : null}

        {pasosCamino.length > 0 ? (
          <FichaPartidoCaminoTitulo titulo={tf("camino.titulo")} pasos={pasosCamino} />
        ) : null}

        {partido.notas ? (
          <div className="tarjeta-mundial p-5 md:p-6">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {t("notas")}
            </p>
            <p className="mt-2 text-sm font-light leading-relaxed text-slate-300">
              {partido.notas}
            </p>
          </div>
        ) : null}
      </div>
    </main>
  );
}

"use client";

import { ArrowUpRight, Building2, MapPin, Sparkles } from "lucide-react";
import Image from "next/image";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";

import LogoRtveAbierto from "@/components/media/LogoRtveAbierto";
import { Link } from "@/i18n/navigation";
import BanderaSeleccionCircular from "@/components/ui/BanderaSeleccionCircular";
import {
  type DisciplinaTorneoFila,
  type GoleadorTorneoFila,
  type PartidoLista,
  obtenerGoleadoresTorneoSeleccion,
  obtenerPartidos,
} from "@/lib/api";
import {
  formatearDiaSemanaCortoYHora,
  formatearFechaNumericaEspana,
  formatearHora,
} from "@/lib/fechas";
import { resolverPresentacionMarcadorTicker } from "@/lib/matchTickerDisplay";
import { etiquetaContextoSuperiorPartido } from "@/lib/partidoTarjetaContexto";
import { esPartidoCalendarioPlaceholder } from "@/lib/partidos";

const SLUG_ESPANA = "espana";
const REFRESH_MS = 60_000;
const TOP = 3;

function imagenEstadioConNextImage(src: string): boolean {
  return src.trim().startsWith("https://");
}

type Props = {
  retraso?: number;
};

function elegirProximoPartido(
  enDirecto: PartidoLista[] | null,
  proximos: PartidoLista[] | null,
): PartidoLista | null {
  const live = (enDirecto ?? []).find((p) => p.estado === "en_directo");
  if (live) return live;
  const primeroProximo = proximos?.[0];
  if (primeroProximo) return primeroProximo;
  return null;
}

function TarjetaProximoTipoTicker({
  partido,
  locale,
  t,
  tTicker,
}: {
  partido: PartidoLista;
  locale: string;
  t: ReturnType<typeof useTranslations>;
  tTicker: ReturnType<typeof useTranslations>;
}) {
  const placeholder = esPartidoCalendarioPlaceholder(partido);
  const sede = partido.sede_nombre?.trim();
  const estadio = partido.estadio_nombre?.trim();
  const marcadorUi = resolverPresentacionMarcadorTicker(partido);
  const enDirecto = partido.estado === "en_directo";
  const finalizado = partido.estado === "finalizado";
  const aplazado = partido.estado === "aplazado";
  const programado = partido.estado === "programado";
  const rtve = Boolean(partido.tv_rtve_abierto);
  const imgEstadio = partido.estadio_imagen_principal?.trim();
  const hrefSede = partido.sede_slug?.trim() ? `/sedes/${partido.sede_slug.trim()}` : null;

  const borde = enDirecto
    ? "border-mundial-verde/35 bg-mundial-verde/[0.07]"
    : "border-white/10 bg-mundial-fondo/50";

  const columnaEstadioSoloImagen = (
    <div className="relative flex h-full min-h-[8.5rem] overflow-hidden rounded-lg border border-white/5 bg-black/25 sm:min-h-[6.5rem]">
      <div className="relative aspect-[5/3] w-full min-h-[6rem] sm:min-h-0 sm:flex-1">
        {imgEstadio ? (
          imagenEstadioConNextImage(imgEstadio) ? (
            <Image
              src={imgEstadio}
              alt=""
              fill
              className="object-cover"
              sizes="(max-width:640px) 100vw, 140px"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- URLs no HTTPS (p. ej. ficheros locales)
            <img src={imgEstadio} alt="" className="h-full w-full object-cover" />
          )
        ) : (
          <div className="flex h-full min-h-[6rem] items-center justify-center bg-white/[0.03] sm:min-h-0">
            <Building2 className="h-8 w-8 text-slate-600" aria-hidden />
          </div>
        )}
      </div>
    </div>
  );

  const enlaceSedeVisual = hrefSede ? (
    <Link
      href={hrefSede}
      className="group block h-full outline-none transition hover:ring-2 hover:ring-home-cyan/40 focus-visible:ring-2 focus-visible:ring-home-cyan/50"
      aria-label={t("enlace_sede")}
    >
      {columnaEstadioSoloImagen}
    </Link>
  ) : (
    columnaEstadioSoloImagen
  );

  const bloqueUbicacionYFichaPartido = (
    <div className="mt-2 space-y-1.5 border-t border-white/5 pt-2">
      {estadio ? (
        <p className="flex items-start gap-1.5 text-[10px] leading-snug text-slate-400">
          <Building2 className="mt-0.5 h-3 w-3 shrink-0 opacity-80" aria-hidden />
          <span className="min-w-0 break-words">{estadio}</span>
        </p>
      ) : null}
      {sede ? (
        <p className="flex items-start gap-1.5 text-[10px] leading-snug text-slate-500">
          <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-mundial-cyan/75" aria-hidden />
          <span className="min-w-0 break-words">{sede}</span>
        </p>
      ) : null}
      {partido.tv_espana && !rtve ? (
        <p className="truncate text-[9px] text-slate-600">{partido.tv_espana}</p>
      ) : null}
      <Link
        href={`/partidos/${partido.numero_partido}`}
        className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-semibold uppercase tracking-wide text-home-cyan transition hover:text-home-cyan/85"
      >
        {t("ir_ficha_partido")}
        <span aria-hidden>→</span>
      </Link>
    </div>
  );

  return (
    <div className={`rounded-xl border px-3 py-2.5 ${borde}`}>
      <div className="text-[9px] font-medium uppercase tracking-wider text-slate-500">
        <span className="block truncate">
          {etiquetaContextoSuperiorPartido(partido)}
        </span>
      </div>

      {placeholder ? (
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-stretch">
          <div className="min-w-0 sm:col-span-2">
            <Link
              href={`/partidos/${partido.numero_partido}`}
              className="block text-center transition hover:opacity-90 sm:text-left"
            >
              <p className="line-clamp-2 text-[11px] font-medium leading-snug text-slate-200">
                {partido.notas}
              </p>
              <div className="mt-2 flex flex-col items-center border-t border-white/5 pt-1.5 sm:items-start sm:border-t-0 sm:pt-0">
                <time
                  dateTime={partido.fecha_hora_espana ?? undefined}
                  className="text-sm font-bold tabular-nums text-white"
                >
                  {formatearFechaNumericaEspana(partido.fecha_hora_espana, locale)}
                </time>
                <span className="text-[10px] tabular-nums text-slate-500">
                  {formatearDiaSemanaCortoYHora(partido.fecha_hora_espana, locale)}
                </span>
                <span className="mt-1 text-[9px] font-medium uppercase tracking-wider text-slate-500">
                  {tTicker("sin_comenzar")}
                </span>
                {rtve ? (
                  <span className="mt-1.5 flex justify-center sm:justify-start">
                    <LogoRtveAbierto variant="ticker" alt={tTicker("rtve_logo_alt")} />
                  </span>
                ) : null}
                <span className="text-base font-bold tabular-nums text-white/30">
                  {marcadorUi.textoCentro}
                </span>
              </div>
            </Link>
            {bloqueUbicacionYFichaPartido}
          </div>
          <div className="min-w-0 sm:col-span-1 sm:flex sm:flex-col">{enlaceSedeVisual}</div>
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-stretch">
          <div className="min-w-0 sm:col-span-2">
            <Link
              href={`/partidos/${partido.numero_partido}`}
              className="block rounded-lg transition hover:bg-white/[0.03]"
            >
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 py-0.5 sm:gap-2">
                <div className="flex min-w-0 flex-col items-center gap-1 text-center">
                  <BanderaSeleccionCircular
                    codigoIso={partido.seleccion_local_codigo_iso}
                    banderaApi={partido.seleccion_local_bandera}
                    nombre={partido.seleccion_local_nombre}
                    tamano="sm"
                  />
                  <span className="w-full truncate text-[11px] font-semibold leading-tight text-white">
                    {partido.seleccion_local_nombre}
                  </span>
                </div>

                <div className="flex min-w-[4.25rem] flex-col items-center justify-center px-0.5 text-center sm:min-w-[4.5rem]">
                  {programado || aplazado ? (
                    <>
                      <time
                        dateTime={partido.fecha_hora_espana ?? undefined}
                        className="text-sm font-bold tabular-nums leading-none text-white"
                      >
                        {formatearFechaNumericaEspana(partido.fecha_hora_espana, locale)}
                      </time>
                      <span className="mt-0.5 text-[10px] tabular-nums text-slate-500">
                        {aplazado
                          ? partido.estado_etiqueta
                          : formatearDiaSemanaCortoYHora(partido.fecha_hora_espana, locale)}
                      </span>
                      {!aplazado ? (
                        <>
                          <span className="mt-1 text-[8px] font-medium uppercase tracking-wider text-slate-500">
                            {tTicker("sin_comenzar")}
                          </span>
                          {rtve ? (
                            <span className="mt-1 flex justify-center">
                              <LogoRtveAbierto variant="ticker" alt={tTicker("rtve_logo_alt")} />
                            </span>
                          ) : null}
                          <span className="text-base font-bold tabular-nums text-white/35">
                            {marcadorUi.textoCentro}
                          </span>
                        </>
                      ) : null}
                    </>
                  ) : null}

                  {enDirecto ? (
                    <>
                      <span className="text-lg font-bold tabular-nums text-white">
                        {marcadorUi.textoCentro}
                      </span>
                      <span className="mt-0.5 text-[9px] font-medium uppercase tracking-wider text-mundial-verde">
                        {tTicker("live")}
                      </span>
                      <span className="mt-0.5 text-[10px] tabular-nums text-mundial-cyan/90">
                        {formatearHora(partido.fecha_hora_espana, locale)}
                      </span>
                    </>
                  ) : null}

                  {finalizado ? (
                    <>
                      <span className="text-lg font-bold tabular-nums text-white">
                        {marcadorUi.textoCentro}
                      </span>
                      <span className="mt-0.5 text-[9px] font-medium uppercase tracking-wider text-slate-500">
                        {tTicker("final")}
                      </span>
                    </>
                  ) : null}

                  {!programado && !aplazado && !enDirecto && !finalizado ? (
                    <>
                      <span className="text-sm font-bold tabular-nums text-slate-300">
                        {marcadorUi.textoCentro}
                      </span>
                      <span className="text-[9px] text-slate-500">{partido.estado_etiqueta}</span>
                    </>
                  ) : null}
                </div>

                <div className="flex min-w-0 flex-col items-center gap-1 text-center">
                  <BanderaSeleccionCircular
                    codigoIso={partido.seleccion_visitante_codigo_iso}
                    banderaApi={partido.seleccion_visitante_bandera}
                    nombre={partido.seleccion_visitante_nombre}
                    tamano="sm"
                  />
                  <span className="w-full truncate text-[11px] font-semibold leading-tight text-white">
                    {partido.seleccion_visitante_nombre}
                  </span>
                </div>
              </div>
            </Link>
            {bloqueUbicacionYFichaPartido}
          </div>

          <div className="min-w-0 sm:col-span-1 sm:flex sm:flex-col">{enlaceSedeVisual}</div>
        </div>
      )}
    </div>
  );
}

export default function CeldaEspanaHome({ retraso = 0.35 }: Props) {
  const t = useTranslations("Home.modulos.espana");
  const tTicker = useTranslations("Cabecera.ticker");
  const locale = useLocale();

  const [proximo, setProximo] = useState<PartidoLista | null>(null);
  const [goleadores, setGoleadores] = useState<GoleadorTorneoFila[]>([]);
  const [disciplina, setDisciplina] = useState<DisciplinaTorneoFila[]>([]);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    const [directo, proximos, stats] = await Promise.all([
      obtenerPartidos({ espana: true, estado: "en_directo" }),
      obtenerPartidos({ espana: true, proximos: true }),
      obtenerGoleadoresTorneoSeleccion(SLUG_ESPANA, 12),
    ]);
    setProximo(elegirProximoPartido(directo, proximos));
    setGoleadores((stats?.goleadores ?? []).slice(0, TOP));
    setDisciplina((stats?.disciplina ?? []).slice(0, TOP));
    setCargando(false);
  }, []);

  useEffect(() => {
    let activo = true;
    const t0 = window.setTimeout(() => {
      if (activo) void cargar();
    }, 0);
    const id = window.setInterval(() => {
      if (activo) void cargar();
    }, REFRESH_MS);
    return () => {
      activo = false;
      window.clearTimeout(t0);
      window.clearInterval(id);
    };
  }, [cargar]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.8,
        delay: retraso,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <div className="modulo-hud modulo-hud--destacado relative flex h-full min-h-[260px] flex-col gap-2.5 overflow-hidden p-4 md:min-h-0 md:gap-3 md:p-5">
        <div
          className="pointer-events-none absolute -right-16 -top-12 h-40 w-40 rounded-full bg-home-cyan/10 blur-3xl"
          aria-hidden
        />

        <div className="relative flex items-start justify-between gap-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-home-cyan/25 bg-home-cyan/10 text-home-cyan/90">
            <Sparkles className="h-5 w-5" aria-hidden />
          </div>
          <Link
            href={`/selecciones/${SLUG_ESPANA}`}
            className="text-slate-600 transition hover:text-home-cyan"
            aria-label={t("enlace_hub")}
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <h3 className="relative text-sm font-bold uppercase tracking-[0.14em] text-white">
          {t("titulo")}
        </h3>

        <div className="relative space-y-2">
          <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-home-cyan/80">
            {t("proximo")}
          </p>
          {cargando ? (
            <p className="text-xs text-slate-500">…</p>
          ) : !proximo ? (
            <p className="text-xs font-light text-slate-500">{t("sin_proximo")}</p>
          ) : (
            <TarjetaProximoTipoTicker partido={proximo} locale={locale} t={t} tTicker={tTicker} />
          )}
        </div>

        <div className="relative grid min-h-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              {t("goleadores")}
            </p>
            <div className="mt-1.5 overflow-x-auto rounded-md border border-white/10">
              <table className="w-full min-w-0 text-left text-[10px]">
                <thead className="border-b border-white/10 bg-white/[0.03] text-[8px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="w-4 px-1 py-1">{t("col_num")}</th>
                    <th className="px-1 py-1">{t("col_jugador")}</th>
                    <th className="w-6 px-1 py-1 text-right">{t("col_gol")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-200">
                  {cargando ? (
                    <tr>
                      <td colSpan={3} className="px-1 py-2 text-slate-500">
                        …
                      </td>
                    </tr>
                  ) : goleadores.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-1 py-2 text-slate-600">
                        —
                      </td>
                    </tr>
                  ) : (
                    goleadores.map((f, idx) => (
                      <tr key={`g-${f.api_football_id}-${idx}`}>
                        <td className="px-1 py-1 font-mono text-slate-500">{idx + 1}</td>
                        <td className="max-w-[6rem] truncate px-1 py-1 font-medium text-white">
                          {f.jugador_id != null ? (
                            <Link
                              href={`/selecciones/${SLUG_ESPANA}/jugadores/${f.jugador_id}`}
                              className="block truncate transition hover:text-home-cyan"
                            >
                              {f.nombre}
                            </Link>
                          ) : (
                            <span className="block truncate">{f.nombre}</span>
                          )}
                        </td>
                        <td className="px-1 py-1 text-right tabular-nums font-semibold text-home-cyan/90">
                          {f.goles}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              {t("disciplina")}
            </p>
            <div className="mt-0.5 overflow-x-auto rounded-md border border-white/10">
              <table className="w-full min-w-0 text-left text-[10px]">
                <thead className="border-b border-white/10 bg-white/[0.03] text-[8px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="w-4 px-1 py-1">{t("col_num")}</th>
                    <th className="px-1 py-1">{t("col_jugador")}</th>
                    <th className="w-8 px-1 py-1 text-right">{t("col_ayr")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-200">
                  {cargando ? (
                    <tr>
                      <td colSpan={3} className="px-1 py-2 text-slate-500">
                        …
                      </td>
                    </tr>
                  ) : disciplina.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-1 py-2 text-slate-600">
                        —
                      </td>
                    </tr>
                  ) : (
                    disciplina.map((f, idx) => (
                      <tr key={`d-${f.api_football_id}-${idx}`}>
                        <td className="px-1 py-1 font-mono text-slate-500">{idx + 1}</td>
                        <td className="max-w-[6rem] truncate px-1 py-1 font-medium text-white">
                          {f.jugador_id != null ? (
                            <Link
                              href={`/selecciones/${SLUG_ESPANA}/jugadores/${f.jugador_id}`}
                              className="block truncate transition hover:text-home-cyan"
                            >
                              {f.nombre}
                            </Link>
                          ) : (
                            <span className="block truncate">{f.nombre}</span>
                          )}
                        </td>
                        <td className="px-1 py-1 text-right tabular-nums text-amber-200/90">
                          {f.amarillas}/{f.rojas}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="relative mt-auto border-t border-white/5 pt-2">
          <Link
            href={`/selecciones/${SLUG_ESPANA}`}
            className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-home-cyan transition hover:text-home-cyan/80"
          >
            {t("enlace_hub")}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

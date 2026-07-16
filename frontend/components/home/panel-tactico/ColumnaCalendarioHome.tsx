"use client";

import { Building2, Calendar, MapPin } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type { PartidoLista } from "@/lib/api";
import { emojiBandera, srcBanderaSeleccion } from "@/lib/banderas";
import {
  formatearDiaSemanaCortoYHora,
  formatearFechaNumericaEspana,
  kickoffEsEstrictamenteFuturo,
} from "@/lib/fechas";
import { esPartidoCalendarioPlaceholder } from "@/lib/partidos";

type Props = {
  partidos: PartidoLista[];
};

function etiquetaContextoSuperior(p: PartidoLista): string {
  if (p.grupo_nombre?.trim()) {
    return p.grupo_nombre.trim().toLocaleUpperCase("es");
  }
  return p.fase_etiqueta;
}

/** Misma presentación que `FilaEquipoGrupo` con `etiqueta="fifa"` y `compacto` (panel Selecciones home). */
function EquipoLineaComoSeleccionesHome({
  codigoIso,
  banderaApi,
  nombre,
  codigoFifa,
}: {
  codigoIso: string;
  banderaApi: string;
  nombre: string;
  codigoFifa?: string;
}) {
  const esEspana = codigoIso.toLowerCase() === "es";
  const srcBandera = srcBanderaSeleccion(codigoIso, banderaApi) || "";
  const texto = (codigoFifa?.trim() || codigoIso.toUpperCase()).trim();

  return (
    <div
      className={`flex w-full items-center justify-center gap-1 py-0.5 ${
        esEspana ? "text-home-cyan" : "text-slate-200"
      }`}
      title={nombre}
    >
      {srcBandera ? (
        // eslint-disable-next-line @next/next/no-img-element -- rutas /media y URLs API
        <img
          src={srcBandera}
          alt=""
          className="h-3 w-4 shrink-0 object-contain"
          loading="lazy"
        />
      ) : (
        <span className="w-4 shrink-0 text-center text-xs leading-none" aria-hidden>
          {emojiBandera(codigoIso)}
        </span>
      )}
      <span className="min-w-0 truncate text-center text-[11px] font-medium uppercase tracking-wide tabular-nums">
        {texto}
      </span>
    </div>
  );
}

export default function ColumnaCalendarioHome({ partidos }: Props) {
  const t = useTranslations("Home.secciones.calendario");
  const locale = useLocale();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const partidosVisibles = useMemo(
    () => partidos.filter((p) => kickoffEsEstrictamenteFuturo(p.fecha_hora_espana)),
    [partidos, tick],
  );
  const preview = partidosVisibles.slice(0, 8);

  return (
    <article className="modulo-hud flex h-full min-h-0 flex-col overflow-hidden">
      <header className="shrink-0 border-b border-white/5 px-3 py-3 md:px-4">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-home-cyan" aria-hidden />
          <h2 className="text-[10px] font-bold uppercase tracking-[0.18em] text-white">
            {t("titulo_corto")}
          </h2>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {preview.length > 0 ? (
          <ul className="divide-y divide-white/5">
            {preview.map((p) => {
              const sede = p.sede_nombre?.trim();
              const placeholder = esPartidoCalendarioPlaceholder(p);

              return (
                <li key={p.id}>
                  <Link
                    href={`/partidos/${p.numero_partido}`}
                    className="block px-3 py-3 transition hover:bg-white/5 md:px-4"
                  >
                    <div className="flex items-start justify-between gap-2 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                      <span className="min-w-0 truncate text-left">
                        {etiquetaContextoSuperior(p)}
                      </span>
                      {sede ? (
                        <span className="flex max-w-[55%] shrink-0 items-center gap-1 text-right normal-case tracking-normal text-slate-500">
                          <MapPin className="h-3 w-3 shrink-0 text-home-cyan/70" aria-hidden />
                          <span className="truncate">{sede}</span>
                        </span>
                      ) : null}
                    </div>

                    {p.estadio_nombre ? (
                      <p className="mt-1 flex items-center gap-1.5 truncate text-[10px] font-normal normal-case tracking-normal text-slate-500">
                        <Building2 className="h-3 w-3 shrink-0 text-slate-600" aria-hidden />
                        <span className="truncate">
                          <span className="text-slate-600">{t("estadio")}: </span>
                          {p.estadio_nombre}
                        </span>
                      </p>
                    ) : null}

                    {placeholder ? (
                      <p className="mt-2 line-clamp-3 text-center text-xs font-medium leading-snug text-white">
                        {p.notas}
                      </p>
                    ) : (
                      <div className="mt-2.5 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-2">
                        <div className="min-w-0">
                          <EquipoLineaComoSeleccionesHome
                            codigoIso={p.seleccion_local_codigo_iso}
                            banderaApi={p.seleccion_local_bandera}
                            nombre={p.seleccion_local_nombre}
                            codigoFifa={p.seleccion_local_codigo_fifa}
                          />
                        </div>

                        <div className="flex min-w-[4rem] flex-col items-center justify-center px-0.5 text-center sm:min-w-[4.25rem]">
                          <time
                            dateTime={p.fecha_hora_espana ?? undefined}
                            className="text-xs font-bold tabular-nums leading-none text-white sm:text-[13px]"
                          >
                            {formatearFechaNumericaEspana(p.fecha_hora_espana, locale)}
                          </time>
                          <span className="mt-0.5 text-[9px] font-normal tabular-nums text-slate-400 sm:text-[10px]">
                            {formatearDiaSemanaCortoYHora(p.fecha_hora_espana, locale)}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <EquipoLineaComoSeleccionesHome
                            codigoIso={p.seleccion_visitante_codigo_iso}
                            banderaApi={p.seleccion_visitante_bandera}
                            nombre={p.seleccion_visitante_nombre}
                            codigoFifa={p.seleccion_visitante_codigo_fifa}
                          />
                        </div>
                      </div>
                    )}

                    {placeholder ? (
                      <div className="mt-2.5 flex flex-col items-center text-center">
                        <time
                          dateTime={p.fecha_hora_espana ?? undefined}
                          className="text-xs font-bold tabular-nums text-white sm:text-[13px]"
                        >
                          {formatearFechaNumericaEspana(p.fecha_hora_espana, locale)}
                        </time>
                        <span className="mt-0.5 text-[9px] tabular-nums text-slate-400 sm:text-[10px]">
                          {formatearDiaSemanaCortoYHora(p.fecha_hora_espana, locale)}
                        </span>
                      </div>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="p-4 text-xs font-light leading-relaxed text-slate-500">
            {t("vacio_mensaje")}
          </p>
        )}
      </div>

      <footer className="shrink-0 border-t border-white/5 p-3">
        <Link
          href="/calendario"
          className="text-[10px] font-medium uppercase tracking-wider text-home-cyan hover:text-mundial-acento"
        >
          {t("enlace")} →
        </Link>
      </footer>
    </article>
  );
}

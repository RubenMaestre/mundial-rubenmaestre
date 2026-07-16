"use client";

import { Building2, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import LogoRtveAbierto from "@/components/media/LogoRtveAbierto";
import { Link } from "@/i18n/navigation";
import BanderaSeleccionCircular from "@/components/ui/BanderaSeleccionCircular";
import { type PartidoTicker, obtenerTickerPartidos } from "@/lib/api";
import {
  formatearDiaSemanaCortoYHora,
  formatearFechaNumericaEspana,
  formatearHora,
} from "@/lib/fechas";
import { resolverPresentacionMarcadorTicker } from "@/lib/matchTickerDisplay";
import { sufijoProrrogaMarcador } from "@/lib/resultadoPartido";
import { etiquetaContextoSuperiorPartido } from "@/lib/partidoTarjetaContexto";
import { esVentanaPrevia } from "@/lib/partidoEstadoUi";
import { esPartidoCalendarioPlaceholder } from "@/lib/partidos";

function useAhoraTick(intervalMs = 30000) {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setAhora(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return ahora;
}

function ItemTickerPartido({
  partido,
  locale,
  ahora,
}: {
  partido: PartidoTicker;
  locale: string;
  ahora: Date;
}) {
  const t = useTranslations("Cabecera.ticker");
  const tTar = useTranslations("Calendario.tarjeta");
  const placeholder = esPartidoCalendarioPlaceholder(partido);
  const sede = partido.sede_nombre?.trim();
  const estadio = partido.estadio_nombre?.trim();
  const marcadorUi = resolverPresentacionMarcadorTicker(partido);
  const sufijoAp = sufijoProrrogaMarcador(marcadorUi, locale);
  const enDirecto = partido.estado === "en_directo";
  const finalizado = partido.estado === "finalizado";
  const aplazado = partido.estado === "aplazado";
  const programado = partido.estado === "programado";
  const rtve = Boolean(partido.tv_rtve_abierto);
  const enPrevia = programado && esVentanaPrevia(partido, ahora);

  const borde = enDirecto
    ? "border-mundial-verde/35 bg-mundial-verde/[0.07]"
    : "border-white/10 bg-mundial-fondo/60";

  return (
    <Link
      href={`/partidos/${partido.numero_partido}`}
      className={`flex min-w-[17.5rem] shrink-0 flex-col gap-1.5 rounded-xl border px-3 py-2.5 transition hover:-translate-y-px hover:border-mundial-acento/35 hover:shadow-[0_0_18px_rgba(59,130,246,0.1)] sm:min-w-[18.5rem] ${borde}`}
    >
      <div className="flex items-start justify-between gap-2 text-[9px] font-medium uppercase tracking-wider text-slate-500">
        <span className="min-w-0 truncate text-left">
          {etiquetaContextoSuperiorPartido(partido)}
        </span>
        {sede ? (
          <span className="flex max-w-[58%] shrink-0 items-center gap-0.5 text-right normal-case tracking-normal text-slate-500">
            <MapPin className="h-2.5 w-2.5 shrink-0 text-mundial-cyan/70" aria-hidden />
            <span className="truncate">{sede}</span>
          </span>
        ) : null}
      </div>

      {estadio ? (
        <p className="flex items-center gap-1 truncate text-[9px] font-normal normal-case tracking-normal text-slate-600">
          <Building2 className="h-2.5 w-2.5 shrink-0 opacity-70" aria-hidden />
          <span className="truncate">
            <span className="text-slate-600">{t("estadio")} </span>
            {estadio}
          </span>
        </p>
      ) : null}

      {placeholder ? (
        <>
          <p className="line-clamp-2 text-center text-[11px] font-medium leading-snug text-slate-200">
            {partido.notas}
          </p>
          <div className="flex flex-col items-center border-t border-white/5 pt-1.5 text-center">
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
              {enPrevia ? tTar("previa") : t("sin_comenzar")}
            </span>
            {rtve ? (
              <span className="mt-1.5 flex justify-center">
                <LogoRtveAbierto variant="ticker" alt={t("rtve_logo_alt")} />
              </span>
            ) : null}
            <span className="text-base font-bold tabular-nums text-white/30">
              {marcadorUi.textoCentro}
            </span>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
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

          <div className="flex min-w-[4.5rem] flex-col items-center justify-center px-0.5 text-center">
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
                      {enPrevia ? tTar("previa") : t("sin_comenzar")}
                    </span>
                    {rtve ? (
                      <span className="mt-1 flex justify-center">
                        <LogoRtveAbierto variant="ticker" alt={t("rtve_logo_alt")} />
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
                  {tTar("en_juego")}
                </span>
                {partido.api_cronometro ? (
                  <span className="mt-0.5 text-[9px] tabular-nums text-mundial-cyan/90">
                    {tTar("minuto")} {partido.api_cronometro}′
                  </span>
                ) : null}
                <span className="mt-0.5 text-[10px] tabular-nums text-slate-500">
                  {formatearHora(partido.fecha_hora_espana, locale)}
                </span>
              </>
            ) : null}

            {finalizado ? (
              <>
                <span className="text-base font-bold tabular-nums leading-tight text-white md:text-lg">
                  {marcadorUi.textoCentro}
                </span>
                {sufijoAp ? (
                  <span className="mt-0.5 text-[9px] font-medium uppercase tracking-wider text-slate-500">
                    {sufijoAp}
                  </span>
                ) : null}
                <span className="mt-0.5 text-[9px] font-medium uppercase tracking-wider text-slate-500">
                  {tTar("resultado_final")}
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
      )}
    </Link>
  );
}

export default function TickerPartidos() {
  const locale = useLocale();
  const ahora = useAhoraTick();
  const [partidos, setPartidos] = useState<PartidoTicker[] | null>(null);

  useEffect(() => {
    let activo = true;
    const cargar = async () => {
      const datos = await obtenerTickerPartidos(15);
      if (activo) {
        setPartidos(datos?.partidos ?? []);
      }
    };
    cargar();
    const id = window.setInterval(cargar, 60_000);
    return () => {
      activo = false;
      window.clearInterval(id);
    };
  }, []);

  if (partidos === null || partidos.length === 0) {
    return null;
  }

  return (
    <div className="w-full border-b border-white/5 bg-mundial-fondo/85 backdrop-blur-sm">
      <div className="w-full overflow-x-auto overflow-y-hidden scrollbar-thin">
        <div className="flex w-max min-w-full gap-3 px-4 py-2.5 md:gap-4 md:px-6 lg:px-8">
          {partidos.map((p) => (
            <ItemTickerPartido key={p.id} partido={p} locale={locale} ahora={ahora} />
          ))}
        </div>
      </div>
    </div>
  );
}

import { Calendar, Radio } from "lucide-react";

import { Link } from "@/i18n/navigation";
import type { PartidoLista } from "@/lib/api";
import { emojiBandera } from "@/lib/banderas";
import { formatearDiaCalendario, formatearHora } from "@/lib/fechas";

type Props = {
  partido: PartidoLista | null;
  locale: string;
  etiquetas: {
    titulo: string;
    sinPartido: string;
    verPartido: string;
    enDirecto: string;
    vs: string;
  };
};

export default function TarjetaProximoPartidoEspana({
  partido,
  locale,
  etiquetas,
}: Props) {
  if (!partido) {
    return (
      <div className="modulo-hud--destacado h-full p-6 md:p-8">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-home-cyan/80">
          {etiquetas.titulo}
        </h2>
        <p className="mt-6 text-sm font-light text-slate-400">
          {etiquetas.sinPartido}
        </p>
      </div>
    );
  }

  const enDirecto = partido.estado === "en_directo";
  const esLocal = partido.seleccion_local_codigo_iso.toUpperCase() === "ES";
  const rivalNombre = esLocal
    ? partido.seleccion_visitante_nombre
    : partido.seleccion_local_nombre;
  const rivalIso = esLocal
    ? partido.seleccion_visitante_codigo_iso
    : partido.seleccion_local_codigo_iso;

  return (
    <div className="modulo-hud--destacado relative h-full overflow-hidden p-6 md:p-8">
      <div
        className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-home-cyan/10 blur-3xl"
        aria-hidden
      />
      <div className="relative">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-home-cyan/80">
            {etiquetas.titulo}
          </h2>
          {enDirecto ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-mundial-verde">
              <Radio className="h-3 w-3" aria-hidden />
              {etiquetas.enDirecto}
            </span>
          ) : (
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <Calendar className="h-3.5 w-3.5" aria-hidden />
              {formatearDiaCalendario(partido.fecha_hora_espana, locale)}
            </span>
          )}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4 md:gap-8">
          <div className="text-center">
            <span className="text-4xl" aria-hidden>
              {emojiBandera("ES")}
            </span>
            <p className="mt-2 text-lg font-bold text-white">España</p>
          </div>
          <div className="text-center">
            {enDirecto &&
            partido.goles_local != null &&
            partido.goles_visitante != null ? (
              <p className="text-3xl font-black tabular-nums text-white">
                {partido.goles_local} – {partido.goles_visitante}
              </p>
            ) : (
              <>
                <p className="text-sm uppercase tracking-wider text-slate-500">
                  {etiquetas.vs}
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-home-cyan">
                  {formatearHora(partido.fecha_hora_espana, locale)}
                </p>
              </>
            )}
          </div>
          <div className="text-center">
            <span className="text-4xl" aria-hidden>
              {emojiBandera(rivalIso)}
            </span>
            <p className="mt-2 text-lg font-bold text-white">{rivalNombre}</p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          {partido.estadio_nombre}
          {partido.tv_espana ? ` · ${partido.tv_espana}` : ""}
        </p>

        <div className="mt-6 text-center">
          <Link
            href={`/partidos/${partido.numero_partido}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-home-cyan hover:text-mundial-acento"
          >
            {etiquetas.verPartido} →
          </Link>
        </div>
      </div>
    </div>
  );
}

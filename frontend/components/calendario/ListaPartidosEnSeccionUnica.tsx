import type { PartidoLista } from "@/lib/api";
import {
  formatearDiaCalendario,
  formatearHora,
} from "@/lib/fechas";

import TarjetaPartido, {
  type EtiquetasTarjetaPartido,
} from "./TarjetaPartido";

type Props = {
  partidos: PartidoLista[];
  locale: string;
  resaltarEspanaEnCalendario?: boolean;
  etiquetas: EtiquetasTarjetaPartido & { sinFecha: string };
};

function ordenCronologico(a: PartidoLista, b: PartidoLista): number {
  const fa = a.fecha_hora_espana;
  const fb = b.fecha_hora_espana;
  if (!fa && !fb) return a.numero_partido - b.numero_partido;
  if (!fa) return 1;
  if (!fb) return -1;
  return new Date(fa).getTime() - new Date(fb).getTime();
}

/** Misma lógica que ``ListaPartidosPorDia``: grid responsive por cantidad total. */
function clasesGridPorCantidadPartidos(n: number): string {
  const lgTres = "lg:grid-cols-3";
  if (n <= 1) return `grid-cols-1 ${lgTres}`;
  if (n === 2) return `grid-cols-1 md:grid-cols-2 ${lgTres}`;
  return `grid-cols-1 md:grid-cols-2 ${lgTres}`;
}

/**
 * Una sola tarjeta-contenedor con todas las fichas; encima de cada una, fecha (y hora) centrada.
 */
export default function ListaPartidosEnSeccionUnica({
  partidos,
  locale,
  resaltarEspanaEnCalendario = false,
  etiquetas,
}: Props) {
  const ordenados = [...partidos].sort(ordenCronologico);
  const gridClases = clasesGridPorCantidadPartidos(ordenados.length);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-mundial-fondo/25 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.45)] ring-1 ring-white/[0.04]">
      <div className="p-4 md:p-5">
        <ul className={`grid gap-6 md:gap-7 ${gridClases}`}>
          {ordenados.map((p) => {
            const textoFecha = p.fecha_hora_espana
              ? formatearDiaCalendario(p.fecha_hora_espana, locale)
              : etiquetas.sinFecha;
            const hora = p.fecha_hora_espana
              ? formatearHora(p.fecha_hora_espana, locale)
              : null;

            return (
              <li key={p.id} className="flex min-w-0 flex-col gap-2">
                <div className="text-center">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-mundial-cyan/90 md:text-sm">
                    {textoFecha}
                  </p>
                  {hora ? (
                    <p className="mt-0.5 text-[10px] font-light tabular-nums text-slate-500 md:text-xs">
                      {hora}
                    </p>
                  ) : null}
                </div>
                <TarjetaPartido
                  partido={p}
                  locale={locale}
                  resaltarEspanaEnCalendario={resaltarEspanaEnCalendario}
                  etiquetas={etiquetas}
                />
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

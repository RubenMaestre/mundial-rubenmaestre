import type { PartidoLista } from "@/lib/api";
import { agruparPartidosPorDia, formatearDiaCalendario } from "@/lib/fechas";

import TarjetaPartido, {
  type EtiquetasTarjetaPartido,
} from "./TarjetaPartido";

type Props = {
  partidos: PartidoLista[];
  locale: string;
  /** Solo ruta ``/calendario``: resalta partidos de España con borde azul. */
  resaltarEspanaEnCalendario?: boolean;
  etiquetas: EtiquetasTarjetaPartido & {
    sinFecha: string;
    /** Texto del encabezado del día (p. ej. «3 partidos») con plural correcto. */
    contadorPartidosDia: (count: number) => string;
  };
};

/**
 * Móvil: 1 columna (tarjeta a ancho del día).
 * ``md``: 2 columnas si hay ≥2 partidos.
 * ``lg``+: siempre 3 columnas → cada tarjeta ocupa solo una celda (~1/3), haya 1 o 5 partidos.
 */
function clasesGridPorCantidadPartidos(n: number): string {
  const lgTres = "lg:grid-cols-3";
  if (n <= 1) return `grid-cols-1 ${lgTres}`;
  if (n === 2) return `grid-cols-1 md:grid-cols-2 ${lgTres}`;
  return `grid-cols-1 md:grid-cols-2 ${lgTres}`;
}

export default function ListaPartidosPorDia({
  partidos,
  locale,
  resaltarEspanaEnCalendario = false,
  etiquetas,
}: Props) {
  const porDia = agruparPartidosPorDia(partidos);

  return (
    <div className="space-y-8 md:space-y-10">
      {[...porDia.entries()].map(([dia, lista]) => {
        const tituloDia =
          dia === "sin-fecha"
            ? etiquetas.sinFecha
            : formatearDiaCalendario(
                lista[0]?.fecha_hora_espana ?? null,
                locale,
              );
        const gridClases = clasesGridPorCantidadPartidos(lista.length);

        return (
          <section
            key={dia}
            className="overflow-hidden rounded-2xl border border-white/10 bg-mundial-fondo/25 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.45)] ring-1 ring-white/[0.04]"
            aria-labelledby={`cal-dia-${dia}`}
          >
            <header className="border-b border-white/10 bg-white/[0.03] px-4 py-3 md:px-6 md:py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  id={`cal-dia-${dia}`}
                  className="text-sm font-semibold uppercase tracking-[0.12em] text-mundial-cyan/90 md:text-base"
                >
                  {tituloDia}
                </h2>
                <p className="text-xs font-light tabular-nums text-slate-500">
                  {etiquetas.contadorPartidosDia(lista.length)}
                </p>
              </div>
            </header>

            <div className="p-4 md:p-5">
              <ul className={`grid gap-4 md:gap-5 ${gridClases}`}>
                {lista.map((p) => (
                  <li key={p.id} className="min-w-0">
                    <TarjetaPartido
                      partido={p}
                      locale={locale}
                      resaltarEspanaEnCalendario={resaltarEspanaEnCalendario}
                      etiquetas={etiquetas}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        );
      })}
    </div>
  );
}

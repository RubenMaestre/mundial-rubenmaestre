import { ChevronRight } from "lucide-react";

import { Link } from "@/i18n/navigation";
import type { GrupoLista, SeleccionLista } from "@/lib/api";
import { letraGrupo } from "@/lib/grupos";

import FilaEquipoGrupo from "./FilaEquipoGrupo";
import FilaEquipoGrupoFm from "./FilaEquipoGrupoFm";

export type TextosTarjetaGrupoFm = {
  columnaEquipo: string;
  columnaRanking: string;
  verGrupo: string;
};

type Props = {
  grupo: GrupoLista;
  selecciones: SeleccionLista[];
  etiquetaGrupo: string;
  compacto?: boolean;
  etiquetaEquipo?: "fifa" | "nombre";
  centrado?: boolean;
  /** Textos cabecera tabla (solo vista «FM» cuando ``compacto`` es false). */
  textosFm?: TextosTarjetaGrupoFm;
};

function ordenarEquipos(lista: SeleccionLista[]): SeleccionLista[] {
  return [...lista].sort((a, b) => {
    const ra = a.posicion_ranking_fifa ?? 999;
    const rb = b.posicion_ranking_fifa ?? 999;
    if (ra !== rb) return ra - rb;
    return a.nombre.localeCompare(b.nombre);
  });
}

export default function BloqueGrupoSelecciones({
  grupo,
  selecciones,
  etiquetaGrupo,
  compacto = false,
  etiquetaEquipo = "nombre",
  centrado = false,
  textosFm,
}: Props) {
  const equipos = ordenarEquipos(selecciones);
  const letra = letraGrupo(grupo.slug);
  const tituloGrupo = `${etiquetaGrupo} ${letra}`;
  const vistaFm = !compacto && textosFm;

  if (vistaFm) {
    return (
      <article className="grupo-fm-card min-w-0 overflow-hidden rounded-xl ring-1 ring-black/50">
        <Link
          href={`/grupos/${grupo.slug}`}
          className="grupo-fm-card__cabecera group flex items-center justify-between gap-2 px-3 py-2.5 sm:px-3.5 sm:py-3"
        >
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="h-7 w-1 shrink-0 rounded-full bg-emerald-500/80 shadow-[0_0_12px_rgba(16,185,129,0.35)]"
              aria-hidden
            />
            <h2 className="truncate font-black uppercase tracking-[0.22em] text-[11px] text-emerald-100/95 sm:text-xs sm:tracking-[0.26em]">
              {tituloGrupo}
            </h2>
          </div>
          <span className="flex shrink-0 items-center gap-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 transition group-hover:text-mundial-cyan">
            <span className="hidden sm:inline">{textosFm.verGrupo}</span>
            <ChevronRight
              className="h-3.5 w-3.5 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-emerald-400/90"
              aria-hidden
            />
          </span>
        </Link>

        <div className="border-t border-white/[0.06] bg-black/25">
          <div
            className="grid grid-cols-[1.625rem_1.5rem_minmax(0,1fr)_5.25rem] items-center gap-2 border-b border-emerald-900/25 bg-emerald-950/20 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500 sm:grid-cols-[1.75rem_1.75rem_minmax(0,1fr)_6.75rem] sm:gap-2.5 sm:px-3.5"
            role="row"
          >
            <span className="text-center">#</span>
            <span className="sr-only">Flag</span>
            <span>{textosFm.columnaEquipo}</span>
            <span className="text-right font-sans text-[8px] font-bold leading-tight tracking-wide text-slate-500 sm:text-[9px] normal-case">
              {textosFm.columnaRanking}
            </span>
          </div>
          <div className="pb-0.5">
            {equipos.map((s, i) => (
              <FilaEquipoGrupoFm
                key={s.id}
                seleccion={s}
                indice={i}
                etiqueta={etiquetaEquipo}
              />
            ))}
          </div>
        </div>
      </article>
    );
  }

  return (
    <section className={`min-w-0 ${centrado ? "text-center" : ""}`}>
      <Link
        href={`/grupos/${grupo.slug}`}
        className={`group block ${centrado ? "w-full" : "inline-block"} ${
          compacto ? "mb-1.5" : "mb-3"
        }`}
      >
        <h2
          className={`font-bold uppercase text-white transition group-hover:text-mundial-cyan ${
            centrado ? "text-center" : ""
          } ${
            compacto
              ? "text-[12px] tracking-[0.14em]"
              : "text-sm tracking-[0.2em] md:text-[15px]"
          }`}
        >
          {tituloGrupo}
        </h2>
      </Link>

      <ul className={compacto ? "space-y-0" : "space-y-0.5"}>
        {equipos.map((s) => (
          <li key={s.id}>
            <FilaEquipoGrupo
              seleccion={s}
              etiqueta={etiquetaEquipo}
              compacto={compacto}
              centrado={centrado}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

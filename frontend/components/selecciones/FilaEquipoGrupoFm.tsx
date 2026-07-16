import { Link } from "@/i18n/navigation";
import type { SeleccionLista } from "@/lib/api";
import { emojiBandera, srcBanderaSeleccion } from "@/lib/banderas";

type Props = {
  seleccion: SeleccionLista;
  indice: number;
  etiqueta: "fifa" | "nombre";
};

export default function FilaEquipoGrupoFm({
  seleccion,
  indice,
  etiqueta,
}: Props) {
  const srcBandera =
    srcBanderaSeleccion(seleccion.codigo_iso, seleccion.bandera) || "";
  const texto =
    etiqueta === "fifa"
      ? seleccion.codigo_fifa || seleccion.codigo_iso.toUpperCase()
      : seleccion.nombre;
  const rnk =
    seleccion.posicion_ranking_fifa != null
      ? String(seleccion.posicion_ranking_fifa)
      : "—";

  return (
    <Link
      href={`/selecciones/${seleccion.slug}`}
      title={seleccion.nombre}
      className={`grid grid-cols-[1.625rem_1.5rem_minmax(0,1fr)_5.25rem] items-center gap-2 border-t border-white/[0.04] px-3 py-2 text-left transition sm:grid-cols-[1.75rem_1.75rem_minmax(0,1fr)_6.75rem] sm:gap-2.5 sm:px-3.5 ${
        indice % 2 === 0 ? "bg-black/10" : "bg-transparent"
      } hover:bg-emerald-950/35 text-slate-200`}
    >
      <span className="text-center font-mono text-[11px] font-semibold tabular-nums text-slate-500 sm:text-xs">
        {indice + 1}
      </span>
      <span className="flex justify-center">
        {srcBandera ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={srcBandera}
            alt=""
            className="h-4 w-5 object-contain sm:h-[1.125rem] sm:w-6"
            loading="lazy"
          />
        ) : (
          <span className="text-sm leading-none" aria-hidden>
            {emojiBandera(seleccion.codigo_iso)}
          </span>
        )}
      </span>
      <span
        className={`min-w-0 truncate text-[12px] font-medium leading-snug sm:text-[13px] ${
          etiqueta === "fifa" ? "uppercase tabular-nums tracking-wide" : ""
        }`}
      >
        {texto}
      </span>
      <span className="text-right font-mono text-[10px] font-semibold tabular-nums text-emerald-600/90 sm:text-[11px]">
        {rnk}
      </span>
    </Link>
  );
}

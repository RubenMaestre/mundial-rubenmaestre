import { Trophy } from "lucide-react";

import { Link } from "@/i18n/navigation";
import type { SeleccionLista } from "@/lib/api";
import { emojiBandera, srcBanderaSeleccion } from "@/lib/banderas";

type Props = {
  seleccion: SeleccionLista;
};

export default function TarjetaSeleccion({ seleccion }: Props) {
  return (
    <Link href={`/selecciones/${seleccion.slug}`} className="modulo-hud group block p-4 md:p-5">
      <div className="flex items-start gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-3xl">
          {srcBanderaSeleccion(seleccion.codigo_iso, seleccion.bandera) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={srcBanderaSeleccion(seleccion.codigo_iso, seleccion.bandera)!}
              alt=""
              className="h-8 w-8 object-contain"
            />
          ) : (
            <span aria-hidden>{emojiBandera(seleccion.codigo_iso)}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold text-white">
            {seleccion.nombre}
          </h3>
          <p className="mt-0.5 text-xs font-light uppercase tracking-wider text-slate-500">
            {seleccion.confederacion || "—"}
            {seleccion.grupo_nombre ? ` · ${seleccion.grupo_nombre}` : ""}
          </p>
          {seleccion.posicion_ranking_fifa ? (
            <p className="mt-2 flex items-center gap-1 text-xs text-slate-400">
              <Trophy className="h-3.5 w-3.5 text-mundial-amarillo/80" aria-hidden />
              <span className="tabular-nums">FIFA #{seleccion.posicion_ranking_fifa}</span>
            </p>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

import { MapPin, Users } from "lucide-react";

import { Link } from "@/i18n/navigation";
import type { EstadioLista } from "@/lib/api";
import { emojiBandera } from "@/lib/banderas";

type Props = {
  estadio: EstadioLista;
  activo: boolean;
  onSeleccionar: () => void;
  etiquetas: {
    capacidad: string;
    verDetalle: string;
  };
};

export default function TarjetaEstadio({
  estadio,
  activo,
  onSeleccionar,
  etiquetas,
}: Props) {
  return (
    <article
      className={`tarjeta-mundial overflow-hidden transition ${
        activo
          ? "border-home-cyan/35 ring-1 ring-home-cyan/20"
          : "hover:border-white/15"
      }`}
    >
      <button
        type="button"
        onClick={onSeleccionar}
        className="w-full p-4 text-left md:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-light uppercase tracking-wider text-slate-500">
              <span aria-hidden>{emojiBandera(estadio.pais_codigo_iso)}</span>{" "}
              {estadio.ciudad_nombre} · {estadio.pais_nombre}
            </p>
            <h3 className="mt-1 text-base font-bold text-white md:text-lg">
              {estadio.nombre}
            </h3>
          </div>
          {estadio.capacidad ? (
            <div className="flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs text-slate-400">
              <Users className="h-3.5 w-3.5" aria-hidden />
              <span className="tabular-nums">
                {estadio.capacidad.toLocaleString()}
              </span>
            </div>
          ) : null}
        </div>
        {estadio.latitud && estadio.longitud ? (
          <p className="mt-2 flex items-center gap-1 text-xs font-light text-slate-500">
            <MapPin className="h-3 w-3" aria-hidden />
            {Number(estadio.latitud).toFixed(2)}°,{" "}
            {Number(estadio.longitud).toFixed(2)}°
          </p>
        ) : null}
      </button>
      <div className="border-t border-white/5 px-4 py-2 md:px-5">
        <Link
          href={`/sedes/${estadio.slug}`}
          className="text-xs font-medium text-mundial-cyan transition hover:text-mundial-acento"
        >
          {etiquetas.verDetalle} →
        </Link>
      </div>
    </article>
  );
}

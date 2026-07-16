import { MapPin, Trophy, Users } from "lucide-react";
import Image from "next/image";

import { Link } from "@/i18n/navigation";
import type { SedeLista } from "@/lib/api";
import { emojiBandera } from "@/lib/banderas";

type Props = {
  sede: SedeLista;
  activo: boolean;
  onSeleccionar: () => void;
  etiquetas: {
    capacidad: string;
    verDetalle: string;
    estadio: string;
    badgeFinal: string;
    badgeInaugural: string;
  };
};

export default function TarjetaSede({
  sede,
  activo,
  onSeleccionar,
  etiquetas,
}: Props) {
  const ubicacion = [sede.ciudad_principal, sede.region_estado]
    .filter(Boolean)
    .join(" · ");
  const imagenPortada =
    sede.imagen_principal?.trim() || sede.estadio_imagen?.trim() || null;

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
        {imagenPortada ? (
          <div className="relative mb-3 aspect-[5/3] w-full overflow-hidden rounded-lg bg-white/5">
            <Image
              src={imagenPortada}
              alt={sede.nombre}
              fill
              className="object-cover object-center"
              sizes="(max-width: 420px) 100vw, 400px"
            />
          </div>
        ) : null}

        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-light uppercase tracking-wider text-slate-500">
              <span aria-hidden>{emojiBandera(sede.pais_codigo_iso)}</span>{" "}
              {ubicacion || sede.ciudad_estadio} · {sede.pais_nombre}
            </p>
            <h3 className="mt-1 text-base font-bold text-white md:text-lg">
              {sede.nombre}
            </h3>
            {sede.estadio_nombre ? (
              <p className="mt-1 text-sm font-light text-slate-400">
                {etiquetas.estadio}: {sede.estadio_nombre}
              </p>
            ) : null}
          </div>
          {sede.estadio_capacidad ? (
            <div className="flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs text-slate-400">
              <Users className="h-3.5 w-3.5" aria-hidden />
              <span className="tabular-nums">
                {sede.estadio_capacidad.toLocaleString()}
              </span>
            </div>
          ) : null}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          {sede.es_sede_final ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-200">
              <Trophy className="h-3 w-3" aria-hidden />
              {etiquetas.badgeFinal}
            </span>
          ) : null}
          {sede.es_sede_inaugural ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-sky-200">
              {etiquetas.badgeInaugural}
            </span>
          ) : null}
          {sede.latitud && sede.longitud ? (
            <p className="flex items-center gap-1 text-xs font-light text-slate-500">
              <MapPin className="h-3 w-3" aria-hidden />
              {Number(sede.latitud).toFixed(2)}°, {Number(sede.longitud).toFixed(2)}°
            </p>
          ) : null}
        </div>
      </button>
      <div className="border-t border-white/5 px-4 py-2 md:px-5">
        <Link
          href={`/sedes/${sede.slug}`}
          className="text-xs font-medium text-mundial-cyan transition hover:text-mundial-acento"
        >
          {etiquetas.verDetalle} →
        </Link>
      </div>
    </article>
  );
}

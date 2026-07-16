"use client";

import { Trophy, Users, X } from "lucide-react";
import Image from "next/image";

import { Link } from "@/i18n/navigation";
import type { SedeLista } from "@/lib/api";
import { emojiBandera } from "@/lib/banderas";

function recortarTexto(texto: string, max = 180): string {
  const t = texto.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max).trimEnd()}…`;
}

export type EtiquetasPanelSedeMapa = {
  cerrar: string;
  verMas: string;
  estadio: string;
  capacidad: string;
  sedeFinal: string;
  sedeInaugural: string;
};

type Props = {
  sede: SedeLista | null;
  abierto: boolean;
  onCerrar: () => void;
  etiquetas: EtiquetasPanelSedeMapa;
  /** Card compacta en el hub de la home (mapa táctico). */
  variant?: "drawer" | "hub";
};

export default function PanelSedeMapa({
  sede,
  abierto,
  onCerrar,
  etiquetas,
  variant = "drawer",
}: Props) {
  if (!abierto || !sede) return null;

  const ubicacion = [sede.ciudad_principal, sede.region_estado]
    .filter(Boolean)
    .join(" · ");
  const resumen = sede.descripcion
    ? recortarTexto(sede.descripcion)
    : null;
  const imagen =
    sede.imagen_principal?.trim() || sede.estadio_imagen?.trim() || null;

  return (
    <>
      <button
        type="button"
        className="mundial-mapa-panel-backdrop"
        aria-label={etiquetas.cerrar}
        onClick={onCerrar}
      />
      <aside
        className={`mundial-mapa-panel is-open${variant === "hub" ? " mundial-mapa-panel--hub" : ""}`}
        aria-label={sede.nombre}
        role="dialog"
      >
        <button
          type="button"
          className="mundial-mapa-panel-cerrar"
          aria-label={etiquetas.cerrar}
          onClick={onCerrar}
        >
          <X className="h-4 w-4" aria-hidden />
        </button>

        {imagen ? (
          <div
            className="relative -mx-[1.1rem] -mt-0 mb-3 aspect-[5/3] w-full overflow-hidden border-b border-white/10"
          >
            <Image
              src={imagen}
              alt={sede.nombre}
              fill
              className="object-cover object-center"
              sizes="360px"
              priority
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgba(11,15,20,0.92)] via-transparent to-transparent"
              aria-hidden
            />
          </div>
        ) : null}

        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">
          <span aria-hidden>{emojiBandera(sede.pais_codigo_iso)}</span>{" "}
          {ubicacion || sede.ciudad_estadio} · {sede.pais_nombre}
        </p>
        <h2 className="mt-1 text-xl font-bold tracking-tight text-white">
          {sede.nombre}
        </h2>

        {sede.estadio_nombre ? (
          <p className="mt-2 text-sm text-slate-400">
            <span className="text-slate-500">{etiquetas.estadio}:</span>{" "}
            {sede.estadio_nombre}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {sede.estadio_capacidad ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300">
              <Users className="h-3.5 w-3.5 shrink-0 text-home-cyan" aria-hidden />
              <span>
                {etiquetas.capacidad}:{" "}
                <span className="tabular-nums font-medium text-white">
                  {sede.estadio_capacidad.toLocaleString()}
                </span>
              </span>
            </span>
          ) : null}
          {sede.es_sede_final ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-200">
              <Trophy className="h-3 w-3" aria-hidden />
              {etiquetas.sedeFinal}
            </span>
          ) : null}
          {sede.es_sede_inaugural ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-200">
              {etiquetas.sedeInaugural}
            </span>
          ) : null}
          {sede.fase_maxima && !sede.es_sede_final ? (
            <span className="rounded-md border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-400">
              {sede.fase_maxima}
            </span>
          ) : null}
        </div>

        {resumen ? (
          <p className="mt-4 text-sm leading-relaxed text-slate-400">{resumen}</p>
        ) : null}

        <Link
          href={`/sedes/${sede.slug}`}
          className="mt-5 inline-flex w-full items-center justify-center rounded-lg border border-home-cyan/40 bg-home-cyan/15 px-4 py-2.5 text-center text-sm font-semibold text-home-cyan transition hover:border-home-cyan/60 hover:bg-home-cyan/25"
          onClick={onCerrar}
        >
          {etiquetas.verMas} →
        </Link>
      </aside>
    </>
  );
}

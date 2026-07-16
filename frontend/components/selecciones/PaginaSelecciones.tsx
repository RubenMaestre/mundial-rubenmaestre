"use client";

import { useTranslations } from "next-intl";

import type { GrupoLista, SeleccionLista } from "@/lib/api";

import GrillaGruposSelecciones from "./GrillaGruposSelecciones";

type Props = {
  selecciones: SeleccionLista[];
  grupos: GrupoLista[];
};

export default function PaginaSelecciones({ selecciones, grupos }: Props) {
  const t = useTranslations("Selecciones");

  return (
    <div className="relative overflow-hidden px-6 py-10 md:px-10 md:py-14">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_55%_at_50%_-15%,rgba(16,185,129,0.09),transparent_55%),radial-gradient(ellipse_70%_40%_at_100%_50%,rgba(6,182,212,0.05),transparent)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/25 to-transparent"
        aria-hidden
      />

      <div className="relative">
        <header className="mb-10 md:mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-emerald-500/85">
            {t("etiqueta")}
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-white md:text-5xl">
            {t("titulo")}
          </h1>
          <p className="mt-3 max-w-2xl text-sm font-light leading-relaxed text-slate-400 md:text-base">
            {t("subtitulo")}
          </p>
        </header>

        <GrillaGruposSelecciones selecciones={selecciones} grupos={grupos} />
      </div>
    </div>
  );
}

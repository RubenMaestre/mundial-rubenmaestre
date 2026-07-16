"use client";

import { Flag } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import GrillaGruposSelecciones from "@/components/selecciones/GrillaGruposSelecciones";
import type { GrupoLista, SeleccionLista } from "@/lib/api";

type Props = {
  selecciones: SeleccionLista[];
  grupos: GrupoLista[];
};

export default function ColumnaSeleccionesHome({ selecciones, grupos }: Props) {
  const t = useTranslations("Home.secciones.selecciones");

  return (
    <article className="modulo-hud flex h-full min-h-0 flex-col overflow-hidden">
      <header className="shrink-0 border-b border-white/5 px-3 py-2.5 md:px-3">
        <div className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-home-cyan" aria-hidden />
          <h2 className="text-[12px] font-bold uppercase tracking-[0.18em] text-white">
            {t("titulo_corto")}
          </h2>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2 py-2 md:px-2.5">
        {selecciones.length > 0 && grupos.length > 0 ? (
          <GrillaGruposSelecciones
            selecciones={selecciones}
            grupos={grupos}
            compacto
            centrado
            etiquetaEquipo="fifa"
          />
        ) : (
          <p className="px-1 py-2 text-[11px] font-light leading-relaxed text-slate-500">
            {t("vacio_mensaje")}
          </p>
        )}
      </div>

      <footer className="shrink-0 border-t border-white/5 p-2.5">
        <Link
          href="/selecciones"
          className="text-[10px] font-medium uppercase tracking-wider text-home-cyan hover:text-mundial-acento"
        >
          {t("enlace")} →
        </Link>
      </footer>
    </article>
  );
}

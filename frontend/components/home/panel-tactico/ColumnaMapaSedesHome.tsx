"use client";

import { MapPin } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type { SedeLista } from "@/lib/api";

import MapaHubMundial from "../MapaHubMundial";

type Props = {
  sedes: SedeLista[];
};

export default function ColumnaMapaSedesHome({ sedes }: Props) {
  const t = useTranslations("Home.secciones.mapa");

  return (
    <article className="modulo-hud modulo-hud--mapa flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/5 px-3 py-3 md:px-4">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-home-cyan" aria-hidden />
          <h2 className="text-[10px] font-bold uppercase tracking-[0.18em] text-white md:text-xs">
            {t("titulo")}
          </h2>
        </div>
        <Link
          href="/sedes"
          className="shrink-0 text-[10px] font-medium uppercase tracking-wider text-home-cyan hover:text-mundial-acento"
        >
          {t("enlace_corto")} →
        </Link>
      </header>

      <div className="relative min-h-0 flex-1">
        <MapaHubMundial sedes={sedes} />
      </div>
    </article>
  );
}

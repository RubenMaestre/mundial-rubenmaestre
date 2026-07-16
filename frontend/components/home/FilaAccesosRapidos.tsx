"use client";

import { Trophy } from "lucide-react";
import { useTranslations } from "next-intl";

import BracketCommandCenter from "@/components/eliminatorias/BracketCommandCenter";

import CeldaDataRoomHome from "./CeldaDataRoomHome";
import CeldaEspanaHome from "./CeldaEspanaHome";

/** Accesos que no están en el panel principal (calendario, mapa, selecciones). */
export default function FilaAccesosRapidos() {
  const t = useTranslations("Home.modulos");

  return (
    <div className="mt-4 w-full px-3 sm:px-5 md:mt-6 md:px-8 lg:px-10 xl:px-12">
      <div className="mb-3 flex items-center gap-2">
        <Trophy className="h-3.5 w-3.5 text-home-cyan/70" aria-hidden />
        <p className="text-[10px] font-light uppercase tracking-[0.35em] text-slate-500">
          {t("mas_enlaces")}
        </p>
      </div>
      <div className="grid grid-cols-1 items-stretch gap-2 sm:grid-cols-2">
        <CeldaEspanaHome retraso={0.35} />
        <CeldaDataRoomHome retraso={0.42} />
      </div>

      <div className="mt-5" aria-label={t("bracket_aria")}>
        <BracketCommandCenter
          variant="home"
          autoRefreshSeconds={60}
          mostrarSelector={false}
          slugResaltadoDefecto="espana"
        />
      </div>
    </div>
  );
}

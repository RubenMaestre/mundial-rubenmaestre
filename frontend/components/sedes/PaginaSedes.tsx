"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";

import type { SedeLista } from "@/lib/api";

import EstadoVacioSedes from "./EstadoVacioSedes";
import MapaSedes from "./MapaSedes";
import TarjetaSede from "./TarjetaSede";

const PAISES_FILTRO = ["", "US", "MX", "CA"] as const;

type Props = {
  sedes: SedeLista[];
};

export default function PaginaSedes({ sedes }: Props) {
  const t = useTranslations("Sedes");
  const [paisFiltro, setPaisFiltro] = useState<string>("");
  const [seleccionado, setSeleccionado] = useState<string | null>(null);

  const filtrados = useMemo(() => {
    if (!paisFiltro) return sedes;
    return sedes.filter((s) => s.pais_codigo_iso === paisFiltro);
  }, [sedes, paisFiltro]);

  const etiquetasTarjeta = {
    capacidad: t("tarjeta.capacidad"),
    verDetalle: t("tarjeta.ver_detalle"),
    estadio: t("tarjeta.estadio"),
    badgeFinal: t("tarjeta.badge_final"),
    badgeInaugural: t("tarjeta.badge_inaugural"),
  };

  const claseChip = (activo: boolean) =>
    `rounded-lg border px-3 py-1.5 text-xs font-medium uppercase tracking-wide transition ${
      activo
        ? "border-mundial-acento/50 bg-mundial-acento/15 text-white"
        : "border-white/10 text-slate-400 hover:border-white/20 hover:text-slate-200"
    }`;

  return (
    <div className="flex flex-col lg:min-h-[calc(100dvh-12rem)] lg:flex-row">
      <div className="relative h-[45vh] min-h-[280px] shrink-0 lg:sticky lg:top-20 lg:h-[calc(100dvh-8rem)] lg:flex-1">
        <MapaSedes
          sedes={filtrados}
          seleccionado={seleccionado}
          onSeleccionar={setSeleccionado}
        />
      </div>

      <div className="flex w-full flex-col border-t border-white/5 lg:w-[min(100%,420px)] lg:border-l lg:border-t-0">
        <div className="border-b border-white/5 p-4 md:p-6">
          <p className="text-xs font-light uppercase tracking-[0.25em] text-mundial-cyan/80">
            {t("etiqueta")}
          </p>
          <h1 className="mt-2 text-2xl font-bold text-white">{t("titulo")}</h1>
          <p className="mt-2 text-sm font-light text-slate-400">{t("subtitulo")}</p>

          <div className="mt-4 flex flex-wrap gap-2">
            {PAISES_FILTRO.map((codigo) => (
              <button
                key={codigo || "todos"}
                type="button"
                className={claseChip(paisFiltro === codigo)}
                onClick={() => {
                  setPaisFiltro(codigo);
                  setSeleccionado(null);
                }}
              >
                {codigo ? t(`paises.${codigo}`) : t("filtros.todos")}
              </button>
            ))}
          </div>

          {sedes.length > 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              {t("contador", { count: filtrados.length })}
            </p>
          ) : null}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4 md:p-6">
          {filtrados.length === 0 ? (
            <EstadoVacioSedes
              titulo={
                sedes.length === 0 ? t("vacio.titulo") : t("vacio.filtrado_titulo")
              }
              mensaje={
                sedes.length === 0
                  ? t("vacio.mensaje")
                  : t("vacio.filtrado_mensaje")
              }
            />
          ) : (
            filtrados.map((s) => (
              <TarjetaSede
                key={s.id}
                sede={s}
                activo={seleccionado === s.slug}
                onSeleccionar={() => setSeleccionado(s.slug)}
                etiquetas={etiquetasTarjeta}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

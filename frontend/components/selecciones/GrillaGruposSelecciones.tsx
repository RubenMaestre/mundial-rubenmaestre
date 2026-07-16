"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";

import type { GrupoLista, SeleccionLista } from "@/lib/api";

import BloqueGrupoSelecciones from "./BloqueGrupoSelecciones";
import EstadoVacioSelecciones from "./EstadoVacioSelecciones";

type Props = {
  selecciones: SeleccionLista[];
  grupos: GrupoLista[];
  /** Panel home: tipografía y espaciado reducidos */
  compacto?: boolean;
  etiquetaEquipo?: "fifa" | "nombre";
  /** Centra títulos de grupo y filas (panel home) */
  centrado?: boolean;
};

/**
 * Dos columnas verticales:
 * izquierda → A, C, E, G, I, K
 * derecha   → B, D, F, H, J, L
 */
export default function GrillaGruposSelecciones({
  selecciones,
  grupos,
  compacto = false,
  etiquetaEquipo = "nombre",
  centrado = false,
}: Props) {
  const t = useTranslations("Selecciones");

  const equiposPorGrupo = useMemo(() => {
    const map = new Map<string, SeleccionLista[]>();
    for (const sel of selecciones) {
      if (!sel.grupo_slug) continue;
      const lista = map.get(sel.grupo_slug) ?? [];
      lista.push(sel);
      map.set(sel.grupo_slug, lista);
    }
    return map;
  }, [selecciones]);

  const { columnaIzquierda, columnaDerecha } = useMemo(() => {
    const ordenados = [...grupos].sort((a, b) => a.orden - b.orden);
    const izq: GrupoLista[] = [];
    const der: GrupoLista[] = [];
    ordenados.forEach((g, i) => {
      if (i % 2 === 0) izq.push(g);
      else der.push(g);
    });
    return { columnaIzquierda: izq, columnaDerecha: der };
  }, [grupos]);

  if (grupos.length === 0 || selecciones.length === 0) {
    return (
      <EstadoVacioSelecciones
        titulo={t("vacio.titulo")}
        mensaje={t("vacio.mensaje")}
      />
    );
  }

  const etiqueta = t("grilla.etiqueta_grupo");
  const textosFm = {
    columnaEquipo: t("grilla.columna_equipo"),
    columnaRanking: t("grilla.columna_ranking"),
    verGrupo: t("grilla.ver_grupo"),
  };
  const espacioEntreGrupos = compacto
    ? "mb-4 last:mb-0"
    : "mb-10 md:mb-12 last:mb-0";

  function renderColumna(lista: GrupoLista[]) {
    return lista.map((grupo) => (
      <div key={grupo.slug} className={espacioEntreGrupos}>
        <BloqueGrupoSelecciones
          grupo={grupo}
          selecciones={equiposPorGrupo.get(grupo.slug) ?? []}
          etiquetaGrupo={etiqueta}
          compacto={compacto}
          etiquetaEquipo={etiquetaEquipo}
          centrado={centrado}
          textosFm={compacto ? undefined : textosFm}
        />
      </div>
    ));
  }

  return (
    <div
      className={
        compacto
          ? `grid grid-cols-2 gap-x-3 ${centrado ? "justify-items-center" : ""}`
          : "grid grid-cols-1 gap-7 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-8 md:gap-x-10 md:gap-y-10 lg:gap-x-12"
      }
    >
      <div
        className={`min-w-0 w-full ${centrado ? "flex flex-col items-center" : ""}`}
      >
        {renderColumna(columnaIzquierda)}
      </div>
      <div
        className={`min-w-0 w-full ${centrado ? "flex flex-col items-center" : ""}`}
      >
        {renderColumna(columnaDerecha)}
      </div>
    </div>
  );
}

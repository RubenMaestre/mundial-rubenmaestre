import type { PartidoLista } from "@/lib/api";

export type PartidoEstadoTarjetaInput = Pick<
  PartidoLista,
  "estado" | "estado_etiqueta" | "fecha_hora_espana"
>;

export type EtiquetasEstadoTarjeta = {
  previa: string;
  enJuego: string;
  resultadoFinal: string;
};

export type ClaveEstadoTarjeta = "previa" | "live" | "final" | "default";

export function esVentanaPrevia(
  partido: Pick<PartidoEstadoTarjetaInput, "estado" | "fecha_hora_espana">,
  ahora: Date,
): boolean {
  if (partido.estado !== "programado" || !partido.fecha_hora_espana) {
    return false;
  }
  const kick = new Date(partido.fecha_hora_espana).getTime();
  const t = ahora.getTime();
  const ventana = 90 * 60 * 1000;
  return t >= kick - ventana && t < kick;
}

/**
 * Etiqueta principal de estado para tarjetas de calendario / listas (Previa, En juego, Resultado final).
 */
export function etiquetaEstadoTarjeta(
  partido: PartidoEstadoTarjetaInput,
  ahora: Date,
  tx: EtiquetasEstadoTarjeta,
): { texto: string; clave: ClaveEstadoTarjeta } {
  if (partido.estado === "en_directo") {
    return { texto: tx.enJuego, clave: "live" };
  }
  if (partido.estado === "finalizado") {
    return { texto: tx.resultadoFinal, clave: "final" };
  }
  if (esVentanaPrevia(partido, ahora)) {
    return { texto: tx.previa, clave: "previa" };
  }
  return { texto: partido.estado_etiqueta, clave: "default" };
}

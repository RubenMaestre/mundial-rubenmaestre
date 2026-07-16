/**
 * Presentación del marcador en el match ticker del header.
 *
 * Hoy los datos vienen de `PartidoTicker` (API Django). En el futuro se podrá
 * fusionar aquí un feed en vivo (WebSocket / polling a otro servicio) sin tocar
 * el layout del componente: bastará con ampliar el tipo de entrada y esta función.
 *
 * Qué partidos entran en el ticker (jornadas, umbral 5, sin finalizados) lo define
 * el backend en `torneo/ticker_query.py` (`pool_partidos_ticker_queryset`).
 */

import type { PartidoTicker } from "@/lib/api";
import {
  resolverPresentacionMarcador,
  type PartidoMarcadorBase,
} from "@/lib/resultadoPartido";

/**
 * Datos opcionales de un proveedor externo de resultados (pendiente de integrar).
 * Cuando exista el servicio, mapear su respuesta a esta forma y combinarla en el ticker.
 */
export type LiveFeedPartidoSnapshot = {
  goles_local?: number | null;
  goles_visitante?: number | null;
  minuto_partido?: string | null;
  estado_en_vivo?: string | null;
};

export type ModoMarcadorTicker =
  | "sin_comenzar"
  | "en_directo"
  | "finalizado"
  | "aplazado"
  | "otro";

export type PresentacionMarcadorTicker = {
  modo: ModoMarcadorTicker;
  /** Goles local / visitante (90'+prórroga, sin penaltis). */
  golesLocal: number;
  golesVisitante: number;
  penaltisLocal: number | null;
  penaltisVisitante: number | null;
  huboProrroga: boolean;
  /** ``(5) 0 – 0 (4)`` o ``2 – 1`` */
  textoCentro: string;
  tienePenaltis: boolean;
  /** Si true, el marcador es provisional (no confirmado por API de resultado). */
  esMarcadorPlaceholder: boolean;
};

export function resolverPresentacionMarcadorTicker(
  partido: Pick<
    PartidoTicker,
    | "estado"
    | "goles_local"
    | "goles_visitante"
    | "penaltis_local"
    | "penaltis_visitante"
    | "hubo_prorroga"
  >,
): PresentacionMarcadorTicker {
  const { estado, goles_local: gl, goles_visitante: gv } = partido;
  const base: PartidoMarcadorBase = {
    goles_local: gl,
    goles_visitante: gv,
    penaltis_local: partido.penaltis_local,
    penaltis_visitante: partido.penaltis_visitante,
    hubo_prorroga: partido.hubo_prorroga,
  };
  const marcador = resolverPresentacionMarcador(base);

  if (estado === "en_directo") {
    return {
      modo: "en_directo",
      ...marcador,
      esMarcadorPlaceholder: gl == null || gv == null,
    };
  }

  if (estado === "finalizado") {
    return {
      modo: "finalizado",
      ...marcador,
      esMarcadorPlaceholder: gl == null || gv == null,
    };
  }

  if (estado === "aplazado") {
    return {
      modo: "aplazado",
      golesLocal: 0,
      golesVisitante: 0,
      penaltisLocal: null,
      penaltisVisitante: null,
      huboProrroga: false,
      textoCentro: "0 – 0",
      tienePenaltis: false,
      esMarcadorPlaceholder: true,
    };
  }

  if (estado === "programado") {
    return {
      modo: "sin_comenzar",
      golesLocal: 0,
      golesVisitante: 0,
      penaltisLocal: null,
      penaltisVisitante: null,
      huboProrroga: false,
      textoCentro: "0 – 0",
      tienePenaltis: false,
      esMarcadorPlaceholder: true,
    };
  }

  return {
    modo: "otro",
    ...marcador,
    esMarcadorPlaceholder: gl == null || gv == null,
  };
}

import type { PartidoDetalle } from "@/lib/api";

/**
 * Intervalo alineado con el cron del servidor (cada 2 min; ver ops/crontab_mundial_fragmento.txt).
 * Listados que hacen polling usan este valor salvo ventanas especiales en `intervaloRefrescoPartidoDetalle`.
 */
export const CRON_SYNC_PARTIDOS_MS = 2 * 60 * 1000;

/** Partido en juego: mismo ritmo que la ventana `live` del comando de sync (2 min). */
export const REFRESCO_PARTIDO_EN_JUEGO_MS = 2 * 60 * 1000;

/** ~90 min antes del pitido: alineaciones y previa suelen publicarse. */
export const REFRESCO_PARTIDO_PREPARTIDO_MS = 2 * 60 * 1000;

/**
 * Intervalo de polling del detalle de partido (snapshot API-Football + bloques).
 * `null` = no hacer polling (aplazado o similar).
 */
export function intervaloRefrescoPartidoDetalle(p: PartidoDetalle): number | null {
  if (p.estado === "aplazado") return null;
  if (p.estado === "en_directo") return REFRESCO_PARTIDO_EN_JUEGO_MS;
  if (p.estado === "finalizado") {
    if (p.api_football_sync_activa === false) return null;
    return CRON_SYNC_PARTIDOS_MS;
  }
  if (p.estado === "programado" && p.fecha_hora_espana) {
    const kick = new Date(p.fecha_hora_espana).getTime();
    const now = Date.now();
    if (now >= kick - 90 * 60 * 1000 && now < kick) {
      return REFRESCO_PARTIDO_PREPARTIDO_MS;
    }
  }
  return CRON_SYNC_PARTIDOS_MS;
}

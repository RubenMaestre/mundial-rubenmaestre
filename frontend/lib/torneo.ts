/** Constantes del torneo hasta que la API tenga datos reales. */
/** Pitido inaugural (México vs Sudáfrica), ~13:00 Ciudad de México (UTC−6) → 19:00 UTC ≈ 21:00 España (CEST). */
export const FECHA_INICIO_TORNEO = new Date("2026-06-11T19:00:00Z");
export const FECHA_FIN_TORNEO = new Date("2026-07-19T22:00:00+02:00");

export const CIFRAS_TORNEO = {
  selecciones: 48,
  partidos: 104,
  sedes: 16,
} as const;

export type CodigoEstadoTorneo =
  | "pre_tournament"
  | "group_stage"
  | "knockout"
  | "final_countdown";

export function calcularEstadoTorneo(ahora = new Date()): CodigoEstadoTorneo {
  if (ahora < FECHA_INICIO_TORNEO) return "pre_tournament";
  const finGrupos = new Date("2026-07-01T00:00:00+02:00");
  if (ahora < finGrupos) return "group_stage";
  const inicioFinal = new Date("2026-07-18T00:00:00+02:00");
  if (ahora < inicioFinal) return "knockout";
  if (ahora < FECHA_FIN_TORNEO) return "final_countdown";
  return "knockout";
}

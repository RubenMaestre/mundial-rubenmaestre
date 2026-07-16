/**
 * Presentación unificada del marcador: goles (90'+prórroga) y penaltis entre paréntesis.
 *
 * Ejemplo: Equipo A (5) 0 – 0 (4) Equipo B
 */

export type PartidoMarcadorBase = {
  goles_local: number | null;
  goles_visitante: number | null;
  penaltis_local?: number | null;
  penaltis_visitante?: number | null;
  hubo_prorroga?: boolean | null;
};

export type PresentacionMarcador = {
  golesLocal: number;
  golesVisitante: number;
  penaltisLocal: number | null;
  penaltisVisitante: number | null;
  huboProrroga: boolean;
  /** Texto central: ``(5) 0 – 0 (4)`` o ``2 – 1`` */
  textoCentro: string;
  tienePenaltis: boolean;
};

function num(v: number | null | undefined, fallback = 0): number {
  return v == null ? fallback : v;
}

export function resolverPresentacionMarcador(
  partido: PartidoMarcadorBase,
): PresentacionMarcador {
  const golesLocal = num(partido.goles_local);
  const golesVisitante = num(partido.goles_visitante);
  const penLocal =
    partido.penaltis_local != null ? partido.penaltis_local : null;
  const penVisit =
    partido.penaltis_visitante != null ? partido.penaltis_visitante : null;
  const huboProrroga = Boolean(partido.hubo_prorroga);
  const tienePenaltis = penLocal != null && penVisit != null;

  const golesTxt = `${golesLocal} – ${golesVisitante}`;
  let textoCentro = golesTxt;
  if (tienePenaltis) {
    textoCentro = `(${penLocal}) ${golesTxt} (${penVisit})`;
  }

  return {
    golesLocal,
    golesVisitante,
    penaltisLocal: penLocal,
    penaltisVisitante: penVisit,
    huboProrroga,
    textoCentro,
    tienePenaltis,
  };
}

/** Sufijo compacto tras el marcador (p. ej. ``a.p.``). */
export function sufijoProrrogaMarcador(
  pres: PresentacionMarcador,
  locale: string,
): string | null {
  if (pres.tienePenaltis) return null;
  if (!pres.huboProrroga) return null;
  return locale === "es" ? "a.p." : "a.e.t.";
}

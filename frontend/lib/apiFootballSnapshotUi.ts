/**
 * Utilidades para pintar snapshot crudo de API-Football en la ficha de partido.
 * Tipos y textos alineados con GET /fixtures/events, /lineups, /statistics.
 */

export type StatFilaComparada = {
  /** Clave estable (inglés de la API) para React key */
  tipoApi: string;
  etiqueta: string;
  valorLocal: string;
  valorVisitante: string;
};

/** Mapeo tipo estadística API-Sports → clave i18n bajo Partido.ficha.api_snapshot */
export const API_FOOTBALL_STAT_I18N_KEY: Record<string, string> = {
  "Ball Possession": "stat_ball_possession",
  "Total Shots": "stat_total_shots",
  "Shots on Goal": "stat_shots_on_goal",
  "Shots off Goal": "stat_shots_off_goal",
  "Blocked Shots": "stat_blocked_shots",
  "Shots insidebox": "stat_shots_inside",
  "Shots outsidebox": "stat_shots_outside",
  "Fouls": "stat_fouls",
  "Corner Kicks": "stat_corners",
  "Offsides": "stat_offsides",
  "Yellow Cards": "stat_yellow_cards",
  "Red Cards": "stat_red_cards",
  "Goalkeeper Saves": "stat_saves",
  "Total passes": "stat_passes_total",
  "Passes accurate": "stat_passes_accurate",
  "Passes %": "stat_passes_pct",
  "expected_goals": "stat_xg",
  "Goals Prevented": "stat_goals_prevented",
  "attacks": "stat_attacks",
  "dangerous_attacks": "stat_dangerous_attacks",
};

/** Claves i18n `Partido.ficha.api_snapshot.<clave>` para estadísticas conocidas. */
export const API_FOOTBALL_STAT_TRADUCCION_KEYS = [
  ...new Set(Object.values(API_FOOTBALL_STAT_I18N_KEY)),
] as const;

/**
 * Orden fijo de filas en la tabla comparativa (local | métrica | visitante).
 * Coincide con los tipos de API-Sports más habituales; si el proveedor envía otras, se añaden al final.
 */
export const STATS_COMPARISON_TYPE_ORDER: readonly string[] = [
  "Ball Possession",
  "Total Shots",
  "Shots on Goal",
  "Shots off Goal",
  "Blocked Shots",
  "Shots insidebox",
  "Shots outsidebox",
  "Fouls",
  "Corner Kicks",
  "Offsides",
  "Yellow Cards",
  "Red Cards",
  "Goalkeeper Saves",
  "Total passes",
  "Passes accurate",
  "Passes %",
  "expected_goals",
  "Goals Prevented",
  "attacks",
  "dangerous_attacks",
];

function minutoSort(ev: Record<string, unknown>): number {
  const t = ev.time as Record<string, unknown> | undefined;
  const elapsed = typeof t?.elapsed === "number" ? t.elapsed : 0;
  const extra = typeof t?.extra === "number" ? t.extra : 0;
  return elapsed * 100 + extra;
}

function minutoTexto(ev: Record<string, unknown>): string {
  const t = ev.time as Record<string, unknown> | undefined;
  const elapsed = typeof t?.elapsed === "number" ? t.elapsed : null;
  const extra = typeof t?.extra === "number" && t.extra > 0 ? t.extra : null;
  if (elapsed == null) return "—";
  if (extra != null) return `${elapsed}+${extra}′`;
  return `${elapsed}′`;
}

function esPenaltiFallado(ev: Record<string, unknown>): boolean {
  if (String(ev.type || "").trim() !== "Goal") return false;
  const d = String(ev.detail || "").toLowerCase();
  return d.includes("missed penalty");
}

/** Goles, tarjetas y revisiones VAR; orden cronológico. */
export function eventosTimelineFiltrados(
  eventos: Array<Record<string, unknown>>,
): Array<Record<string, unknown>> {
  const filtrados = eventos.filter((ev) => {
    const tipo = String(ev.type || "").trim();
    if (tipo === "Goal") return !esPenaltiFallado(ev);
    if (tipo === "Card" || tipo === "Var") return true;
    return false;
  });
  return [...filtrados].sort((a, b) => minutoSort(a) - minutoSort(b));
}

export type EtiquetasEventoTimeline = {
  ev_goal: string;
  ev_own_goal: string;
  ev_penalty: string;
  ev_free_kick: string;
  ev_corner: string;
  ev_card_generic: string;
  ev_yellow: string;
  ev_red: string;
  ev_second_yellow: string;
  ev_var: string;
  ev_assist_prefix: string;
};

export function lineaEventoTimeline(
  ev: Record<string, unknown>,
  labels: EtiquetasEventoTimeline,
): string {
  const min = minutoTexto(ev);
  const tipo = String(ev.type || "").trim();
  const detail = String(ev.detail || "").trim();
  const player = (ev.player as { name?: string } | undefined)?.name?.trim() || "—";
  const assist = (ev.assist as { name?: string } | undefined)?.name?.trim();

  if (tipo === "Goal") {
    let accion = labels.ev_goal;
    const dl = detail.toLowerCase();
    if (dl.includes("own goal")) accion = labels.ev_own_goal;
    else if (dl.includes("penalty")) accion = labels.ev_penalty;
    else if (dl.includes("free kick")) accion = labels.ev_free_kick;
    else if (dl.includes("corner")) accion = labels.ev_corner;
    const as = assist ? ` · ${labels.ev_assist_prefix} ${assist}` : "";
    return `${min} ${accion}: ${player}${as}`;
  }

  if (tipo === "Card") {
    const dl = detail.toLowerCase();
    let tar = labels.ev_card_generic;
    if (dl.includes("yellow") && dl.includes("red")) tar = labels.ev_second_yellow;
    else if (dl.includes("red")) tar = labels.ev_red;
    else if (dl.includes("yellow")) tar = labels.ev_yellow;
    return `${min} ${tar}: ${player}`;
  }

  if (tipo === "Var") {
    const com = typeof ev.comments === "string" ? ev.comments.trim() : "";
    return com ? `${min} ${labels.ev_var}: ${com}` : `${min} ${labels.ev_var}`;
  }

  return `${min} ${tipo}${detail ? ` — ${detail}` : ""}: ${player}`;
}

export type BloqueLineup = Record<string, unknown>;

export function lineupsLocalVisitante(
  lineups: BloqueLineup[],
  teamIdLocal: number | null,
  teamIdVisit: number | null,
): { local: BloqueLineup | null; visitante: BloqueLineup | null } {
  let local: BloqueLineup | null = null;
  let visitante: BloqueLineup | null = null;
  for (const bloque of lineups) {
    const team = bloque.team as { id?: unknown } | undefined;
    const tid = typeof team?.id === "number" ? team.id : Number(team?.id);
    if (Number.isNaN(tid)) continue;
    if (teamIdLocal != null && tid === teamIdLocal) local = bloque;
    if (teamIdVisit != null && tid === teamIdVisit) visitante = bloque;
  }
  return { local, visitante };
}

function statsDeEquipo(bloque: BloqueLineup | null): Array<{ type: string; value: unknown }> {
  if (!bloque) return [];
  const stats = bloque.statistics as Array<{ type?: string; value?: unknown }> | undefined;
  if (!Array.isArray(stats)) return [];
  return stats
    .filter((s): s is { type: string; value: unknown } => typeof s.type === "string" && s.type.length > 0)
    .map((s) => ({ type: s.type, value: s.value }));
}

function valorStat(v: unknown): string {
  if (v === null || v === undefined) return "—";
  return String(v);
}

export function estadisticasComparadas(
  statsBloques: BloqueLineup[],
  teamIdLocal: number | null,
  teamIdVisit: number | null,
  etiquetaStat: (tipoApi: string) => string,
): StatFilaComparada[] {
  const mapa = new Map<number, Array<{ type: string; value: unknown }>>();
  for (const bloque of statsBloques) {
    const team = bloque.team as { id?: unknown } | undefined;
    const tid = typeof team?.id === "number" ? team.id : Number(team?.id);
    if (Number.isNaN(tid)) continue;
    mapa.set(tid, statsDeEquipo(bloque));
  }

  const sLoc =
    teamIdLocal != null && !Number.isNaN(teamIdLocal) ? mapa.get(teamIdLocal) ?? [] : [];
  const sVis =
    teamIdVisit != null && !Number.isNaN(teamIdVisit) ? mapa.get(teamIdVisit) ?? [] : [];

  const tipos = new Set<string>();
  for (const s of sLoc) {
    if (s.type) tipos.add(s.type);
  }
  for (const s of sVis) {
    if (s.type) tipos.add(s.type);
  }

  const buscar = (arr: Array<{ type: string; value: unknown }>, t: string) =>
    arr.find((x) => x.type === t)?.value;

  const orden = [...tipos].sort((a, b) => {
    const ka = API_FOOTBALL_STAT_I18N_KEY[a] ? 0 : 1;
    const kb = API_FOOTBALL_STAT_I18N_KEY[b] ? 0 : 1;
    if (ka !== kb) return ka - kb;
    return a.localeCompare(b, "en");
  });

  return orden.map((tipoApi) => ({
    tipoApi,
    etiqueta: etiquetaStat(tipoApi),
    valorLocal: valorStat(buscar(sLoc, tipoApi)),
    valorVisitante: valorStat(buscar(sVis, tipoApi)),
  }));
}

/** Tabla comparativa siempre con las filas del orden fijo; valores `—` hasta que lleguen datos. */
export function estadisticasFilasConHuecos(
  statsBloques: BloqueLineup[],
  teamIdLocal: number | null,
  teamIdVisit: number | null,
  etiquetaStat: (tipoApi: string) => string,
): StatFilaComparada[] {
  const existentes = estadisticasComparadas(
    statsBloques,
    teamIdLocal,
    teamIdVisit,
    etiquetaStat,
  );
  const map = new Map(existentes.map((r) => [r.tipoApi, r]));
  const out: StatFilaComparada[] = [];
  const seen = new Set<string>();
  for (const tipoApi of STATS_COMPARISON_TYPE_ORDER) {
    seen.add(tipoApi);
    const r = map.get(tipoApi);
    if (r) out.push(r);
    else {
      out.push({
        tipoApi,
        etiqueta: etiquetaStat(tipoApi),
        valorLocal: "—",
        valorVisitante: "—",
      });
    }
  }
  for (const r of existentes) {
    if (!seen.has(r.tipoApi)) out.push(r);
  }
  return out;
}

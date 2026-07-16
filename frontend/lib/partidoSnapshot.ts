/**
 * Lectura mínima de payloads API-Football (snapshot sin normalizar en Django).
 */

export type MarcadorDesdeApi = {
  goles_local: number | null;
  goles_visitante: number | null;
  estado_corto: string | null;
  estado_largo: string | null;
  minuto: number | null;
  minuto_extra: number | null;
};

function num(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Mapea home/away de la API a local/visitante del partido usando team id. */
export function extraerMarcadorDesdeCabecera(
  payload: unknown,
  localTeamId: number | null | undefined,
  visitTeamId: number | null | undefined,
): MarcadorDesdeApi | null {
  if (!payload || typeof payload !== "object") return null;
  const response = (payload as { response?: unknown[] }).response;
  if (!Array.isArray(response) || response.length === 0) return null;
  const row = response[0] as Record<string, unknown>;
  const teams = row.teams as Record<string, Record<string, unknown>> | undefined;
  const goals = row.goals as Record<string, unknown> | undefined;
  const fixture = row.fixture as Record<string, unknown> | undefined;
  const status = fixture?.status as Record<string, unknown> | undefined;

  const home = teams?.home as { id?: unknown } | undefined;
  const away = teams?.away as { id?: unknown } | undefined;
  const hid = num(home?.id);
  const aid = num(away?.id);
  const gh = num(goals?.home);
  const ga = num(goals?.away);

  let goles_local: number | null = null;
  let goles_visitante: number | null = null;

  if (
    localTeamId != null &&
    visitTeamId != null &&
    hid != null &&
    aid != null &&
    (hid === localTeamId || aid === localTeamId)
  ) {
    if (hid === localTeamId && aid === visitTeamId) {
      goles_local = gh;
      goles_visitante = ga;
    } else if (hid === visitTeamId && aid === localTeamId) {
      goles_local = ga;
      goles_visitante = gh;
    } else if (hid === localTeamId) {
      goles_local = gh;
      goles_visitante = ga;
    } else {
      goles_local = ga;
      goles_visitante = gh;
    }
  } else {
    goles_local = gh;
    goles_visitante = ga;
  }

  const estado_corto =
    typeof status?.short === "string" ? status.short.trim().toUpperCase() : null;
  const estado_largo = typeof status?.long === "string" ? status.long.trim() : null;
  const minuto = num(status?.elapsed);
  const minuto_extra = num(status?.extra);

  if (
    goles_local == null &&
    goles_visitante == null &&
    !estado_corto &&
    minuto == null
  ) {
    return null;
  }

  return {
    goles_local,
    goles_visitante,
    estado_corto,
    estado_largo,
    minuto,
    minuto_extra,
  };
}

const FINAL_API = new Set(["FT", "AET", "PEN", "AWD"]);
const LIVE_API = new Set(["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"]);

export function estadoVisualDesdeApi(
  marcadorApi: MarcadorDesdeApi | null | undefined,
): "final" | "live" | "desconocido" {
  const s = marcadorApi?.estado_corto?.toUpperCase() ?? "";
  if (s && FINAL_API.has(s)) return "final";
  if (s && LIVE_API.has(s)) return "live";
  return "desconocido";
}

export function textoMinutoApi(m: MarcadorDesdeApi | null | undefined, locale: string): string {
  if (!m || m.minuto == null) return "";
  const base = `${m.minuto}′`;
  if (m.minuto_extra != null && m.minuto_extra > 0) {
    return locale === "es" ? `${base} +${m.minuto_extra}` : `${base} +${m.minuto_extra}`;
  }
  return base;
}

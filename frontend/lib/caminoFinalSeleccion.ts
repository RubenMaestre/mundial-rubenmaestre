import type { ClasificacionFila, EsquemaElimPartidoApi, EsquemaR32PartidoApi } from "@/lib/api";
import {
  construyeMapaSiguienteGanador,
  partidosR32DondeApareceSeleccion,
  type FilaClasificacion,
  type FilaEsquemaR32,
} from "@/lib/bracketCamino";

type TDetalle = (key: string, values?: Record<string, string | number>) => string;

function aFilasClasificacion(rows: ClasificacionFila[] | null): FilaClasificacion[] | null {
  if (!rows?.length) return null;
  return rows.map((r) => ({
    grupo_slug: r.grupo_slug,
    seleccion_slug: r.seleccion_slug,
    posicion: r.posicion,
  }));
}

function adaptarR32Api(rows: EsquemaR32PartidoApi[]): FilaEsquemaR32[] {
  return rows.map((r) => ({
    numero_partido: r.numero_partido,
    slot_local: r.slot_local,
    slot_visitante: r.slot_visitante,
    seleccion_local_slug: r.seleccion_local_slug,
    seleccion_visitante_slug: r.seleccion_visitante_slug,
    hueco_tercero_local: r.hueco_tercero_local,
    hueco_tercero_visitante: r.hueco_tercero_visitante,
    candidatos_tercero_local: r.candidatos_tercero_local.map((c) => ({
      seleccion_slug: c.seleccion_slug,
    })),
    candidatos_tercero_visitante: r.candidatos_tercero_visitante.map((c) => ({
      seleccion_slug: c.seleccion_slug,
    })),
  }));
}

function etiquetaFaseM(n: number, t: TDetalle): string {
  if (n >= 73 && n <= 88) return t("camino.fase.dieciseisavos");
  if (n >= 89 && n <= 96) return t("camino.fase.octavos");
  if (n >= 97 && n <= 100) return t("camino.fase.cuartos");
  if (n >= 101 && n <= 102) return t("camino.fase.semifinal");
  if (n === 103) return t("camino.fase.tercer_puesto");
  if (n === 104) return t("camino.fase.final");
  return t("camino.fase.eliminatorias");
}

export type LineaCamino = { fase: string; texto: string };

/**
 * Camino hipotético «siempre ganando» desde la plaza actual en grupo hasta la final,
 * usando el esquema FIFA (M73–M104) y la clasificación vigente.
 */
export function construirLineasCaminoFinal(opts: {
  slugSeleccion: string;
  nombreSeleccion: string;
  grupoNombre: string | null;
  filaClasificacion: ClasificacionFila | null;
  clasificacionCompleta: ClasificacionFila[] | null;
  r32: EsquemaR32PartidoApi[];
  elim: EsquemaElimPartidoApi[];
  locale: string;
  t: TDetalle;
}): LineaCamino[] {
  const {
    slugSeleccion,
    nombreSeleccion,
    grupoNombre,
    filaClasificacion,
    clasificacionCompleta,
    r32,
    elim,
    locale: _locale,
    t,
  } = opts;
  void _locale;

  const out: LineaCamino[] = [];

  if (!grupoNombre || !filaClasificacion) {
    out.push({ fase: "", texto: t("camino.sin_grupo") });
    return out;
  }

  out.push({
    fase: t("camino.fase.grupo"),
    texto: t("camino.intro_posicion", {
      nombre: nombreSeleccion,
      pos: filaClasificacion.posicion,
      grupo: grupoNombre,
    }),
  });

  if (!r32.length || !elim.length) {
    out.push({ fase: "", texto: t("camino.sin_esquema") });
    return out;
  }

  const fc = aFilasClasificacion(clasificacionCompleta);
  const r32a = adaptarR32Api(r32);
  const inicios = partidosR32DondeApareceSeleccion(r32a, fc, slugSeleccion);
  if (!inicios.length) {
    out.push({ fase: "", texto: t("camino.r32_pendiente") });
    return out;
  }

  const mapa = construyeMapaSiguienteGanador(elim);
  const textoPorNumero = new Map<number, string>();
  for (const row of r32) {
    const tx = (row.texto_calendario ?? "").trim();
    textoPorNumero.set(row.numero_partido, tx || `M${row.numero_partido}`);
  }
  for (const row of elim) {
    const tx = (row.texto_calendario ?? "").trim();
    textoPorNumero.set(row.numero_partido, tx || `M${row.numero_partido}`);
  }

  const start = Math.min(...inicios);
  const cadena: number[] = [];
  let cur: number | undefined = start;
  const visitados = new Set<number>();
  while (cur !== undefined && cur <= 104) {
    if (visitados.has(cur)) break;
    visitados.add(cur);
    cadena.push(cur);
    const nx = mapa.get(cur);
    if (nx === undefined || nx === cur) break;
    cur = nx;
  }

  let faseAnt = "";
  for (const num of cadena) {
    const fase = etiquetaFaseM(num, t);
    const base = textoPorNumero.get(num) ?? `M${num}`;
    const texto = `M${num} · ${base}`;
    if (fase !== faseAnt) {
      out.push({ fase, texto });
      faseAnt = fase;
    } else {
      out.push({ fase: "", texto });
    }
  }

  return out;
}

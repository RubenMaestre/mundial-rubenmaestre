import type { ClasificacionFila, PartidoLista } from "@/lib/api";

type TClasificaciones = (
  key: string,
  values?: Record<string, string | number>,
) => string;

function ordenar(filas: ClasificacionFila[]): ClasificacionFila[] {
  return [...filas].sort((a, b) => a.posicion - b.posicion);
}

function partidosProgramadosSeleccion(
  slug: string,
  partidos: PartidoLista[],
): PartidoLista[] {
  return partidos.filter(
    (p) =>
      p.estado === "programado" &&
      (p.seleccion_local_slug === slug ||
        p.seleccion_visitante_slug === slug),
  );
}

/**
 * Párrafos de narrativa automática para el hub de clasificación del grupo.
 * Reglas heurísticas (tabla + partidos pendientes); no sustituye el criterio oficial FIFA.
 */
export function textoSituacionGrupo(
  filas: ClasificacionFila[],
  partidos: PartidoLista[],
  t: TClasificaciones,
): string[] {
  if (!filas.length) return [];

  const p = ordenar(filas);
  const p1 = p[0];
  const p2 = p[1];
  const p3 = p[2];
  const p4 = p[3];

  const todosSinJugar = p.every((f) => f.partidos_jugados === 0);
  if (todosSinJugar) {
    return [t("situacion.grupo_sin_empezar")];
  }

  const out: string[] = [];
  const cimaEmpatada = Boolean(p2 && p1.puntos === p2.puntos);

  if (cimaEmpatada && p2) {
    out.push(
      t("situacion.empate_cima", {
        a: p1.seleccion_nombre,
        b: p2.seleccion_nombre,
        puntos: p1.puntos,
      }),
    );
  } else {
    out.push(
      t("situacion.lider", {
        nombre: p1.seleccion_nombre,
        puntos: p1.puntos,
        pj: p1.partidos_jugados,
      }),
    );
    if (p2 && p1.puntos > p2.puntos) {
      out.push(
        t("situacion.ventaja_lider", {
          gap: p1.puntos - p2.puntos,
          segundo: p2.seleccion_nombre,
        }),
      );
    }
  }

  const maxPj = Math.max(...p.map((x) => x.partidos_jugados), 0);
  if (maxPj >= 3 && p.every((x) => x.partidos_jugados >= 3)) {
    out.push(t("situacion.jornadas_completas"));
  }

  if (!cimaEmpatada && p1 && p2 && p3) {
    const g13 = p1.puntos - p3.puntos;
    if (g13 >= 6 && p1.partidos_jugados >= 2) {
      out.push(
        t("situacion.lider_fuga", {
          nombre: p1.seleccion_nombre,
          tercero: p3.seleccion_nombre,
        }),
      );
    } else if (g13 >= 3 && p1.puntos - p2.puntos >= 2) {
      out.push(t("situacion.lider_control", { nombre: p1.seleccion_nombre }));
    }
  }

  if (p2 && p3) {
    const d = p2.puntos - p3.puntos;
    if (d === 0) {
      out.push(
        t("situacion.empate_segundo_tercero", {
          a: p2.seleccion_nombre,
          b: p3.seleccion_nombre,
          puntos: p2.puntos,
        }),
      );
    } else if (d >= 2) {
      out.push(
        t("situacion.segundo_holgado_tercero", {
          nombre: p2.seleccion_nombre,
          puntos: p2.puntos,
          gap: d,
          tercero: p3.seleccion_nombre,
        }),
      );
    } else {
      out.push(
        t("situacion.segundo_aprieta_tercero", {
          nombre: p2.seleccion_nombre,
          tercero: p3.seleccion_nombre,
        }),
      );
    }
  } else if (p2) {
    out.push(
      t("situacion.segundo_solo", {
        nombre: p2.seleccion_nombre,
        puntos: p2.puntos,
      }),
    );
  }

  if (p3 && p2 && p3.puntos < p2.puntos) {
    out.push(
      t("situacion.tercero_deficit", {
        nombre: p3.seleccion_nombre,
        deficit: p2.puntos - p3.puntos,
        segundo: p2.seleccion_nombre,
      }),
    );
    const pend = partidosProgramadosSeleccion(p3.seleccion_slug, partidos);
    if (pend.length > 0 && p3.partidos_jugados < 3) {
      out.push(t("situacion.tercero_necesita_sumar", { nombre: p3.seleccion_nombre }));
    }
  }

  if (p4) {
    const pend = partidosProgramadosSeleccion(p4.seleccion_slug, partidos);
    if (pend.length > 0 && p4.partidos_jugados < 3) {
      if (p3 && p4.puntos <= p3.puntos - 2) {
        out.push(t("situacion.colista_complicado", { nombre: p4.seleccion_nombre }));
      } else {
        out.push(t("situacion.colista_vivo", { nombre: p4.seleccion_nombre }));
      }
    }
  }

  const partidosPendientesGrupo = partidos.filter((x) => x.estado === "programado").length;
  if (partidosPendientesGrupo > 0 && maxPj < 3) {
    out.push(
      t("situacion.calendario_pendiente", {
        count: partidosPendientesGrupo,
      }),
    );
  }

  const seen = new Set<string>();
  return out.filter((line) => {
    const k = line.trim();
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 7);
}

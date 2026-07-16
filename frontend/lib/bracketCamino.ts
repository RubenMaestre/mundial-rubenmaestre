/**
 * Lógica del cuadro eliminatorio 2026: encadenar partidos por huecos ``Wn``
 * (ganador de n → siguiente ronda) y localizar en dieciseisavos dónde puede
 * estar una selección (clasificación + huecos T:).
 *
 * Topología visual (matchstick):
 * - Izquierda: M73–M77, M81–M84 → M97 y M99
 * - Derecha: M76,M78–M80, M85–M88 → M98 y M100
 * - M101 = W97∨W99 (semi izquierda), M102 = W98∨W100 (semi derecha)
 */

export type FilaEsquemaElim = {
  numero_partido: number;
  slot_local: string;
  slot_visitante: string;
};

export type FilaEsquemaR32 = FilaEsquemaElim & {
  seleccion_local_slug: string | null;
  seleccion_visitante_slug: string | null;
  hueco_tercero_local: boolean;
  hueco_tercero_visitante: boolean;
  candidatos_tercero_local: Array<{ seleccion_slug: string }>;
  candidatos_tercero_visitante: Array<{ seleccion_slug: string }>;
};

export type FilaClasificacion = {
  grupo_slug: string;
  seleccion_slug: string;
  posicion: number;
};

const RE_W = /^W(\d+)$/i;

/** Partido ``n`` → siguiente partido donde entra el **ganador** de ``n`` (M89–M104). */
export function construyeMapaSiguienteGanador(
  filas: FilaEsquemaElim[],
): Map<number, number> {
  const mapa = new Map<number, number>();
  for (const f of filas) {
    const destino = f.numero_partido;
    for (const slot of [f.slot_local, f.slot_visitante]) {
      const m = RE_W.exec(slot.trim());
      if (m) {
        const origen = Number(m[1]);
        mapa.set(origen, destino);
      }
    }
  }
  return mapa;
}

/** Cadena M? → … → M104 siempre ganando (sin tercer puesto). */
export function caminoVictoriasDesdePartidos(
  inicios: Iterable<number>,
  siguiente: Map<number, number>,
): Set<number> {
  const visitados = new Set<number>();
  for (const inicio of inicios) {
    let cur: number | undefined = inicio;
    while (cur !== undefined && cur <= 104) {
      if (visitados.has(cur)) break;
      visitados.add(cur);
      cur = siguiente.get(cur);
    }
  }
  return visitados;
}

function letraDesdeSlugGrupo(slug: string): string | null {
  const m = /^grupo-([a-l])$/i.exec(slug.trim());
  return m ? m[1].toUpperCase() : null;
}

function slotMencionaGrupo(slot: string, letra: string): boolean {
  const s = slot.trim().toUpperCase();
  const p = new RegExp(`^P[12]:${letra}$`);
  if (p.test(s)) return true;
  const t = /^T:([A-L]+)$/i.exec(s);
  if (t) return t[1].toUpperCase().includes(letra);
  return false;
}

/**
 * Números de partido R32 (73–88) donde la selección puede aparecer según API
 * (resueltos + candidatos a 3º) y, si hay tabla, 1º/2º/P1/P2/T por grupo.
 */
export function partidosR32DondeApareceSeleccion(
  r32: FilaEsquemaR32[],
  clasificacion: FilaClasificacion[] | null,
  slug: string,
): number[] {
  const set = new Set<number>();

  for (const r of r32) {
    if (
      r.seleccion_local_slug === slug ||
      r.seleccion_visitante_slug === slug
    ) {
      set.add(r.numero_partido);
    }
    const candL = r.candidatos_tercero_local.some((c) => c.seleccion_slug === slug);
    const candV = r.candidatos_tercero_visitante.some((c) => c.seleccion_slug === slug);
    if (candL || candV) set.add(r.numero_partido);
  }

  if (clasificacion?.length) {
    for (const fila of clasificacion) {
      if (fila.seleccion_slug !== slug) continue;
      const letra = letraDesdeSlugGrupo(fila.grupo_slug);
      if (!letra) continue;
      const puesto = fila.posicion;
      for (const r of r32) {
        const slots = [r.slot_local, r.slot_visitante];
        for (const slot of slots) {
          const s = slot.trim().toUpperCase();
          if (puesto === 1 && /^P1:/.test(s) && slotMencionaGrupo(slot, letra)) {
            set.add(r.numero_partido);
          }
          if (puesto === 2 && /^P2:/.test(s) && slotMencionaGrupo(slot, letra)) {
            set.add(r.numero_partido);
          }
          if (puesto === 3 && s.startsWith("T:") && slotMencionaGrupo(slot, letra)) {
            set.add(r.numero_partido);
          }
        }
      }
    }
  }

  return [...set].sort((a, b) => a - b);
}

import type {
  ClasificacionFila,
  HubGrupoAsistenteFila,
  HubGrupoDisciplinaFila,
  HubGrupoGoleadorFila,
  PartidoLista,
  SeleccionDetalle,
} from "@/lib/api";

const MAX_RANK = 10;

export type JugadorPlantillaGrupo = {
  id: number;
  api_football_id: number | null;
  nombre: string;
  foto_url: string;
  dorsal: number | null;
  seleccion_slug: string;
  seleccion_nombre: string;
};

/** Une plantillas importadas de las selecciones del grupo (detalle API). */
export function construirJugadoresGrupoDesdeSelecciones(
  detalles: Array<SeleccionDetalle | null>,
): JugadorPlantillaGrupo[] {
  const out: JugadorPlantillaGrupo[] = [];
  for (const det of detalles) {
    if (!det) continue;
    for (const j of det.jugadores ?? []) {
      if (!j.activo) continue;
      out.push({
        id: j.id,
        api_football_id: j.api_football_id,
        nombre: j.nombre,
        foto_url: (j.foto_url ?? "").trim(),
        dorsal: j.dorsal,
        seleccion_slug: det.slug,
        seleccion_nombre: det.nombre,
      });
    }
  }
  return out;
}

function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i += 1) {
    h = (h << 5) - h + slug.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

export type SeleccionMini = { slug: string; nombre: string };

export function seleccionesDelGrupoHub(
  filas: ClasificacionFila[] | null | undefined,
  partidos: PartidoLista[],
): SeleccionMini[] {
  const map = new Map<string, string>();
  if (filas?.length) {
    for (const f of filas) {
      if (f.seleccion_slug) map.set(f.seleccion_slug, f.seleccion_nombre);
    }
  }
  if (map.size === 0) {
    for (const p of partidos) {
      if (p.seleccion_local_slug)
        map.set(p.seleccion_local_slug, p.seleccion_local_nombre);
      if (p.seleccion_visitante_slug)
        map.set(p.seleccion_visitante_slug, p.seleccion_visitante_nombre);
    }
  }
  const out = [...map.entries()].map(([slug, nombre]) => ({ slug, nombre }));
  if (out.length > 0) return out;
  return [{ slug: "", nombre: "—" }];
}

function shuffleDeterministic<T>(arr: T[], seed: number): T[] {
  if (arr.length <= 1) return [...arr];
  const a = [...arr];
  let s = seed >>> 0;
  const rnd = () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0xffff_ffff;
  };
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function claveUnicaJugadorHub(j: JugadorPlantillaGrupo): string {
  return `j:${j.id}`;
}

function claveUnicaGol(r: HubGrupoGoleadorFila): string {
  if (r.jugador_id != null) return `j:${r.jugador_id}`;
  if (r.api_football_id != null && r.api_football_id > 0) return `a:${r.api_football_id}`;
  return `x:${r.nombre}:${r.seleccion_slug}`;
}

function idPlaceholderApi(j: JugadorPlantillaGrupo): number {
  if (j.api_football_id != null && j.api_football_id > 0) return j.api_football_id;
  return -(500_000 + j.id);
}

function filaGolDesdePlantilla(j: JugadorPlantillaGrupo): HubGrupoGoleadorFila {
  return {
    jugador_id: j.id,
    api_football_id: idPlaceholderApi(j),
    nombre: j.nombre,
    seleccion_slug: j.seleccion_slug,
    seleccion_nombre: j.seleccion_nombre,
    partidos: 0,
    minutos: 0,
    foto_url: j.foto_url,
    dorsal: j.dorsal,
    goles: 0,
  };
}

function filaAstDesdePlantilla(j: JugadorPlantillaGrupo): HubGrupoAsistenteFila {
  return {
    jugador_id: j.id,
    api_football_id: idPlaceholderApi(j),
    nombre: j.nombre,
    seleccion_slug: j.seleccion_slug,
    seleccion_nombre: j.seleccion_nombre,
    partidos: 0,
    minutos: 0,
    foto_url: j.foto_url,
    dorsal: j.dorsal,
    asistencias: 0,
  };
}

function filaDiscDesdePlantilla(j: JugadorPlantillaGrupo): HubGrupoDisciplinaFila {
  return {
    jugador_id: j.id,
    api_football_id: idPlaceholderApi(j),
    nombre: j.nombre,
    seleccion_slug: j.seleccion_slug,
    seleccion_nombre: j.seleccion_nombre,
    partidos: 0,
    minutos: 0,
    foto_url: j.foto_url,
    dorsal: j.dorsal,
    amarillas: 0,
    rojas: 0,
  };
}

function mezclarConPlaceholdersGol(
  reales: HubGrupoGoleadorFila[],
  grupoSlug: string,
  plantilla: JugadorPlantillaGrupo[],
): HubGrupoGoleadorFila[] {
  const seed = hashSlug(`${grupoSlug}:goles`);
  const baraja = shuffleDeterministic(plantilla, seed);
  const ordenados = [...reales].sort((a, b) => {
    if (b.goles !== a.goles) return b.goles - a.goles;
    if (b.partidos !== a.partidos) return b.partidos - a.partidos;
    return a.nombre.localeCompare(b.nombre);
  });
  const toma = ordenados.slice(0, MAX_RANK);
  if (reales.length > 0) {
    return toma;
  }

  const usados = new Set<string>();
  for (const r of toma) usados.add(claveUnicaGol(r));

  if (baraja.length === 0) return toma.slice(0, MAX_RANK);

  let c = 0;
  const maxPasadas = Math.max(baraja.length * 4, 40);
  while (toma.length < MAX_RANK && c < maxPasadas) {
    const j = baraja[c % baraja.length]!;
    c += 1;
    const kj = claveUnicaJugadorHub(j);
    if (usados.has(kj)) continue;
    usados.add(kj);
    toma.push(filaGolDesdePlantilla(j));
  }
  return toma.slice(0, MAX_RANK);
}

function claveUnicaAst(r: HubGrupoAsistenteFila): string {
  if (r.jugador_id != null) return `j:${r.jugador_id}`;
  if (r.api_football_id != null && r.api_football_id > 0) return `a:${r.api_football_id}`;
  return `x:${r.nombre}:${r.seleccion_slug}`;
}

function mezclarConPlaceholdersAst(
  reales: HubGrupoAsistenteFila[],
  grupoSlug: string,
  plantilla: JugadorPlantillaGrupo[],
): HubGrupoAsistenteFila[] {
  const seed = hashSlug(`${grupoSlug}:asistencias`);
  const baraja = shuffleDeterministic(plantilla, seed + 17);
  const ordenados = [...reales].sort((a, b) => {
    if (b.asistencias !== a.asistencias) return b.asistencias - a.asistencias;
    if (b.partidos !== a.partidos) return b.partidos - a.partidos;
    return a.nombre.localeCompare(b.nombre);
  });
  const toma = ordenados.slice(0, MAX_RANK);
  if (reales.length > 0) {
    return toma;
  }

  const usados = new Set<string>();
  for (const r of toma) usados.add(claveUnicaAst(r));

  if (baraja.length === 0) return toma.slice(0, MAX_RANK);

  let c = 0;
  const maxPasadas = Math.max(baraja.length * 4, 40);
  while (toma.length < MAX_RANK && c < maxPasadas) {
    const j = baraja[c % baraja.length]!;
    c += 1;
    const kj = claveUnicaJugadorHub(j);
    if (usados.has(kj)) continue;
    usados.add(kj);
    toma.push(filaAstDesdePlantilla(j));
  }
  return toma.slice(0, MAX_RANK);
}

function claveUnicaDisc(r: HubGrupoDisciplinaFila): string {
  if (r.jugador_id != null) return `j:${r.jugador_id}`;
  if (r.api_football_id != null && r.api_football_id > 0) return `a:${r.api_football_id}`;
  return `x:${r.nombre}:${r.seleccion_slug}`;
}

function mezclarConPlaceholdersDisc(
  reales: HubGrupoDisciplinaFila[],
  grupoSlug: string,
  plantilla: JugadorPlantillaGrupo[],
): HubGrupoDisciplinaFila[] {
  const seed = hashSlug(`${grupoSlug}:disciplina`);
  const baraja = shuffleDeterministic(plantilla, seed + 41);
  const ordenados = [...reales].sort((a, b) => {
    const sa = a.amarillas + a.rojas * 3;
    const sb = b.amarillas + b.rojas * 3;
    if (sb !== sa) return sb - sa;
    return a.nombre.localeCompare(b.nombre);
  });
  const toma = ordenados.slice(0, MAX_RANK);
  if (reales.length > 0) {
    return toma;
  }

  const usados = new Set<string>();
  for (const r of toma) usados.add(claveUnicaDisc(r));

  if (baraja.length === 0) return toma.slice(0, MAX_RANK);

  let c = 0;
  const maxPasadas = Math.max(baraja.length * 4, 40);
  while (toma.length < MAX_RANK && c < maxPasadas) {
    const j = baraja[c % baraja.length]!;
    c += 1;
    const kj = claveUnicaJugadorHub(j);
    if (usados.has(kj)) continue;
    usados.add(kj);
    toma.push(filaDiscDesdePlantilla(j));
  }
  return toma.slice(0, MAX_RANK);
}

export function hubRankingsGrupoConPlaceholders(
  grupoSlug: string,
  hub: {
    goleadores: HubGrupoGoleadorFila[];
    asistentes: HubGrupoAsistenteFila[];
    disciplina: HubGrupoDisciplinaFila[];
  },
  jugadoresGrupo: JugadorPlantillaGrupo[],
): {
  goleadores: HubGrupoGoleadorFila[];
  asistentes: HubGrupoAsistenteFila[];
  disciplina: HubGrupoDisciplinaFila[];
} {
  return {
    goleadores: mezclarConPlaceholdersGol(
      hub.goleadores ?? [],
      grupoSlug,
      jugadoresGrupo,
    ),
    asistentes: mezclarConPlaceholdersAst(
      hub.asistentes ?? [],
      grupoSlug,
      jugadoresGrupo,
    ),
    disciplina: mezclarConPlaceholdersDisc(
      hub.disciplina ?? [],
      grupoSlug,
      jugadoresGrupo,
    ),
  };
}

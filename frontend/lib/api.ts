/** Cliente HTTP hacia la API Django (prefijo /api/). */

const BASE_API_SERVIDOR =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ??
  "https://mundial.rubenmaestre.com/api";

function urlApi(ruta: string): string {
  const path = ruta.startsWith("/") ? ruta : `/${ruta}`;
  if (typeof window !== "undefined") {
    return `/api${path}`;
  }
  return `${BASE_API_SERVIDOR}${path}`;
}

/** Grupo destacado en resumen home (goles o tarjetas en fase de grupos). */
export type ResumenGrupoDestacado = {
  slug: string;
  nombre: string;
  valor: number;
} | null;

export type ResumenTorneo = {
  paises: number;
  selecciones: number;
  grupos: number;
  estadios: number;
  partidos: number;
  partidos_en_directo: number;
  partidos_jugados: number;
  grupo_max_goles: ResumenGrupoDestacado;
  grupo_max_tarjetas: ResumenGrupoDestacado;
};

export type PartidoLista = {
  id: number;
  numero_partido: number;
  fase: string;
  fase_etiqueta: string;
  jornada?: number | null;
  jornada_etiqueta?: string;
  grupo_nombre: string | null;
  grupo_slug: string | null;
  seleccion_local_nombre: string;
  /** Nombre largo / oficial del país cuando existe en BD. */
  seleccion_local_nombre_oficial?: string;
  seleccion_local_slug: string;
  seleccion_local_codigo_iso: string;
  seleccion_local_codigo_fifa?: string;
  seleccion_local_bandera: string;
  seleccion_visitante_nombre: string;
  seleccion_visitante_nombre_oficial?: string;
  seleccion_visitante_slug: string;
  seleccion_visitante_codigo_iso: string;
  seleccion_visitante_codigo_fifa?: string;
  seleccion_visitante_bandera: string;
  estadio_nombre: string;
  estadio_slug: string;
  /** URL de imagen del estadio (p. ej. Wikimedia); vacío si no hay. */
  estadio_imagen_principal?: string;
  sede_nombre: string;
  sede_slug: string;
  /** IANA TZ de la sede del estadio (p. ej. America/New_York); para hora local en ficha. */
  zona_horaria_sede?: string;
  fecha_hora_local: string | null;
  fecha_hora_espana: string | null;
  estado: string;
  estado_etiqueta: string;
  api_estado_corto?: string | null;
  goles_local: number | null;
  goles_visitante: number | null;
  hubo_prorroga?: boolean;
  penaltis_local?: number | null;
  penaltis_visitante?: number | null;
  tv_espana: string;
  tv_rtve_abierto?: boolean;
  notas?: string;
  goles_detalle_local?: Array<{
    jugador: string;
    minuto: string;
    jugador_id?: number | null;
  }>;
  goles_detalle_visitante?: Array<{
    jugador: string;
    minuto: string;
    jugador_id?: number | null;
  }>;
  /** Minuto corriente desde cabecera API (p. ej. ``42`` o ``45+2``) en directo. */
  api_cronometro?: string | null;
};

export type GrupoLista = {
  id: number;
  nombre: string;
  slug: string;
  orden: number;
};

export type SeleccionLista = {
  id: number;
  nombre: string;
  slug: string;
  codigo_iso: string;
  codigo_fifa: string;
  confederacion: string;
  continente: string;
  bandera: string;
  posicion_ranking_fifa: number | null;
  puntos_ranking_fifa: number | null;
  /** Millones de euros (API puede devolver string decimal). */
  valor_mercado_millones_eur: string | number | null;
  pais_anfitrion: boolean;
  color_primario: string;
  color_secundario: string;
  grupo_nombre: string | null;
  grupo_slug: string | null;
  clasificada: boolean;
};

/** Jugador en detalle de selección (API-Football / plantilla importada). */
export type JugadorSeleccion = {
  id: number;
  api_football_id: number | null;
  nombre: string;
  edad: number | null;
  dorsal: number | null;
  posicion: string;
  foto_url: string;
  activo: boolean;
  es_capitan?: boolean;
  caps?: number | null;
  torneo_partidos?: number;
  torneo_goles?: number;
  torneo_amarillas?: number;
  torneo_rojas?: number;
  torneo_minutos?: number;
  torneo_titular?: number;
  torneo_suplente?: number;
};

export type PerfilFichaJugadorApi = {
  club_nombre?: string;
  club_logo?: string;
  liga_nombre?: string;
  liga_pais?: string;
  nacionalidad?: string;
  altura?: string;
  peso?: string;
  nacimiento_fecha?: string;
  nacimiento_lugar?: string;
  temporada_stats?: number | null;
  posicion_club?: string;
};

export type TorneoStatsDetalladoJugador = {
  partidos?: number;
  minutos?: number;
  titular?: number;
  suplente?: number;
  goles?: number;
  asistencias?: number;
  tiros?: number;
  tiros_a_puerta?: number;
  penaltis_marcados?: number;
  pases?: number;
  pases_clave?: number;
  pase_precision_pct?: number | null;
  entradas?: number;
  interceptaciones?: number;
  despejes?: number;
  duelos_totales?: number;
  duelos_ganados?: number;
  regates_intentos?: number;
  regates_exitos?: number;
  faltas_cometidas?: number;
  faltas_recibidas?: number;
  amarillas?: number;
  rojas?: number;
  paradas?: number;
  goles_encajados?: number;
  porterias_cero?: number;
  penaltis_detenidos?: number;
  rating_medio?: number | null;
};

export type RankingsMundialJugador = {
  goleador?: number;
  asistencias?: number;
  minutos?: number;
  valoracion_media?: number;
};

export type AparicionJugadorTorneo = {
  numero_partido: number;
  rival_nombre: string;
  fecha_hora_espana: string | null;
  minutos: number;
  goles: number;
  asistencias?: number;
  titular: boolean;
  rating: string;
  marcador_linea?: string;
  destaca_valoracion?: boolean;
};

export type JugadorFichaDetalle = JugadorSeleccion & {
  seleccion_nombre: string;
  seleccion_slug: string;
  apariciones: AparicionJugadorTorneo[];
  perfil_ficha?: PerfilFichaJugadorApi | null;
  torneo_stats_detallado?: TorneoStatsDetalladoJugador | null;
  rankings_mundial?: RankingsMundialJugador | null;
};

export type HistorialMundialStatsCaja = {
  /** Preferentes (rellenadas por LLM / pipeline). */
  participaciones_mundial?: number | null;
  titulos_mundial?: number | null;
  subcampeonatos_mundial?: number | null;
  semifinales_mundial?: number | null;
  ultimo_resultado?: string | null;
  /** Compatibilidad con datos antiguos. */
  participaciones?: number | null;
  titulos?: number | null;
  subcampeonatos?: number | null;
  semifinales?: number | null;
  ultima_participacion?: string | null;
  mejor_resultado?: string | null;
};

export type EstadisticasTorneoSeleccionApi = {
  partidos_jugados: number;
  goles: number;
  goles_contra: number;
  asistencias: number;
  amarillas: number;
  rojas: number;
  tarjetas_total: number;
  posesion_media_pct: number | null;
  tiros_total: number;
};

export type SeleccionDetalle = SeleccionLista & {
  nombre_oficial: string;
  entrenador: string;
  descripcion: string;
  historial_mundialista: string;
  historial_mundial_stats?: HistorialMundialStatsCaja | null;
  grupo: GrupoLista | null;
  api_football_team_id: number | null;
  jugadores: JugadorSeleccion[];
  estadisticas_torneo?: EstadisticasTorneoSeleccionApi;
};

export type FiltrosPartidos = {
  fecha?: string;
  grupo?: string;
  seleccion?: string;
  espana?: boolean;
  estado?: string;
  fase?: string;
  proximos?: boolean;
};

export type PartidoTicker = {
  id: number;
  numero_partido: number;
  fase: string;
  fase_etiqueta: string;
  jornada?: number | null;
  jornada_etiqueta?: string;
  grupo_nombre?: string | null;
  grupo_slug?: string | null;
  estadio_nombre?: string;
  sede_nombre?: string;
  seleccion_local_nombre: string;
  seleccion_local_slug: string;
  seleccion_local_codigo_iso: string;
  seleccion_local_codigo_fifa?: string;
  seleccion_local_bandera: string;
  seleccion_visitante_nombre: string;
  seleccion_visitante_slug: string;
  seleccion_visitante_codigo_iso: string;
  seleccion_visitante_codigo_fifa?: string;
  seleccion_visitante_bandera: string;
  fecha_hora_espana: string | null;
  zona_horaria_sede?: string;
  estado: string;
  estado_etiqueta: string;
  api_estado_corto?: string | null;
  api_cronometro?: string | null;
  goles_local: number | null;
  goles_visitante: number | null;
  hubo_prorroga?: boolean;
  penaltis_local?: number | null;
  penaltis_visitante?: number | null;
  goles_detalle_local?: Array<{
    jugador: string;
    minuto: string;
    jugador_id?: number | null;
  }>;
  goles_detalle_visitante?: Array<{
    jugador: string;
    minuto: string;
    jugador_id?: number | null;
  }>;
  notas?: string;
  tv_rtve_abierto?: boolean;
};

export type RespuestaTicker = {
  partidos: PartidoTicker[];
  total: number;
};

/** Sede mundialista (ciudad/región) — coordenadas para el mapa. */
export type SedeLista = {
  id: number;
  nombre: string;
  slug: string;
  ciudad_principal: string;
  ciudad_estadio: string;
  region_estado: string;
  pais_nombre: string;
  codigo_pais: string;
  pais_codigo_iso: string;
  latitud: string | null;
  longitud: string | null;
  zona_horaria: string;
  descripcion: string;
  imagen_principal: string;
  activa: boolean;
  estadio_slug: string | null;
  estadio_nombre: string | null;
  estadio_capacidad: number | null;
  estadio_imagen: string | null;
  es_sede_final: boolean;
  es_sede_inaugural: boolean;
  fase_maxima: string | null;
};

export type EstadioResumen = {
  id: number;
  nombre: string;
  slug: string;
  nombre_fifa: string;
  ciudad: string;
  direccion: string;
  capacidad: number | null;
  latitud: string | null;
  longitud: string | null;
  anio_inauguracion: number | null;
  superficie: string;
  equipo_local: string;
  imagen_principal: string;
  descripcion: string;
  curiosidades: string;
  es_sede_inaugural: boolean;
  es_sede_final: boolean;
  fase_maxima: string;
};

export type SeleccionEnSede = {
  nombre: string;
  slug: string;
  codigo_iso: string;
  bandera: string;
};

export type SedeDetalle = {
  id: number;
  nombre: string;
  slug: string;
  ciudad_principal: string;
  ciudad_estadio: string;
  region_estado: string;
  pais: {
    id: number;
    nombre: string;
    slug: string;
    codigo_iso: string;
    bandera: string;
    zona_horaria_principal: string;
  };
  codigo_pais: string;
  latitud: string | null;
  longitud: string | null;
  zona_horaria: string;
  descripcion: string;
  contexto_mundialista: string;
  clima_general: string;
  imagen_principal: string;
  activa: boolean;
  estadios: EstadioResumen[];
  selecciones_que_juegan: SeleccionEnSede[];
};

export type EstadioLista = {
  id: number;
  nombre: string;
  slug: string;
  nombre_fifa: string;
  sede_nombre: string;
  sede_slug: string;
  ciudad: string;
  ciudad_nombre: string;
  pais_nombre: string;
  pais_codigo_iso: string;
  capacidad: number | null;
  latitud: string | null;
  longitud: string | null;
  zona_horaria: string;
  imagen_principal: string;
  imagen: string;
  es_sede_final: boolean;
  fase_maxima: string;
  activo: boolean;
};

export type EstadioDetalle = EstadioLista & {
  direccion: string;
  anio_inauguracion: number | null;
  superficie: string;
  equipo_local: string;
  descripcion: string;
  curiosidades: string;
  es_sede_inaugural: boolean;
  fase_maxima_etiqueta: string;
  sede: SedeDetalle;
};

/** Puntos del mapa (coordenadas de la sede, no del recinto). */
export type SedeMapa = Pick<
  SedeLista,
  "id" | "nombre" | "slug" | "latitud" | "longitud"
>;

/** @deprecated Usar SedeMapa */
export type EstadioMapa = SedeMapa;

type PeticionInit = RequestInit & { next?: { revalidate?: number | false } };

async function peticionApi<T>(ruta: string, init?: PeticionInit): Promise<T | null> {
  try {
    const noStore = init?.cache === "no-store";
    const fetchInit: PeticionInit = {
      ...init,
      headers: {
        Accept: "application/json",
        ...init?.headers,
      },
    };
    if (!noStore) {
      fetchInit.next = init?.next ?? { revalidate: 30 };
    }
    const respuesta = await fetch(urlApi(ruta), fetchInit);
    if (!respuesta.ok) return null;
    return (await respuesta.json()) as T;
  } catch {
    return null;
  }
}

function construirQueryPartidos(filtros: FiltrosPartidos): string {
  const params = new URLSearchParams();
  if (filtros.fecha) params.set("fecha", filtros.fecha);
  if (filtros.grupo) params.set("grupo", filtros.grupo);
  if (filtros.seleccion) params.set("seleccion", filtros.seleccion);
  if (filtros.espana) params.set("espana", "true");
  if (filtros.estado) params.set("estado", filtros.estado);
  if (filtros.fase) params.set("fase", filtros.fase);
  if (filtros.proximos) params.set("proximos", "true");
  const q = params.toString();
  return q ? `?${q}` : "";
}

export function obtenerResumenTorneo() {
  return peticionApi<ResumenTorneo>("/torneo/resumen/");
}

export type GoleadorTorneoFila = {
  jugador_id: number | null;
  api_football_id: number;
  nombre: string;
  seleccion_slug: string;
  seleccion_nombre: string;
  goles: number;
  partidos: number;
  minutos: number;
  foto_url: string;
  dorsal: number | null;
};

export type AsistenteTorneoFila = {
  jugador_id: number | null;
  api_football_id: number;
  nombre: string;
  seleccion_slug: string;
  seleccion_nombre: string;
  asistencias: number;
  partidos: number;
  minutos: number;
  foto_url: string;
  dorsal: number | null;
};

export type TarjetasTorneoFila = {
  jugador_id: number | null;
  api_football_id: number;
  nombre: string;
  seleccion_slug: string;
  seleccion_nombre: string;
  amarillas: number;
  rojas: number;
  partidos: number;
  minutos: number;
  foto_url: string;
  dorsal: number | null;
};

export type RespuestaGoleadoresDataRoom = {
  goles: GoleadorTorneoFila[];
  asistencias: AsistenteTorneoFila[];
  tarjetas: TarjetasTorneoFila[];
};

export function obtenerGoleadoresDataRoom() {
  return peticionApi<RespuestaGoleadoresDataRoom>("/torneo/data-room/goleadores/", {
    next: { revalidate: 120 },
  });
}

/** Fila genérica nombre + slug + métrica (insights Data Room). */
export type DataRoomFilaMetrica = {
  slug: string;
  nombre: string;
  valor: number;
  partidos?: number;
  goles?: number;
  muestras_posesion?: number;
  jugador_id?: number | null;
  api_football_id?: number;
  seleccion_slug?: string;
  seleccion_nombre?: string;
  foto_url?: string;
  edad?: number | null;
};

export type DataRoomFilaPartido = {
  numero_partido: number;
  local: string;
  visitante: string;
  goles_local?: number;
  goles_visitante?: number;
  tarjetas?: number;
};

export type DataRoomInsightsPayload = {
  jugadores_con_minuto: number;
  selecciones_con_partido: number;
  jugador: {
    mas_minutos: DataRoomFilaMetrica | null;
    menos_minutos: DataRoomFilaMetrica | null;
    mas_goles: DataRoomFilaMetrica | null;
    mas_veterano: DataRoomFilaMetrica | null;
    mas_joven: DataRoomFilaMetrica | null;
  };
  seleccion: {
    mas_goles_favor: DataRoomFilaMetrica | null;
    menos_goles_favor: DataRoomFilaMetrica | null;
    mas_goles_contra: DataRoomFilaMetrica | null;
    menos_goles_contra: DataRoomFilaMetrica | null;
    mas_tarjetas: DataRoomFilaMetrica | null;
    menos_tarjetas: DataRoomFilaMetrica | null;
    mas_posesion_media_pct: DataRoomFilaMetrica | null;
    menos_posesion_media_pct: DataRoomFilaMetrica | null;
    mas_corners_acumulado: DataRoomFilaMetrica | null;
    mas_tiros_a_puerta_acumulado: DataRoomFilaMetrica | null;
    mas_tiros_totales_acumulado: DataRoomFilaMetrica | null;
    mas_faltas_acumulado: DataRoomFilaMetrica | null;
    mas_fueras_de_juego_acumulado: DataRoomFilaMetrica | null;
    mas_ataques_acumulado: DataRoomFilaMetrica | null;
    mas_ataques_peligrosos_acumulado: DataRoomFilaMetrica | null;
  };
  partido: {
    mas_goles: DataRoomFilaPartido | null;
    mas_tarjetas_estadisticas: DataRoomFilaPartido | null;
  };
  grupo: {
    mas_goles_fase_grupos: { slug: string; nombre: string; goles: number } | null;
  };
  eliminatorias: DataRoomInsightsEliminatorias;
};

export type DataRoomInsightsEliminatorias = {
  resumen: {
    partidos_programados: number;
    partidos_finalizados: number;
    goles_totales: number;
    media_goles_por_partido: number | null;
    partidos_con_prorroga: number;
    partidos_decididos_penaltis: number;
    jugadores_con_minuto: number;
    selecciones_con_partido: number;
  };
  jugador: {
    mas_goles: DataRoomFilaMetrica | null;
    mas_minutos: DataRoomFilaMetrica | null;
  };
  seleccion: {
    mas_goles_favor: DataRoomFilaMetrica | null;
    menos_goles_favor: DataRoomFilaMetrica | null;
    mas_posesion_media_pct: DataRoomFilaMetrica | null;
  };
  partido: {
    mas_goles: DataRoomFilaPartido | null;
    mas_tarjetas_estadisticas: DataRoomFilaPartido | null;
    ultimo_decidido_penaltis: DataRoomFilaPartidoPenaltis | null;
  };
};

export type DataRoomFilaPartidoPenaltis = {
  numero_partido: number;
  local: string;
  visitante: string;
  penaltis_local: number;
  penaltis_visitante: number;
};

export function obtenerDataRoomInsights() {
  return peticionApi<DataRoomInsightsPayload>("/torneo/data-room/insights/", {
    next: { revalidate: 120 },
  });
}

export type DisciplinaTorneoFila = {
  jugador_id: number | null;
  api_football_id: number;
  nombre: string;
  seleccion_slug: string;
  seleccion_nombre: string;
  amarillas: number;
  rojas: number;
  partidos: number;
  foto_url: string;
  dorsal: number | null;
};

export type RespuestaGoleadoresSeleccionTorneo = {
  seleccion: { slug: string; nombre: string };
  goleadores: GoleadorTorneoFila[];
  disciplina?: DisciplinaTorneoFila[];
};

export function obtenerGoleadoresTorneoSeleccion(slug: string, limite = 40) {
  return peticionApi<RespuestaGoleadoresSeleccionTorneo>(
    `/selecciones/${slug}/goleadores-torneo/?limite=${limite}`,
    { next: { revalidate: 120 } },
  );
}

export function obtenerPartidos(filtros: FiltrosPartidos = {}) {
  const query = construirQueryPartidos(filtros);
  return peticionApi<PartidoLista[]>(`/partidos/${query}`);
}

/** Cliente / polling: sin caché Next para reflejar cron y cambios en BD al instante. */
export function obtenerPartidosFresh(filtros: FiltrosPartidos = {}) {
  const query = construirQueryPartidos(filtros);
  return peticionApi<PartidoLista[]>(`/partidos/${query}`, { cache: "no-store" });
}

export type PartidoSnapshotApiFootball = {
  fixture_id: number;
  payload_cabecera: unknown;
  payload_eventos: unknown;
  payload_alineaciones: unknown;
  payload_estadisticas: unknown;
  payload_jugadores: unknown;
  fetched_at: string | null;
  estado_api: string;
  momento_fin_detectado: string | null;
};

export type PartidoDetalle = PartidoLista & {
  api_football_fixture_id: number | null;
  api_football_ultima_sync: string | null;
  api_football_sync_activa: boolean;
  seleccion_local_api_football_team_id: number | null;
  seleccion_visitante_api_football_team_id: number | null;
  snapshot_api_football: PartidoSnapshotApiFootball | null;
};

export function obtenerPartidoPorNumero(numero: number) {
  return peticionApi<PartidoDetalle>(`/partidos/numero/${numero}/`, {
    next: { revalidate: 45 },
  });
}

/** Refresco en cliente (polling): sin caché para estado y marcador al instante. */
export function obtenerPartidoPorNumeroFresh(numero: number) {
  return peticionApi<PartidoDetalle>(`/partidos/numero/${numero}/`, {
    cache: "no-store",
  });
}

export type ClasificacionFila = {
  id: number;
  grupo_nombre: string;
  grupo_slug: string;
  seleccion_nombre: string;
  seleccion_slug: string;
  seleccion_codigo_iso: string;
  seleccion_bandera: string;
  posicion: number;
  partidos_jugados: number;
  ganados: number;
  empatados: number;
  perdidos: number;
  goles_favor: number;
  goles_contra: number;
  diferencia_goles: number;
  puntos: number;
};

export function obtenerGrupos() {
  return peticionApi<GrupoLista[]>("/grupos/");
}

export function obtenerClasificacion(grupoSlug?: string) {
  const query = grupoSlug ? `?grupo=${grupoSlug}` : "";
  return peticionApi<ClasificacionFila[]>(`/clasificacion/${query}`);
}

export function obtenerClasificacionFresh(grupoSlug?: string) {
  const query = grupoSlug ? `?grupo=${grupoSlug}` : "";
  return peticionApi<ClasificacionFila[]>(`/clasificacion/${query}`, { cache: "no-store" });
}

/** Fila base del hub de clasificación por grupo (snapshots jugadores / fase de grupos). */
export type HubGrupoJugadorFilaBase = {
  jugador_id: number | null;
  api_football_id: number;
  nombre: string;
  seleccion_slug: string;
  seleccion_nombre: string;
  partidos: number;
  minutos: number;
  foto_url: string;
  dorsal: number | null;
};

export type HubGrupoGoleadorFila = HubGrupoJugadorFilaBase & { goles: number };

export type HubGrupoAsistenteFila = HubGrupoJugadorFilaBase & {
  asistencias: number;
};

export type HubGrupoDisciplinaFila = HubGrupoJugadorFilaBase & {
  amarillas: number;
  rojas: number;
};

export type HubGrupoClasificacionRespuesta = {
  goleadores: HubGrupoGoleadorFila[];
  asistentes: HubGrupoAsistenteFila[];
  disciplina: HubGrupoDisciplinaFila[];
};

export function obtenerHubGrupoClasificacion(grupoSlug: string, limite = 10) {
  return peticionApi<HubGrupoClasificacionRespuesta>(
    `/grupos/${grupoSlug}/hub-clasificacion/?limite=${limite}`,
    { next: { revalidate: 120 } },
  );
}

export async function obtenerSeleccionEspana() {
  const lista = await obtenerSelecciones();
  if (!lista) return null;
  return (
    lista.find((s) => s.codigo_iso.toUpperCase() === "ES") ??
    lista.find((s) => s.slug === "espana") ??
    null
  );
}

export function obtenerSelecciones(filtros?: {
  grupo?: string;
  confederacion?: string;
}) {
  const params = new URLSearchParams();
  if (filtros?.grupo) params.set("grupo", filtros.grupo);
  if (filtros?.confederacion) params.set("confederacion", filtros.confederacion);
  const q = params.toString();
  return peticionApi<SeleccionLista[]>(
    q ? `/selecciones/?${q}` : "/selecciones/",
  );
}

export async function obtenerSeleccionDetalle(
  slug: string,
): Promise<SeleccionDetalle | null> {
  const raw = await peticionApi<SeleccionDetalle>(`/selecciones/${slug}/`);
  if (!raw) return null;
  return {
    ...raw,
    jugadores: raw.jugadores ?? [],
    api_football_team_id: raw.api_football_team_id ?? null,
  };
}

export type UltimoPartidoExterno = {
  rival_nombre: string;
  goles_a_favor: number;
  goles_contra: number;
  /** YYYY-MM-DD (compat) */
  fecha: string;
  competicion: string;
  /** ISO 8601 completo desde API-Football */
  fecha_hora_iso?: string;
  liga_nombre?: string;
  liga_tipo?: string;
  liga_ronda?: string;
  es_amistoso?: boolean;
  es_local?: boolean;
  fixture_id?: number;
};

export function obtenerUltimosPartidosExternosSeleccion(slug: string) {
  return peticionApi<{
    fuente: string;
    items: UltimoPartidoExterno[];
    desde_cache?: boolean;
    actualizado_en?: string | null;
    degradado?: boolean;
  }>(`/selecciones/${slug}/ultimos-partidos-externos/`, { next: { revalidate: 3600 } });
}

export function obtenerJugadorSeleccion(slug: string, jugadorId: number) {
  return peticionApi<JugadorFichaDetalle>(`/selecciones/${slug}/jugadores/${jugadorId}/`, {
    next: { revalidate: 120 },
  });
}

export function obtenerSedes() {
  return peticionApi<SedeLista[]>("/sedes/");
}

export function obtenerSedeDetalle(slug: string) {
  return peticionApi<SedeDetalle>(`/sedes/${slug}/`);
}

export function obtenerEstadios() {
  return peticionApi<EstadioLista[]>("/estadios/");
}

export function obtenerEstadioDetalle(slug: string) {
  return peticionApi<EstadioDetalle>(`/estadios/${slug}/`);
}

export async function obtenerSedesMapa() {
  return obtenerSedes();
}

/** @deprecated Usar obtenerSedesMapa */
export async function obtenerEstadiosMapa() {
  return obtenerSedesMapa();
}

export async function obtenerTickerPartidos(limite = 15) {
  try {
    const respuesta = await fetch(
      urlApi(`/partidos/ticker/?limite=${limite}`),
      {
        headers: { Accept: "application/json" },
        cache: "no-store",
      },
    );
    if (!respuesta.ok) return null;
    return (await respuesta.json()) as RespuestaTicker;
  } catch {
    return null;
  }
}

/** Fila API ``GET /api/torneo/dieciseisavos/esquema/``. */
export type EsquemaR32PartidoApi = {
  numero_partido: number;
  slot_local: string;
  slot_visitante: string;
  seleccion_local_slug: string | null;
  seleccion_visitante_slug: string | null;
  hueco_tercero_local: boolean;
  hueco_tercero_visitante: boolean;
  candidatos_tercero_local: Array<{
    grupo_slug: string;
    seleccion_slug: string;
    puntos: number;
  }>;
  candidatos_tercero_visitante: Array<{
    grupo_slug: string;
    seleccion_slug: string;
    puntos: number;
  }>;
  texto_calendario?: string;
  esquema_persistido?: boolean;
  partido_id?: number;
  calendario_seleccion_local_slug?: string;
  calendario_seleccion_visitante_slug?: string;
};

/** Fila API ``GET /api/torneo/eliminacion/esquema/``. */
export type EsquemaElimPartidoApi = {
  numero_partido: number;
  slot_local: string;
  slot_visitante: string;
  seleccion_local_slug: string | null;
  seleccion_visitante_slug: string | null;
  previo_local: {
    tipo: string;
    partido_numero: number | null;
    resuelto: boolean;
    seleccion_slug: string | null;
  };
  previo_visitante: {
    tipo: string;
    partido_numero: number | null;
    resuelto: boolean;
    seleccion_slug: string | null;
  };
  texto_calendario: string;
  esquema_persistido?: boolean;
  partido_id?: number;
  calendario_seleccion_local_slug?: string;
  calendario_seleccion_visitante_slug?: string;
};

/** Esquema R32 + M89–M104 para el bracket interactivo. */
export async function obtenerEsquemasBracketMundial(): Promise<{
  r32: EsquemaR32PartidoApi[];
  elim: EsquemaElimPartidoApi[];
} | null> {
  try {
    const [rA, rB] = await Promise.all([
      fetch(urlApi("/torneo/dieciseisavos/esquema/"), {
        headers: { Accept: "application/json" },
        cache: "no-store",
      }),
      fetch(urlApi("/torneo/eliminacion/esquema/"), {
        headers: { Accept: "application/json" },
        cache: "no-store",
      }),
    ]);
    if (!rA.ok || !rB.ok) return null;
    const a = (await rA.json()) as { partidos: EsquemaR32PartidoApi[] };
    const b = (await rB.json()) as { partidos: EsquemaElimPartidoApi[] };
    return { r32: a.partidos, elim: b.partidos };
  } catch {
    return null;
  }
}

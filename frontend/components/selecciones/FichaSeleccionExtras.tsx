import type {
  ClasificacionFila,
  EsquemaElimPartidoApi,
  EsquemaR32PartidoApi,
  EstadisticasTorneoSeleccionApi,
  HistorialMundialStatsCaja,
  JugadorSeleccion,
  PartidoLista,
  UltimoPartidoExterno,
} from "@/lib/api";
import { construirLineasCaminoFinal } from "@/lib/caminoFinalSeleccion";
import { formatearFechaNumericaEspana, formatearHora } from "@/lib/fechas";
import { textoSituacionGrupo } from "@/lib/situacionGrupoNarrativa";
import { Link } from "@/i18n/navigation";

type TDetalle = (key: string, values?: Record<string, string | number>) => string;

export function CaminoHaciaLaFinalBlock({
  slug,
  nombreSeleccion,
  grupoNombre,
  filaSeleccion,
  clasificacionCompleta,
  r32,
  elim,
  locale,
  t,
}: {
  slug: string;
  nombreSeleccion: string;
  grupoNombre: string | null;
  filaSeleccion: ClasificacionFila | null;
  clasificacionCompleta: ClasificacionFila[] | null;
  r32: EsquemaR32PartidoApi[];
  elim: EsquemaElimPartidoApi[];
  locale: string;
  t: TDetalle;
}) {
  const lineas = construirLineasCaminoFinal({
    slugSeleccion: slug,
    nombreSeleccion,
    grupoNombre,
    filaClasificacion: filaSeleccion,
    clasificacionCompleta,
    r32,
    elim,
    locale,
    t,
  });

  return (
    <section aria-labelledby="camino-final-titulo" className="tarjeta-mundial p-5 md:p-6">
      <h2 id="camino-final-titulo" className="text-lg font-bold text-white">
        {t("camino.titulo")}
      </h2>
      <ol className="mt-6 space-y-4">
        {lineas.map((linea, i) => (
          <li key={`${i}-${linea.texto}`} className="flex flex-col gap-1">
            {linea.fase ? (
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mundial-cyan/90">
                {linea.fase}
              </span>
            ) : null}
            <span className="text-sm font-light leading-relaxed text-slate-200">{linea.texto}</span>
            {i < lineas.length - 1 ? (
              <span className="text-center text-slate-600" aria-hidden>
                ↓
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

function numHistorial(
  a: number | null | undefined,
  b: number | null | undefined,
): number | null {
  const x = a ?? b;
  if (x == null || Number.isNaN(Number(x))) return null;
  return Number(x);
}

function textoUltimoMundial(stats: HistorialMundialStatsCaja): string | null {
  const u = (stats.ultimo_resultado || stats.ultima_participacion || "").trim();
  return u || null;
}

/** True si hay al menos un dato numérico o de texto para mostrar en ficha. */
export function tieneFilasHistorialMundial(stats: HistorialMundialStatsCaja | null | undefined): boolean {
  if (!stats || typeof stats !== "object") return false;
  const participaciones = numHistorial(stats.participaciones_mundial, stats.participaciones);
  const titulos = numHistorial(stats.titulos_mundial, stats.titulos);
  const subcampeonatos = numHistorial(stats.subcampeonatos_mundial, stats.subcampeonatos);
  const semifinales = numHistorial(stats.semifinales_mundial, stats.semifinales);
  const ultimo = textoUltimoMundial(stats);
  const mejor = (stats.mejor_resultado || "").trim();
  return (
    participaciones != null ||
    titulos != null ||
    subcampeonatos != null ||
    semifinales != null ||
    Boolean(ultimo) ||
    Boolean(mejor)
  );
}

export function HistorialMundialStatsBlock({
  stats,
  t,
}: {
  stats: HistorialMundialStatsCaja;
  t: TDetalle;
}) {
  const filas: Array<{ k: string; v: string }> = [];
  const participaciones = numHistorial(stats.participaciones_mundial, stats.participaciones);
  const titulos = numHistorial(stats.titulos_mundial, stats.titulos);
  const subcampeonatos = numHistorial(stats.subcampeonatos_mundial, stats.subcampeonatos);
  const semifinales = numHistorial(stats.semifinales_mundial, stats.semifinales);

  if (participaciones != null)
    filas.push({ k: t("historial_stats.participaciones"), v: String(participaciones) });
  if (titulos != null) filas.push({ k: t("historial_stats.titulos"), v: String(titulos) });
  if (subcampeonatos != null)
    filas.push({ k: t("historial_stats.subcampeonatos"), v: String(subcampeonatos) });
  if (semifinales != null)
    filas.push({ k: t("historial_stats.semifinales"), v: String(semifinales) });
  if (stats.mejor_resultado)
    filas.push({ k: t("historial_stats.mejor_resultado"), v: String(stats.mejor_resultado) });
  const ultimo = textoUltimoMundial(stats);
  if (ultimo) {
    const label =
      stats.ultimo_resultado && stats.ultimo_resultado.trim()
        ? t("historial_stats.ultimo_resultado")
        : t("historial_stats.ultima_participacion");
    filas.push({ k: label, v: ultimo });
  }

  if (!filas.length) return null;

  return (
    <section aria-labelledby="historial-stats-titulo" className="tarjeta-mundial p-5 md:p-6">
      <h2 id="historial-stats-titulo" className="text-lg font-bold text-white">
        {t("historial_stats.titulo")}
      </h2>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        {filas.map((row) => (
          <div key={row.k} className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
            <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-500">{row.k}</dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-100">{row.v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function subtituloUltimoExterno(
  it: UltimoPartidoExterno,
  locale: string,
  t: TDetalle,
): string | undefined {
  const parts: string[] = [];
  const iso = (it.fecha_hora_iso || "").trim();
  if (iso.length >= 12) {
    parts.push(formatearFechaNumericaEspana(iso, locale));
    const h = formatearHora(iso, locale);
    if (h && h !== "—") parts.push(h);
  } else if ((it.fecha || "").trim()) {
    const d = it.fecha.trim().slice(0, 10);
    parts.push(formatearFechaNumericaEspana(`${d}T12:00:00Z`, locale));
  }
  if (it.es_amistoso) {
    parts.push(t("ultimos_resultados.tipo_amistoso"));
  } else {
    const name = (it.liga_nombre || it.competicion || "").trim();
    parts.push(name || t("ultimos_resultados.tipo_competicion"));
    const rd = (it.liga_ronda || "").trim();
    if (rd && !/friendly/i.test(rd)) {
      parts.push(rd);
    }
  }
  const out = parts.filter(Boolean).join(" · ");
  return out || undefined;
}

export type LineaUltimoResultado = { texto: string; sub?: string };

const MAX_ULTIMOS = 5;

/** Misma lógica que la ficha de selección: API-Football externos o, si no hay, partidos finalizados del torneo. */
export function lineasUltimosResultados({
  itemsExternos,
  partidosTorneoFinalizados,
  nombreSeleccion,
  slug,
  locale,
  t,
}: {
  itemsExternos: UltimoPartidoExterno[];
  partidosTorneoFinalizados: PartidoLista[];
  nombreSeleccion: string;
  slug: string;
  locale: string;
  t: TDetalle;
}): LineaUltimoResultado[] {
  const lineas: LineaUltimoResultado[] = [];
  const ext = itemsExternos.slice(0, MAX_ULTIMOS);

  if (ext.length) {
    for (const it of ext) {
      lineas.push({
        texto: t("ultimos_resultados.linea_score", {
          seleccion: nombreSeleccion,
          gf: it.goles_a_favor,
          gc: it.goles_contra,
          rival: it.rival_nombre || "—",
        }),
        sub: subtituloUltimoExterno(it, locale, t),
      });
    }
  } else {
    const ordenados = [...partidosTorneoFinalizados].sort((a, b) => {
      const fa = a.fecha_hora_espana ? new Date(a.fecha_hora_espana).getTime() : 0;
      const fb = b.fecha_hora_espana ? new Date(b.fecha_hora_espana).getTime() : 0;
      return fb - fa;
    });
    for (const p of ordenados.slice(0, MAX_ULTIMOS)) {
      const esLocal = p.seleccion_local_slug === slug;
      const gl = esLocal ? p.goles_local : p.goles_visitante;
      const gv = esLocal ? p.goles_visitante : p.goles_local;
      const rival = esLocal ? p.seleccion_visitante_nombre : p.seleccion_local_nombre;
      if (gl == null || gv == null) continue;
      const fecha = p.fecha_hora_espana
        ? formatearFechaNumericaEspana(p.fecha_hora_espana, locale)
        : "";
      lineas.push({
        texto: t("ultimos_resultados.linea_score", {
          seleccion: nombreSeleccion,
          gf: gl,
          gc: gv,
          rival,
        }),
        sub: fecha
          ? `${fecha} · ${t("ultimos_resultados.solo_torneo")}`
          : t("ultimos_resultados.solo_torneo"),
      });
    }
  }

  return lineas;
}

function normRivalUltimo(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/g, " ");
}

function diaPartidoExterno(it: UltimoPartidoExterno): string {
  const iso = (it.fecha_hora_iso || "").trim();
  if (iso.length >= 10) return iso.slice(0, 10);
  return (it.fecha || "").trim().slice(0, 10);
}

function huellaDiaMarcadorRival(
  dia: string,
  gf: number,
  gc: number,
  rival: string,
): string {
  return `${dia}|${gf}|${gc}|${normRivalUltimo(rival)}`;
}

/**
 * Ficha de **partido**: mezcla partidos finalizados del torneo (mundial en BD) con
 * últimos externos (API-Football), ordenados por fecha, y toma los 5 más recientes.
 * Si un externo coincide en día + marcador + rival con un partido del torneo, se omite
 * el externo (gana la ficha del torneo / `solo_torneo`).
 */
export function lineasUltimosResultadosFichaPartido({
  itemsExternos,
  partidosTorneoFinalizados,
  nombreSeleccion,
  slug,
  locale,
  t,
}: {
  itemsExternos: UltimoPartidoExterno[];
  partidosTorneoFinalizados: PartidoLista[];
  nombreSeleccion: string;
  slug: string;
  locale: string;
  t: TDetalle;
}): LineaUltimoResultado[] {
  type Cand = { ts: number; dedupe: string; linea: LineaUltimoResultado };
  const huellasTorneo = new Set<string>();

  for (const p of partidosTorneoFinalizados) {
    const esLocal = p.seleccion_local_slug === slug;
    const gl = esLocal ? p.goles_local : p.goles_visitante;
    const gv = esLocal ? p.goles_visitante : p.goles_local;
    const rival = esLocal ? p.seleccion_visitante_nombre : p.seleccion_local_nombre;
    if (gl == null || gv == null) continue;
    const dia = p.fecha_hora_espana ? p.fecha_hora_espana.slice(0, 10) : "";
    if (dia) huellasTorneo.add(huellaDiaMarcadorRival(dia, gl, gv, rival));
  }

  const candidatos: Cand[] = [];

  for (const p of partidosTorneoFinalizados) {
    const esLocal = p.seleccion_local_slug === slug;
    const gl = esLocal ? p.goles_local : p.goles_visitante;
    const gv = esLocal ? p.goles_visitante : p.goles_local;
    const rival = esLocal ? p.seleccion_visitante_nombre : p.seleccion_local_nombre;
    if (gl == null || gv == null) continue;
    const ts = p.fecha_hora_espana ? new Date(p.fecha_hora_espana).getTime() : 0;
    const fecha = p.fecha_hora_espana
      ? formatearFechaNumericaEspana(p.fecha_hora_espana, locale)
      : "";
    candidatos.push({
      ts,
      dedupe: `torneo:${p.id}`,
      linea: {
        texto: t("ultimos_resultados.linea_score", {
          seleccion: nombreSeleccion,
          gf: gl,
          gc: gv,
          rival,
        }),
        sub: fecha
          ? `${fecha} · ${t("ultimos_resultados.solo_torneo")}`
          : t("ultimos_resultados.solo_torneo"),
      },
    });
  }

  for (const it of itemsExternos) {
    const dia = diaPartidoExterno(it);
    const huellaExt = huellaDiaMarcadorRival(
      dia,
      it.goles_a_favor,
      it.goles_contra,
      it.rival_nombre || "",
    );
    if (dia && huellasTorneo.has(huellaExt)) continue;

    const iso = (it.fecha_hora_iso || "").trim();
    const ts =
      iso.length >= 12
        ? new Date(iso).getTime()
        : dia
          ? new Date(`${dia}T12:00:00Z`).getTime()
          : 0;
    const dedupe =
      it.fixture_id != null ? `ext:${it.fixture_id}` : `ext:${huellaExt}`;
    candidatos.push({
      ts,
      dedupe,
      linea: {
        texto: t("ultimos_resultados.linea_score", {
          seleccion: nombreSeleccion,
          gf: it.goles_a_favor,
          gc: it.goles_contra,
          rival: it.rival_nombre || "—",
        }),
        sub: subtituloUltimoExterno(it, locale, t),
      },
    });
  }

  candidatos.sort((a, b) => b.ts - a.ts);

  const vistos = new Set<string>();
  const salida: LineaUltimoResultado[] = [];
  for (const c of candidatos) {
    if (vistos.has(c.dedupe)) continue;
    vistos.add(c.dedupe);
    salida.push(c.linea);
    if (salida.length >= MAX_ULTIMOS) break;
  }
  return salida;
}

/** Lista compacta (p. ej. columna «Información rápida» en ficha de partido). */
export function ListaUltimosResultadosCompacta({
  lineas,
}: {
  lineas: LineaUltimoResultado[];
}) {
  return (
    <ul className="mt-2 space-y-2">
      {lineas.map((ln, i) => (
        <li
          key={`${i}-${ln.texto.slice(0, 24)}`}
          className="flex flex-col border-b border-white/5 pb-2 last:border-0 last:pb-0"
        >
          <span className="text-xs font-medium leading-snug text-slate-200">{ln.texto}</span>
          {ln.sub ? (
            <span className="mt-0.5 text-[10px] font-light leading-snug text-slate-500">
              {ln.sub}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function UltimosResultadosBlock({
  itemsExternos,
  partidosTorneoFinalizados,
  nombreSeleccion,
  slug,
  locale,
  t,
}: {
  itemsExternos: UltimoPartidoExterno[];
  partidosTorneoFinalizados: PartidoLista[];
  nombreSeleccion: string;
  slug: string;
  locale: string;
  t: TDetalle;
}) {
  const lineas = lineasUltimosResultados({
    itemsExternos,
    partidosTorneoFinalizados,
    nombreSeleccion,
    slug,
    locale,
    t,
  });

  if (!lineas.length) {
    return (
      <section aria-labelledby="ultimos-res-titulo" className="tarjeta-mundial p-5 md:p-6">
        <h2 id="ultimos-res-titulo" className="text-lg font-bold text-white">
          {t("ultimos_resultados.titulo")}
        </h2>
        <p className="mt-3 text-sm font-light text-slate-500">{t("ultimos_resultados.vacio")}</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="ultimos-res-titulo" className="tarjeta-mundial p-5 md:p-6">
      <h2 id="ultimos-res-titulo" className="text-lg font-bold text-white">
        {t("ultimos_resultados.titulo")}
      </h2>
      <div className="mt-4">
        <ListaUltimosResultadosCompacta lineas={lineas} />
      </div>
    </section>
  );
}

function pickGoleador(jugadores: JugadorSeleccion[]): JugadorSeleccion | null {
  let best: JugadorSeleccion | null = null;
  let g = -1;
  for (const j of jugadores) {
    const tg = j.torneo_goles ?? 0;
    if (tg > g) {
      g = tg;
      best = j;
    }
  }
  return g > 0 ? best : null;
}

function pickEdadExtrema(
  jugadores: JugadorSeleccion[],
  modo: "max" | "min",
): JugadorSeleccion | null {
  const con = jugadores.filter((j) => j.edad != null) as Array<JugadorSeleccion & { edad: number }>;
  if (!con.length) return null;
  return con.reduce((acc, j) => {
    if (!acc) return j;
    if (modo === "max") return j.edad > acc.edad ? j : acc;
    return j.edad < acc.edad ? j : acc;
  }, con[0]!);
}

function pickCapitan(jugadores: JugadorSeleccion[]): JugadorSeleccion | null {
  return jugadores.find((j) => j.es_capitan) ?? null;
}

function pickMasCaps(jugadores: JugadorSeleccion[]): JugadorSeleccion | null {
  let best: JugadorSeleccion | null = null;
  let c = -1;
  for (const j of jugadores) {
    const caps = j.caps;
    if (caps != null && caps > c) {
      c = caps;
      best = j;
    }
  }
  return c >= 0 ? best : null;
}

function CeldaJugadorDestacado({
  jugador,
  slugSeleccion,
  extra,
}: {
  jugador: JugadorSeleccion;
  slugSeleccion: string;
  extra?: string;
}) {
  const avatar = jugador.foto_url ? (
    // eslint-disable-next-line @next/next/no-img-element -- URLs CDN API-Sports
    <img
      src={jugador.foto_url}
      alt=""
      width={44}
      height={44}
      loading="lazy"
      className="h-11 w-11 shrink-0 rounded-full border border-white/10 object-cover"
    />
  ) : (
    <div
      className="h-11 w-11 shrink-0 rounded-full border border-white/10 bg-white/5"
      aria-hidden
    />
  );

  const extraNodo = extra ? (
    <span className="ml-2 whitespace-nowrap text-xs text-slate-400">{extra}</span>
  ) : null;

  if (jugador.id != null) {
    return (
      <Link
        href={`/selecciones/${slugSeleccion}/jugadores/${jugador.id}`}
        className="group flex max-w-full items-center gap-3 transition hover:opacity-95"
      >
        {avatar}
        <div className="min-w-0 text-right">
          <span className="text-sm font-semibold text-white group-hover:text-mundial-cyan">
            {jugador.nombre}
          </span>
          {extraNodo}
        </div>
      </Link>
    );
  }

  return (
    <div className="flex max-w-full items-center gap-3">
      {avatar}
      <div className="min-w-0 text-right">
        <span className="text-sm font-semibold text-white">{jugador.nombre}</span>
        {extraNodo}
      </div>
    </div>
  );
}

export function JugadoresDestacadosBlock({
  jugadores,
  slugSeleccion,
  t,
}: {
  jugadores: JugadorSeleccion[];
  slugSeleccion: string;
  t: TDetalle;
}) {
  const goleador = pickGoleador(jugadores);
  const veterano = pickEdadExtrema(jugadores, "max");
  const joven = pickEdadExtrema(jugadores, "min");
  const capitan = pickCapitan(jugadores);
  const caps = pickMasCaps(jugadores);

  const filas: Array<{ label: string; jugador: JugadorSeleccion; extra?: string }> = [];
  if (goleador)
    filas.push({
      label: t("destacados.goleador"),
      jugador: goleador,
      extra: `${goleador.torneo_goles ?? 0} ${t("destacados.goles_torneo")}`,
    });
  if (veterano)
    filas.push({
      label: t("destacados.veterano"),
      jugador: veterano,
      extra: `${veterano.edad} ${t("destacados.anios")}`,
    });
  if (joven && joven.id !== veterano?.id)
    filas.push({
      label: t("destacados.joven"),
      jugador: joven,
      extra: `${joven.edad} ${t("destacados.anios")}`,
    });
  if (capitan)
    filas.push({
      label: t("destacados.capitan"),
      jugador: capitan,
    });
  if (caps)
    filas.push({
      label: t("destacados.mas_caps"),
      jugador: caps,
      extra: `${caps.caps} ${t("destacados.internacionalidades")}`,
    });

  if (!filas.length) return null;

  return (
    <section aria-labelledby="destacados-titulo" className="tarjeta-mundial p-5 md:p-6">
      <h2 id="destacados-titulo" className="text-lg font-bold text-white">
        {t("destacados.titulo")}
      </h2>
      <ul className="mt-4 space-y-3">
        {filas.map((f) => (
          <li
            key={f.label}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-3 last:border-0"
          >
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">{f.label}</span>
            <CeldaJugadorDestacado
              jugador={f.jugador}
              slugSeleccion={slugSeleccion}
              extra={f.extra}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SituacionGrupoBlock({
  filasClasificacion,
  partidosGrupo,
  slug,
  tClas,
}: {
  filasClasificacion: ClasificacionFila[];
  partidosGrupo: PartidoLista[];
  slug: string;
  tClas: (key: string, values?: Record<string, string | number>) => string;
}) {
  const fila = filasClasificacion.find((f) => f.seleccion_slug === slug);
  const parrafos = textoSituacionGrupo(filasClasificacion, partidosGrupo, tClas);
  const intro =
    fila && filasClasificacion.length
      ? tClas("situacion.intro_ficha_seleccion", {
          nombre: fila.seleccion_nombre,
          pos: fila.posicion,
          grupo: fila.grupo_nombre,
        })
      : null;

  if (!intro && !parrafos.length) return null;

  return (
    <section aria-labelledby="situacion-grupo-titulo" className="tarjeta-mundial p-5 md:p-6">
      <h2 id="situacion-grupo-titulo" className="text-lg font-bold text-white">
        {tClas("situacion.titulo_ficha")}
      </h2>
      <div className="mt-4 space-y-3 text-sm font-light leading-relaxed text-slate-300">
        {intro ? <p>{intro}</p> : null}
        {parrafos.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </section>
  );
}

export function EstadisticasTorneoSeleccionBlock({
  stats,
  t,
}: {
  stats: EstadisticasTorneoSeleccionApi;
  t: TDetalle;
}) {
  if (!stats) return null;

  return (
    <section aria-labelledby="stats-torneo-titulo" className="tarjeta-mundial p-5 md:p-6">
      <h2 id="stats-torneo-titulo" className="text-lg font-bold text-white">
        {t("stats_torneo.titulo")}
      </h2>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
          <dt className="text-[10px] uppercase tracking-wider text-slate-500">{t("stats_torneo.goles")}</dt>
          <dd className="mt-1 text-xl font-bold tabular-nums text-white">{stats.goles}</dd>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
          <dt className="text-[10px] uppercase tracking-wider text-slate-500">
            {t("stats_torneo.asistencias")}
          </dt>
          <dd className="mt-1 text-xl font-bold tabular-nums text-white">{stats.asistencias}</dd>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
          <dt className="text-[10px] uppercase tracking-wider text-slate-500">{t("stats_torneo.tarjetas")}</dt>
          <dd className="mt-1 text-xl font-bold tabular-nums text-white">{stats.tarjetas_total}</dd>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
          <dt className="text-[10px] uppercase tracking-wider text-slate-500">
            {t("stats_torneo.posesion_media")}
          </dt>
          <dd className="mt-1 text-xl font-bold tabular-nums text-white">
            {stats.posesion_media_pct != null ? `${stats.posesion_media_pct}%` : "—"}
          </dd>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
          <dt className="text-[10px] uppercase tracking-wider text-slate-500">{t("stats_torneo.tiros")}</dt>
          <dd className="mt-1 text-xl font-bold tabular-nums text-white">{stats.tiros_total}</dd>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
          <dt className="text-[10px] uppercase tracking-wider text-slate-500">
            {t("stats_torneo.partidos_jugados")}
          </dt>
          <dd className="mt-1 text-xl font-bold tabular-nums text-white">{stats.partidos_jugados}</dd>
        </div>
      </dl>
    </section>
  );
}

function perdioSeleccion(partido: PartidoLista, slug: string): boolean {
  if (partido.estado !== "finalizado") return false;
  const gl = partido.goles_local ?? 0;
  const gv = partido.goles_visitante ?? 0;
  if (gl === gv) return false;
  const esLocal = partido.seleccion_local_slug === slug;
  if (esLocal) return gl < gv;
  return gv < gl;
}

export function EliminatoriasSeleccionBlock({
  partidos,
  slug,
  locale,
  t,
}: {
  partidos: PartidoLista[];
  slug: string;
  locale: string;
  t: TDetalle;
}) {
  void locale;
  const elim = partidos
    .filter((p) => p.fase !== "grupos")
    .sort((a, b) => a.numero_partido - b.numero_partido);

  if (!elim.length) {
    return (
      <section aria-labelledby="elim-titulo" className="tarjeta-mundial p-5 md:p-6">
        <h2 id="elim-titulo" className="text-lg font-bold text-white">
          {t("eliminatorias.titulo")}
        </h2>
        <p className="mt-3 text-sm font-light text-slate-500">{t("eliminatorias.sin_partidos")}</p>
      </section>
    );
  }

  const pendientes = elim.filter(
    (p) => p.estado === "programado" || p.estado === "en_directo" || p.estado === "aplazado",
  );
  const finalizados = elim.filter((p) => p.estado === "finalizado");
  const ultimo = finalizados[finalizados.length - 1];
  let estadoExtra: string | null = null;
  if (!pendientes.length && ultimo) {
    const n = ultimo.numero_partido;
    const gano = !perdioSeleccion(ultimo, slug);
    if (n === 104 && gano) estadoExtra = t("eliminatorias.campeon");
    else if (n === 104 && !gano) estadoExtra = t("eliminatorias.subcampeon");
    else if (!gano) estadoExtra = t("eliminatorias.eliminado");
  } else if (pendientes.length) {
    estadoExtra = t("eliminatorias.en_competicion");
  }

  return (
    <section aria-labelledby="elim-titulo" className="tarjeta-mundial p-5 md:p-6">
      <h2 id="elim-titulo" className="text-lg font-bold text-white">
        {t("eliminatorias.titulo")}
      </h2>
      {estadoExtra ? (
        <p className="mt-2 text-sm font-medium text-mundial-cyan">{estadoExtra}</p>
      ) : null}
      <ul className="mt-4 space-y-3">
        {elim.map((p) => {
          const esLocal = p.seleccion_local_slug === slug;
          const rival = esLocal ? p.seleccion_visitante_nombre : p.seleccion_local_nombre;
          const gl = esLocal ? p.goles_local : p.goles_visitante;
          const gv = esLocal ? p.goles_visitante : p.goles_local;
          const fecha = p.fecha_hora_espana
            ? formatearFechaNumericaEspana(p.fecha_hora_espana, locale)
            : "";
          const marcador =
            gl != null && gv != null ? `${gl}–${gv}` : t("eliminatorias.marcador_pendiente");
          return (
            <li
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 py-2 text-sm last:border-0"
            >
              <div>
                <span className="font-mono text-xs text-slate-500">M{p.numero_partido}</span>
                <span className="ml-2 text-slate-400">{p.fase_etiqueta}</span>
                {fecha ? <span className="ml-2 text-xs text-slate-600">{fecha}</span> : null}
              </div>
              <div className="text-right">
                <span className="text-slate-200">{t("eliminatorias.vs_rival", { rival })}</span>
                <span className="ml-2 font-semibold tabular-nums text-white">{marcador}</span>
                <Link
                  href={`/partidos/${p.numero_partido}`}
                  className="ml-3 text-xs text-mundial-cyan hover:text-mundial-acento"
                >
                  {t("eliminatorias.ver")}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

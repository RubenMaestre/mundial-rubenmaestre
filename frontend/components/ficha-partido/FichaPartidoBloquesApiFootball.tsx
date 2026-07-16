"use client";

import { useCallback, useEffect, useState } from "react";

import { obtenerPartidoPorNumeroFresh, type JugadorSeleccion, type PartidoDetalle } from "@/lib/api";
import BanderaSeleccionRectangular from "@/components/ui/BanderaSeleccionRectangular";
import {
  API_FOOTBALL_STAT_I18N_KEY,
  estadisticasFilasConHuecos,
  eventosTimelineFiltrados,
  lineaEventoTimeline,
  lineupsLocalVisitante,
  type BloqueLineup,
  type EtiquetasEventoTimeline,
} from "@/lib/apiFootballSnapshotUi";
import { intervaloRefrescoPartidoDetalle } from "@/lib/refrescoDatosvivo";

type Etiquetas = {
  timelineTitulo: string;
  timelinePartidoSinComenzar: string;
  timelineSinEventos: string;
  plantillasTitulo: string;
  plantillaConvocatoria: string;
  statsTitulo: string;
  statsColLocal: string;
  statsColVisitante: string;
  statsColMetrica: string;
  titulares: string;
  suplentes: string;
  sistema: string;
  jugadoresTitulo: string;
  tablaJugador: string;
  tablaRating: string;
  min: string;
  eventos: EtiquetasEventoTimeline;
  /** Clave i18n → texto (p. ej. `stat_ball_possession`) */
  statEtiquetas: Record<string, string>;
};

type Props = {
  partidoInicial: PartidoDetalle;
  numeroPartido: number;
  locale: string;
  jugadoresLocal: JugadorSeleccion[];
  jugadoresVisitante: JugadorSeleccion[];
  etiquetas: Etiquetas;
};

function listaEventos(payload: unknown): Array<Record<string, unknown>> {
  if (!payload || typeof payload !== "object") return [];
  const r = (payload as { response?: unknown }).response;
  return Array.isArray(r) ? (r as Array<Record<string, unknown>>) : [];
}

function listaLineups(payload: unknown): BloqueLineup[] {
  if (!payload || typeof payload !== "object") return [];
  const r = (payload as { response?: unknown }).response;
  return Array.isArray(r) ? (r as BloqueLineup[]) : [];
}

function listaStats(payload: unknown): BloqueLineup[] {
  if (!payload || typeof payload !== "object") return [];
  const r = (payload as { response?: unknown }).response;
  return Array.isArray(r) ? (r as BloqueLineup[]) : [];
}

function listaJugadoresEquipos(payload: unknown): Array<Record<string, unknown>> {
  if (!payload || typeof payload !== "object") return [];
  const r = (payload as { response?: unknown }).response;
  return Array.isArray(r) ? (r as Array<Record<string, unknown>>) : [];
}

function etiquetaStat(tipoApi: string, statEtiquetas: Record<string, string>): string {
  const k = API_FOOTBALL_STAT_I18N_KEY[tipoApi];
  if (k && statEtiquetas[k]) return statEtiquetas[k];
  return tipoApi;
}

function lineupBloqueTieneOnce(b: BloqueLineup | null): boolean {
  if (!b) return false;
  const xi = (b.startXI as unknown[]) ?? [];
  const su = (b.substitutes as unknown[]) ?? [];
  return (Array.isArray(xi) && xi.length > 0) || (Array.isArray(su) && su.length > 0);
}

function ColumnaPlantillaApi({
  bloque,
  nombreSeleccion,
  codigoIso,
  banderaApi,
  etiquetas,
}: {
  bloque: BloqueLineup;
  nombreSeleccion: string;
  codigoIso: string;
  banderaApi: string;
  etiquetas: Etiquetas;
}) {
  const formation = typeof bloque.formation === "string" ? bloque.formation : "";
  const startXI = (bloque.startXI as Array<{ player?: Record<string, unknown> }>) ?? [];
  const subs = (bloque.substitutes as Array<{ player?: Record<string, unknown> }>) ?? [];

  return (
    <div className="flex min-h-0 flex-col rounded-lg border border-white/10 bg-white/[0.02] p-4">
      <div className="mb-3 flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-center sm:text-left">
        <BanderaSeleccionRectangular
          codigoIso={codigoIso}
          banderaApi={banderaApi}
          nombre={nombreSeleccion}
          tamano="md"
        />
        <span className="text-sm font-semibold text-white">{nombreSeleccion}</span>
      </div>
      {formation ? (
        <p className="mb-3 text-center text-xs text-slate-500 sm:text-left">
          {etiquetas.sistema}: <span className="text-slate-300">{formation}</span>
        </p>
      ) : null}
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {etiquetas.titulares}
      </p>
      <ul className="mt-2 flex-1 space-y-1 text-xs text-slate-300">
        {startXI.map((s, j) => {
          const p = s.player as { name?: string; number?: unknown } | undefined;
          const n = p?.number != null ? String(p.number) : "—";
          return (
            <li key={j} className="flex gap-2">
              <span className="w-6 shrink-0 font-mono tabular-nums text-slate-500">{n}</span>
              <span className="min-w-0 leading-snug">{p?.name ?? "—"}</span>
            </li>
          );
        })}
      </ul>
      {subs.length > 0 ? (
        <>
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {etiquetas.suplentes}
          </p>
          <ul className="mt-2 space-y-1 text-xs text-slate-400">
            {subs.map((s, j) => {
              const p = s.player as { name?: string; number?: unknown } | undefined;
              const n = p?.number != null ? String(p.number) : "—";
              return (
                <li key={j} className="flex gap-2">
                  <span className="w-6 shrink-0 font-mono tabular-nums text-slate-500">{n}</span>
                  <span className="min-w-0 leading-snug">{p?.name ?? "—"}</span>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </div>
  );
}

function ColumnaConvocatoria({
  jugadores,
  nombreSeleccion,
  codigoIso,
  banderaApi,
  etiquetas,
  locale,
}: {
  jugadores: JugadorSeleccion[];
  nombreSeleccion: string;
  codigoIso: string;
  banderaApi: string;
  etiquetas: Etiquetas;
  locale: string;
}) {
  const collator = locale === "es" ? "es" : "en";
  const sorted = [...jugadores].sort((a, b) => {
    const da = a.dorsal ?? 999;
    const db = b.dorsal ?? 999;
    if (da !== db) return da - db;
    return a.nombre.localeCompare(b.nombre, collator);
  });

  return (
    <div className="flex min-h-0 flex-col rounded-lg border border-white/10 bg-white/[0.02] p-4">
      <div className="mb-3 flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-center sm:text-left">
        <BanderaSeleccionRectangular
          codigoIso={codigoIso}
          banderaApi={banderaApi}
          nombre={nombreSeleccion}
          tamano="md"
        />
        <span className="text-sm font-semibold text-white">{nombreSeleccion}</span>
      </div>
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {etiquetas.plantillaConvocatoria}
      </p>
      <ul className="flex-1 space-y-1 text-xs text-slate-300">
        {sorted.map((j) => (
          <li key={j.id} className="flex min-w-0 gap-2">
            <span className="w-6 shrink-0 font-mono tabular-nums text-slate-500">
              {j.dorsal != null ? j.dorsal : "—"}
            </span>
            <span className="min-w-0 flex-1 truncate leading-snug">{j.nombre}</span>
            <span className="max-w-[4.5rem] shrink-0 truncate text-right text-[10px] uppercase text-slate-500">
              {j.posicion}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ColumnaPlantillaEquipo({
  bloqueApi,
  jugadoresDb,
  nombreSeleccion,
  codigoIso,
  banderaApi,
  etiquetas,
  locale,
}: {
  bloqueApi: BloqueLineup | null;
  jugadoresDb: JugadorSeleccion[];
  nombreSeleccion: string;
  codigoIso: string;
  banderaApi: string;
  etiquetas: Etiquetas;
  locale: string;
}) {
  if (bloqueApi && lineupBloqueTieneOnce(bloqueApi)) {
    return (
      <ColumnaPlantillaApi
        bloque={bloqueApi}
        nombreSeleccion={nombreSeleccion}
        codigoIso={codigoIso}
        banderaApi={banderaApi}
        etiquetas={etiquetas}
      />
    );
  }
  if (jugadoresDb.length > 0) {
    return (
      <ColumnaConvocatoria
        jugadores={jugadoresDb}
        nombreSeleccion={nombreSeleccion}
        codigoIso={codigoIso}
        banderaApi={banderaApi}
        etiquetas={etiquetas}
        locale={locale}
      />
    );
  }
  return (
    <div className="flex min-h-[120px] flex-col rounded-lg border border-white/10 bg-white/[0.02] p-4">
      <div className="mb-3 flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-center sm:text-left">
        <BanderaSeleccionRectangular
          codigoIso={codigoIso}
          banderaApi={banderaApi}
          nombre={nombreSeleccion}
          tamano="md"
        />
        <span className="text-sm font-semibold text-white">{nombreSeleccion}</span>
      </div>
    </div>
  );
}

export default function FichaPartidoBloquesApiFootball({
  partidoInicial,
  numeroPartido,
  locale,
  jugadoresLocal,
  jugadoresVisitante,
  etiquetas,
}: Props) {
  const [partido, setPartido] = useState(partidoInicial);

  useEffect(() => {
    setPartido(partidoInicial);
  }, [
    partidoInicial.numero_partido,
    partidoInicial.estado,
    partidoInicial.goles_local,
    partidoInicial.goles_visitante,
    partidoInicial.snapshot_api_football?.fetched_at,
    partidoInicial.api_football_ultima_sync,
  ]);

  const refrescar = useCallback(async () => {
    const p = await obtenerPartidoPorNumeroFresh(numeroPartido);
    if (p) setPartido(p);
  }, [numeroPartido]);

  useEffect(() => {
    const ms = intervaloRefrescoPartidoDetalle(partido);
    if (ms == null) return;
    const id = window.setInterval(() => void refrescar(), ms);
    return () => clearInterval(id);
  }, [partido, refrescar]);

  const snap = partido.snapshot_api_football;

  const eventosRaw = snap ? listaEventos(snap.payload_eventos) : [];
  const eventos = eventosTimelineFiltrados(eventosRaw);

  const lineups = snap ? listaLineups(snap.payload_alineaciones) : [];
  const statsBloques = snap ? listaStats(snap.payload_estadisticas) : [];
  const jugEquipos = snap ? listaJugadoresEquipos(snap.payload_jugadores) : [];

  const idLocal = partido.seleccion_local_api_football_team_id;
  const idVisit = partido.seleccion_visitante_api_football_team_id;
  const { local: lineupLocalRaw, visitante: lineupVisitRaw } = lineupsLocalVisitante(
    lineups,
    idLocal,
    idVisit,
  );
  let lineupLocal = lineupLocalRaw;
  let lineupVisit = lineupVisitRaw;
  if (!lineupLocal && !lineupVisit && lineups.length >= 1) {
    if (lineups.length === 1) lineupLocal = lineups[0] ?? null;
    else {
      lineupLocal = lineups[0] ?? null;
      lineupVisit = lineups[1] ?? null;
    }
  }

  const filasStats = estadisticasFilasConHuecos(statsBloques, idLocal, idVisit, (tipoApi) =>
    etiquetaStat(tipoApi, etiquetas.statEtiquetas),
  );

  const timelineVacioTexto =
    partido.estado === "programado" || partido.estado === "aplazado"
      ? etiquetas.timelinePartidoSinComenzar
      : etiquetas.timelineSinEventos;

  const mostrarTablaJugadoresApi =
    jugadoresLocal.length === 0 &&
    jugadoresVisitante.length === 0 &&
    !lineupBloqueTieneOnce(lineupLocal) &&
    !lineupBloqueTieneOnce(lineupVisit) &&
    jugEquipos.length > 0;

  return (
    <div className="space-y-12 md:space-y-14">
      <section
        id="timeline"
        className="rounded-xl border border-white/10 bg-mundial-fondo/40 px-5 py-6 md:px-6"
      >
        <h2 className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">
          {etiquetas.timelineTitulo}
        </h2>
        {eventos.length === 0 ? (
          <p className="mt-3 text-sm font-light text-slate-400">{timelineVacioTexto}</p>
        ) : (
          <ol className="mt-4 space-y-3 border-l border-white/10 pl-4">
            {eventos.map((ev, i) => (
              <li key={i} className="relative pl-2 text-sm font-light leading-snug text-slate-300">
                <span className="absolute -left-[17px] top-2 h-2 w-2 rounded-full bg-mundial-cyan/80" />
                {lineaEventoTimeline(ev, etiquetas.eventos)}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section
        id="plantillas"
        className="rounded-xl border border-white/10 bg-mundial-fondo/40 px-5 py-6 md:px-6"
      >
        <h2 className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">
          {etiquetas.plantillasTitulo}
        </h2>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <ColumnaPlantillaEquipo
            bloqueApi={lineupLocal}
            jugadoresDb={jugadoresLocal}
            nombreSeleccion={partido.seleccion_local_nombre}
            codigoIso={partido.seleccion_local_codigo_iso}
            banderaApi={partido.seleccion_local_bandera}
            etiquetas={etiquetas}
            locale={locale}
          />
          <ColumnaPlantillaEquipo
            bloqueApi={lineupVisit}
            jugadoresDb={jugadoresVisitante}
            nombreSeleccion={partido.seleccion_visitante_nombre}
            codigoIso={partido.seleccion_visitante_codigo_iso}
            banderaApi={partido.seleccion_visitante_bandera}
            etiquetas={etiquetas}
            locale={locale}
          />
        </div>
        {mostrarTablaJugadoresApi ? (
          <div className="mt-8 space-y-6 border-t border-white/10 pt-8">
            <h3 className="text-sm font-medium text-white">{etiquetas.jugadoresTitulo}</h3>
            <div className="space-y-6">
              {jugEquipos.map((bloque, idx) => {
                const team = bloque.team as { name?: string } | undefined;
                const players = (bloque.players as Array<Record<string, unknown>>) ?? [];
                return (
                  <div key={idx}>
                    <p className="text-xs font-medium text-slate-400">{team?.name ?? `—${idx}`}</p>
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full min-w-[280px] text-left text-xs text-slate-300">
                        <thead>
                          <tr className="border-b border-white/10 text-[10px] uppercase text-slate-500">
                            <th className="py-1 pr-2">{etiquetas.tablaJugador}</th>
                            <th className="py-1 pr-2">{etiquetas.min}</th>
                            <th className="py-1">{etiquetas.tablaRating}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {players.slice(0, 24).map((row, j) => {
                            const pl = row.player as { name?: string } | undefined;
                            const st0 = (row.statistics as Array<Record<string, unknown>>)?.[0];
                            const games = st0?.games as Record<string, unknown> | undefined;
                            const minutos = games?.minutes ?? "—";
                            const rating = games?.rating ?? "—";
                            return (
                              <tr key={j} className="border-b border-white/5">
                                <td className="py-1 pr-2">{pl?.name ?? "—"}</td>
                                <td className="py-1 pr-2 font-mono tabular-nums">{String(minutos)}</td>
                                <td className="py-1 font-mono tabular-nums">{String(rating)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </section>

      <section
        id="stats"
        className="rounded-xl border border-white/10 bg-mundial-fondo/40 px-5 py-6 md:px-6"
      >
        <h2 className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">
          {etiquetas.statsTitulo}
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table
            className="w-full min-w-[320px] text-center text-xs"
            aria-label={etiquetas.statsTitulo}
          >
            <thead>
              <tr className="border-b border-white/10">
                <th className="w-[34%] px-2 pb-3 align-bottom">
                  <div className="flex flex-col items-center gap-2">
                    <BanderaSeleccionRectangular
                      codigoIso={partido.seleccion_local_codigo_iso}
                      banderaApi={partido.seleccion_local_bandera}
                      nombre={partido.seleccion_local_nombre}
                      tamano="md"
                    />
                    <span className="max-w-[10rem] text-[11px] font-semibold leading-tight text-white">
                      {partido.seleccion_local_nombre}
                    </span>
                    <span className="text-[9px] font-medium uppercase tracking-wider text-slate-500">
                      {etiquetas.statsColLocal}
                    </span>
                  </div>
                </th>
                <th className="w-[32%] px-2 pb-3 align-bottom text-[9px] font-medium uppercase tracking-wider text-slate-500">
                  {etiquetas.statsColMetrica}
                </th>
                <th className="w-[34%] px-2 pb-3 align-bottom">
                  <div className="flex flex-col items-center gap-2">
                    <BanderaSeleccionRectangular
                      codigoIso={partido.seleccion_visitante_codigo_iso}
                      banderaApi={partido.seleccion_visitante_bandera}
                      nombre={partido.seleccion_visitante_nombre}
                      tamano="md"
                    />
                    <span className="max-w-[10rem] text-[11px] font-semibold leading-tight text-white">
                      {partido.seleccion_visitante_nombre}
                    </span>
                    <span className="text-[9px] font-medium uppercase tracking-wider text-slate-500">
                      {etiquetas.statsColVisitante}
                    </span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {filasStats.map((row) => (
                <tr key={row.tipoApi} className="border-b border-white/5">
                  <td className="px-2 py-2 font-mono text-[13px] font-medium tabular-nums text-slate-100">
                    {row.valorLocal}
                  </td>
                  <td className="px-2 py-2 text-[11px] font-normal leading-snug text-slate-500">
                    {row.etiqueta}
                  </td>
                  <td className="px-2 py-2 font-mono text-[13px] font-medium tabular-nums text-slate-100">
                    {row.valorVisitante}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

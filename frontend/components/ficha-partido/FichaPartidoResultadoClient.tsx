"use client";

import { Radio } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import BanderaSeleccionRectangular from "@/components/ui/BanderaSeleccionRectangular";
import { Link } from "@/i18n/navigation";
import {
  obtenerPartidoPorNumeroFresh,
  type PartidoDetalle,
} from "@/lib/api";
import {
  resolverPresentacionMarcador,
  sufijoProrrogaMarcador,
} from "@/lib/resultadoPartido";
import {
  estadoVisualDesdeApi,
  extraerMarcadorDesdeCabecera,
  textoMinutoApi,
} from "@/lib/partidoSnapshot";

type GoleadorFila = { jugador: string; minuto: string; jugador_id?: number | null };

type Props = {
  numeroPartido: number;
  partidoInicial: PartidoDetalle;
  locale: string;
  etiquetas: {
    cuentaAtras: string;
    esperandoInicio: string;
    actualizacionAuto: string;
    enDirecto: string;
    final: string;
    minutoPlaceholder: string;
    sinMarcador: string;
    minutoDesdeApi: string;
  };
};

function formatearDuracion(ms: number, locale: string): string {
  if (ms <= 0) return "0:00";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const parts: string[] = [];
  if (d > 0) parts.push(`${d}${locale === "es" ? "d" : "d"}`);
  if (h > 0 || d > 0) parts.push(`${h}h`);
  parts.push(`${m.toString().padStart(2, "0")}′`);
  return parts.join(" ");
}

function badgeEstado(
  clave: "live" | "final" | "default",
  texto: string,
): ReactNode {
  const clases =
    clave === "live"
      ? "border-mundial-verde/40 bg-mundial-verde/10 text-mundial-verde"
      : clave === "final"
        ? "border-amber-300/40 bg-amber-500/[0.12] text-amber-100"
        : "border-white/10 bg-white/[0.04] text-slate-400";
  return (
    <span
      className={`inline-flex items-center justify-center gap-2 rounded-full border px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${clases}`}
    >
      {clave === "live" ? <Radio className="h-3.5 w-3.5" aria-hidden /> : null}
      {texto}
    </span>
  );
}

function BloqueMarcadorEquipos({
  partido,
  golesL,
  golesV,
  sinMarcador,
  etiquetaEstado,
  estadoBadge,
  lineaMinuto,
}: {
  partido: PartidoDetalle;
  golesL: number | null;
  golesV: number | null;
  sinMarcador: string;
  etiquetaEstado: ReactNode;
  estadoBadge: "live" | "final" | "default";
  lineaMinuto: string;
}) {
  const golesLoc = (partido.goles_detalle_local ?? []) as GoleadorFila[];
  const golesVis = (partido.goles_detalle_visitante ?? []) as GoleadorFila[];
  const mostrarGoles =
    (golesLoc.length > 0 || golesVis.length > 0) &&
    (estadoBadge === "live" || estadoBadge === "final");
  const nombreLocal = partido.seleccion_local_nombre?.trim() || "—";
  const nombreVisit = partido.seleccion_visitante_nombre?.trim() || "—";
  const marcadorPres = resolverPresentacionMarcador(partido);
  const tieneMarcador = golesL != null && golesV != null;
  const textoMarcador = tieneMarcador ? marcadorPres.textoCentro : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-2">{etiquetaEstado}</div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-4 md:gap-6">
        <div className="flex min-w-0 flex-col items-end gap-2 text-right">
          <Link
            href={`/selecciones/${partido.seleccion_local_slug}`}
            className="flex flex-col items-end gap-2 rounded-md outline-none ring-mundial-acento/40 transition hover:opacity-90 focus-visible:ring-2"
          >
            <BanderaSeleccionRectangular
              codigoIso={partido.seleccion_local_codigo_iso}
              banderaApi={partido.seleccion_local_bandera}
              nombre={nombreLocal}
              tamano="sm"
            />
            <span className="max-w-full text-sm font-medium leading-snug text-white underline-offset-2 hover:underline md:text-base">
              {nombreLocal}
            </span>
          </Link>
          {mostrarGoles ? (
            <ul className="max-w-full space-y-1 text-[10px] leading-relaxed text-slate-400">
              {golesLoc.map((g, i) => (
                <li key={`l-${i}`}>
                  {g.jugador_id ? (
                    <Link
                      href={`/selecciones/${partido.seleccion_local_slug}/jugadores/${g.jugador_id}`}
                      className="inline-block text-right hover:text-mundial-acento"
                    >
                      <span className="font-medium text-slate-300">{g.jugador}</span>{" "}
                      <span className="tabular-nums text-mundial-cyan/80">{g.minuto}′</span>
                    </Link>
                  ) : (
                    <span className="block text-right">
                      <span className="font-medium text-slate-300">{g.jugador}</span>{" "}
                      <span className="tabular-nums text-mundial-cyan/80">{g.minuto}′</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="flex min-w-[5rem] flex-col items-center justify-center self-center rounded-xl border border-white/10 bg-mundial-fondo/50 px-3 py-3 md:min-w-[6rem] md:px-4 md:py-4">
          {tieneMarcador ? (
            <span className="text-3xl font-bold tabular-nums text-white md:text-4xl">
              {textoMarcador}
            </span>
          ) : (
            <span className="text-sm font-light text-slate-500">{sinMarcador}</span>
          )}
        </div>

        <div className="flex min-w-0 flex-col items-start gap-2 text-left">
          <Link
            href={`/selecciones/${partido.seleccion_visitante_slug}`}
            className="flex flex-col items-start gap-2 rounded-md outline-none ring-mundial-acento/40 transition hover:opacity-90 focus-visible:ring-2"
          >
            <BanderaSeleccionRectangular
              codigoIso={partido.seleccion_visitante_codigo_iso}
              banderaApi={partido.seleccion_visitante_bandera}
              nombre={nombreVisit}
              tamano="sm"
            />
            <span className="max-w-full text-sm font-medium leading-snug text-white underline-offset-2 hover:underline md:text-base">
              {nombreVisit}
            </span>
          </Link>
          {mostrarGoles ? (
            <ul className="max-w-full space-y-1 text-[10px] leading-relaxed text-slate-400">
              {golesVis.map((g, i) => (
                <li key={`v-${i}`}>
                  {g.jugador_id ? (
                    <Link
                      href={`/selecciones/${partido.seleccion_visitante_slug}/jugadores/${g.jugador_id}`}
                      className="inline-block hover:text-mundial-acento"
                    >
                      <span className="font-medium text-slate-300">{g.jugador}</span>{" "}
                      <span className="tabular-nums text-mundial-cyan/80">{g.minuto}′</span>
                    </Link>
                  ) : (
                    <span>
                      <span className="font-medium text-slate-300">{g.jugador}</span>{" "}
                      <span className="tabular-nums text-mundial-cyan/80">{g.minuto}′</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      {lineaMinuto ? (
        <p className="text-center text-xs font-light text-slate-500">{lineaMinuto}</p>
      ) : null}
    </div>
  );
}

export default function FichaPartidoResultadoClient({
  numeroPartido,
  partidoInicial,
  locale,
  etiquetas,
}: Props) {
  const [partido, setPartido] = useState(partidoInicial);
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    setPartido(partidoInicial);
  }, [
    partidoInicial.estado,
    partidoInicial.goles_local,
    partidoInicial.goles_visitante,
    partidoInicial.api_football_ultima_sync,
    partidoInicial.snapshot_api_football?.fetched_at,
    partidoInicial.numero_partido,
  ]);

  useEffect(() => {
    if (partido.estado !== "programado" || !partido.fecha_hora_espana) return;
    const t0 = new Date(partido.fecha_hora_espana).getTime();
    if (t0 <= Date.now()) return;
    const id = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [partido.estado, partido.fecha_hora_espana]);

  const refrescar = useCallback(async () => {
    const p = await obtenerPartidoPorNumeroFresh(numeroPartido);
    if (p) setPartido(p);
  }, [numeroPartido]);

  useEffect(() => {
    if (partido.estado === "aplazado" || partido.estado === "finalizado") return;
    const kick = partido.fecha_hora_espana
      ? new Date(partido.fecha_hora_espana).getTime()
      : null;
    const ventanaDesde =
      kick != null ? kick - 25 * 60 * 1000 : Number.POSITIVE_INFINITY;
    const debe =
      partido.estado === "en_directo" ||
      (partido.estado === "programado" &&
        kick != null &&
        Date.now() >= ventanaDesde);
    if (!debe) return;
    void refrescar();
    const ms = partido.estado === "en_directo" ? 15_000 : 25_000;
    const id = window.setInterval(() => void refrescar(), ms);
    return () => window.clearInterval(id);
  }, [partido.estado, partido.fecha_hora_espana, refrescar]);

  const marcadorApi = useMemo(
    () =>
      extraerMarcadorDesdeCabecera(
        partido.snapshot_api_football?.payload_cabecera,
        partido.seleccion_local_api_football_team_id,
        partido.seleccion_visitante_api_football_team_id,
      ),
    [
      partido.snapshot_api_football?.payload_cabecera,
      partido.seleccion_local_api_football_team_id,
      partido.seleccion_visitante_api_football_team_id,
    ],
  );

  const visualApi = estadoVisualDesdeApi(marcadorApi);
  const finalizado =
    partido.estado === "finalizado" || visualApi === "final";
  const enDirecto =
    partido.estado === "en_directo" ||
    (visualApi === "live" && !finalizado);
  const programado =
    partido.estado === "programado" && !finalizado && !enDirecto;
  const aplazado = partido.estado === "aplazado";

  const golesL =
    marcadorApi?.goles_local != null ? marcadorApi.goles_local : partido.goles_local;
  const golesV =
    marcadorApi?.goles_visitante != null
      ? marcadorApi.goles_visitante
      : partido.goles_visitante;
  const tieneMarcador = golesL != null && golesV != null;
  const lineaMinuto =
    enDirecto && marcadorApi
      ? `${etiquetas.minutoDesdeApi} ${textoMinutoApi(marcadorApi, locale).trim()}`.trim()
      : finalizado
        ? ""
        : etiquetas.minutoPlaceholder;

  let cuerpo: ReactNode = null;

  if (programado && partido.fecha_hora_espana) {
    const t0 = new Date(partido.fecha_hora_espana).getTime();
    const restante = t0 - ahora;
    if (restante > 0) {
      cuerpo = (
        <div className="text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">
            {etiquetas.cuentaAtras}
          </p>
          <p className="mt-3 font-mono text-3xl font-light tabular-nums text-mundial-cyan md:text-4xl">
            {formatearDuracion(restante, locale)}
          </p>
        </div>
      );
    } else {
      cuerpo = (
        <div className="space-y-3 text-center">
          <p className="text-sm font-medium text-slate-200">{etiquetas.esperandoInicio}</p>
          <p className="text-xs font-light leading-relaxed text-slate-500">
            {etiquetas.actualizacionAuto}
          </p>
          <p className="text-xs text-slate-600">{partido.estado_etiqueta}</p>
        </div>
      );
    }
  } else if (enDirecto) {
    cuerpo = (
      <BloqueMarcadorEquipos
        partido={partido}
        golesL={golesL}
        golesV={golesV}
        sinMarcador={etiquetas.sinMarcador}
        etiquetaEstado={badgeEstado("live", etiquetas.enDirecto)}
        estadoBadge="live"
        lineaMinuto={lineaMinuto}
      />
    );
  } else if (finalizado && tieneMarcador) {
    cuerpo = (
      <BloqueMarcadorEquipos
        partido={partido}
        golesL={golesL}
        golesV={golesV}
        sinMarcador={etiquetas.sinMarcador}
        etiquetaEstado={badgeEstado("final", etiquetas.final)}
        estadoBadge="final"
        lineaMinuto={lineaMinuto}
      />
    );
  } else if (finalizado) {
    cuerpo = (
      <div className="space-y-4 text-center">
        {badgeEstado("final", etiquetas.final)}
        <p className="text-sm text-slate-400">{partido.estado_etiqueta}</p>
      </div>
    );
  } else if (aplazado) {
    cuerpo = (
      <div className="text-center text-sm text-amber-200/90">{partido.estado_etiqueta}</div>
    );
  } else {
    cuerpo = (
      <div className="text-center text-sm text-slate-400">{partido.estado_etiqueta}</div>
    );
  }

  return (
    <div className="rounded-xl border border-white/10 bg-mundial-fondo/40 px-4 py-8 md:px-8 md:py-10">
      {cuerpo}
    </div>
  );
}

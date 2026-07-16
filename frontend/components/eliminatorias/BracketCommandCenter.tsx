"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";

import BanderaSeleccionCircular from "@/components/ui/BanderaSeleccionCircular";
import { Link } from "@/i18n/navigation";
import {
  type ClasificacionFila,
  type EsquemaElimPartidoApi,
  type EsquemaR32PartidoApi,
  type SeleccionLista,
  obtenerClasificacion,
  obtenerEsquemasBracketMundial,
  obtenerSelecciones,
} from "@/lib/api";
import {
  caminoVictoriasDesdePartidos,
  construyeMapaSiguienteGanador,
  partidosR32DondeApareceSeleccion,
} from "@/lib/bracketCamino";

/** Contexto compartido para pintar tarjetas del cuadro (árbol anidado). */
type BracketPartidoCtx = {
  porNumR32: Map<number, EsquemaR32PartidoApi>;
  porNumElim: Map<number, EsquemaElimPartidoApi>;
  resaltados: Set<number>;
  porSlug: Map<string, SeleccionLista>;
  esHome: boolean;
  etiquetaVs: string;
  etiquetaHueco: string;
  /** Cabeceras de columna (16VOS, OCTAVOS, …). */
  etiquetaColR32: string;
  etiquetaColR16: string;
  etiquetaColCuartos: string;
  etiquetaColSemis: string;
};

/**
 * Topología del cuadro (matchstick):
 * - Izquierda: M73–M77, M81–M84 → M97, M99 → M101 (Francia ∨ España)
 * - Derecha:   M76,M78–M80, M85–M88 → M98, M100 → M102 (Brasil ∨ Argentina)
 * - Final: M104 = W101 ∨ W102
 */
/** viewBox ancho en X; trazos horizontales del conector. */
const BRACKET_PATH_VB_W = 28;

function construirPathBracket(pares: number): string {
  const x1 = Math.round(BRACKET_PATH_VB_W * 0.58);
  const x2 = BRACKET_PATH_VB_W;
  let d = "";
  for (let k = 0; k < pares; k++) {
    const b = k * 100;
    const yT = b + 25;
    const yM = b + 50;
    const yB = b + 75;
    d += `M0,${yT} L${x1},${yT} L${x1},${yM} L${x2},${yM} M0,${yB} L${x1},${yB} L${x1},${yM} `;
  }
  return d.trim();
}

/** Dos cuartos (arriba/abajo) → una sola salida hacia semifinal (coord. viewBox 0–100). */
function construirPathFusionCuartos(invertido: boolean): string {
  const xSpine = 55;
  const xOut = 100;
  const yTop = 25;
  const yMid = 50;
  const yBot = 75;
  if (!invertido) {
    return `M0,${yTop} L${xSpine},${yTop} L${xSpine},${yMid} L${xOut},${yMid} M0,${yBot} L${xSpine},${yBot} L${xSpine},${yMid}`;
  }
  return `M${xOut},${yTop} L${xSpine},${yTop} L${xSpine},${yMid} L0,${yMid} M${xOut},${yBot} L${xSpine},${yBot} L${xSpine},${yMid}`;
}

/** Línea horizontal corta desde el borde de la tarjeta de cuartos. */
function BracketGutterSalidaCuarto({ invertido = false }: { invertido?: boolean }) {
  return (
    <div className="flex h-full w-3 shrink-0 items-center md:w-4" aria-hidden>
      <svg
        viewBox="0 0 12 2"
        preserveAspectRatio="none"
        className={`h-px w-full text-home-cyan/40 ${invertido ? "scale-x-[-1]" : ""}`}
      >
        <line
          x1="0"
          y1="1"
          x2="12"
          y2="1"
          stroke="currentColor"
          strokeWidth="1.55"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

/**
 * Cuartos → semifinal: dos filas (misma altura que las bandas) + fusión en columna estrecha.
 * Las entradas coinciden con el centro vertical de cada tarjeta M97/M99/M98/M100.
 */
function BracketGutterFusionCuartos({
  invertido = false,
  className,
}: {
  invertido?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative w-3 shrink-0 md:w-4 ${className ?? "self-stretch"}`}
      aria-hidden
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="h-full w-full text-home-cyan/40"
      >
        <path
          d={construirPathFusionCuartos(invertido)}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.55"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

function BracketGutter({
  pares,
  invertido = false,
  className,
}: {
  pares: 1 | 2 | 4;
  invertido?: boolean;
  /** Si se pasa (p. ej. altura fija + self-center), el rail no se estira a toda la columna (útil semis→final sin tocar 3.º/4.º). */
  className?: string;
}) {
  const H = pares * 100;
  const d = construirPathBracket(pares);
  return (
    <div
      className={`relative w-5 shrink-0 md:w-8 ${className ?? "self-stretch"}`}
      aria-hidden
    >
      <svg
        viewBox={`0 0 ${BRACKET_PATH_VB_W} ${H}`}
        preserveAspectRatio="none"
        className={`h-full w-full text-home-cyan/40 ${invertido ? "scale-x-[-1]" : ""}`}
      >
        <path
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.55"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

/** Semifinal → final: segmento recto corto. */
function BracketGutterRecto({
  invertido = false,
  className,
}: {
  invertido?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`flex shrink-0 items-center ${className ?? "self-center"}`}
      aria-hidden
    >
      <svg
        viewBox="0 0 20 2"
        preserveAspectRatio="none"
        className={`h-px w-3 text-home-cyan/40 md:w-5 ${invertido ? "scale-x-[-1]" : ""}`}
      >
        <line
          x1="0"
          y1="1"
          x2="20"
          y2="1"
          stroke="currentColor"
          strokeWidth="1.55"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

function EtiquetaFaseColumna() {
  /** Reserva altura; las fases se muestran una sola vez en ``CabeceraFasesBracket``. */
  return <div className="mb-1 min-h-[0.875rem] w-full shrink-0" aria-hidden />;
}

function CabeceraFasesBracket({
  esHome,
  etiquetaR32,
  etiquetaR16,
  etiquetaCuartos,
  etiquetaSemis,
  etiquetaFinal,
}: {
  esHome: boolean;
  etiquetaR32: string;
  etiquetaR16: string;
  etiquetaCuartos: string;
  etiquetaSemis: string;
  etiquetaFinal: string;
}) {
  const base = esHome
    ? "mb-2 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-center text-[7px] font-bold uppercase leading-tight tracking-[0.12em] text-home-cyan/85 md:gap-x-2 md:text-[8px] md:tracking-[0.14em]"
    : "mb-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center text-[8px] font-bold uppercase tracking-[0.14em] text-mundial-cyan/85 md:text-[9px]";
  const sep = esHome ? "font-normal text-white/25" : "font-normal text-white/30";
  const finalCls = esHome ? "text-home-cyan" : "text-mundial-cyan";
  return (
    <p
      className={base}
      aria-label={`${etiquetaR32}, ${etiquetaR16}, ${etiquetaCuartos}, ${etiquetaSemis}, ${etiquetaFinal}`}
    >
      <span>{etiquetaR32}</span>
      <span className={sep} aria-hidden>
        ·
      </span>
      <span>{etiquetaR16}</span>
      <span className={sep} aria-hidden>
        ·
      </span>
      <span>{etiquetaCuartos}</span>
      <span className={sep} aria-hidden>
        ·
      </span>
      <span>{etiquetaSemis}</span>
      <span className={`px-1.5 ${sep}`} aria-hidden>
        —
      </span>
      <span className={finalCls}>{etiquetaFinal}</span>
    </p>
  );
}

function mapaPorNumeroR32(rows: EsquemaR32PartidoApi[]) {
  const m = new Map<number, EsquemaR32PartidoApi>();
  for (const r of rows) m.set(r.numero_partido, r);
  return m;
}

function mapaPorNumeroElim(rows: EsquemaElimPartidoApi[]) {
  const m = new Map<number, EsquemaElimPartidoApi>();
  for (const r of rows) m.set(r.numero_partido, r);
  return m;
}

const SLUG_CLASIFICADO_PENDIENTE = "clasificado-pendiente";

/** Equipo visible en tarjeta: calendario BD > esquema FIFA > hueco/slot. */
function slugEquipoBracket(
  esquema: string | null,
  calendario: string | null | undefined,
  huecoEsquema: boolean,
): { slug: string | null; hueco: boolean } {
  if (calendario && calendario !== SLUG_CLASIFICADO_PENDIENTE) {
    return { slug: calendario, hueco: false };
  }
  if (esquema && esquema !== SLUG_CLASIFICADO_PENDIENTE) {
    return { slug: esquema, hueco: false };
  }
  return { slug: null, hueco: huecoEsquema };
}

export type BracketCommandCenterProps = {
  /** Compatibilidad: la página de eliminatorias lo pasa; no es obligatorio. */
  locale?: string;
  /** `home`: bloque compacto en la portada con auto-refresh. */
  variant?: "page" | "home";
  /** Segundos entre recargas de esquema + clasificación (solo `variant="home"`). 0 = no polling. */
  autoRefreshSeconds?: number;
  /** En portada ocultamos el selector masivo de equipos. */
  mostrarSelector?: boolean;
  /** Resaltado inicial (p. ej. `espana`) cuando `mostrarSelector` es false. */
  slugResaltadoDefecto?: string | null;
};

export default function BracketCommandCenter({
  locale: _locale,
  variant = "page",
  autoRefreshSeconds = 0,
  mostrarSelector = true,
  slugResaltadoDefecto = null,
}: BracketCommandCenterProps) {
  void _locale;
  const t = useTranslations("Eliminatorias.bracketCommand");
  const tHome = useTranslations("Home.secciones.bracketEliminatorias");
  const esHome = variant === "home";
  const slugInicialAplicado = useRef(false);
  const montado = useRef(true);

  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState(false);
  const [r32, setR32] = useState<EsquemaR32PartidoApi[]>([]);
  const [elim, setElim] = useState<EsquemaElimPartidoApi[]>([]);
  const [clasificacion, setClasificacion] = useState<ClasificacionFila[] | null>(null);
  const [selecciones, setSelecciones] = useState<SeleccionLista[]>([]);
  const [slugSeleccionado, setSlugSeleccionado] = useState<string | null>(null);
  const [ultimaSync, setUltimaSync] = useState<Date | null>(null);

  const cargarDatos = useCallback(
    async (esPrimeraCarga: boolean) => {
      if (esPrimeraCarga) {
        setCargando(true);
        setError(false);
      } else {
        setRefrescando(true);
      }
      try {
        const [bracket, clas, sels] = await Promise.all([
          obtenerEsquemasBracketMundial(),
          obtenerClasificacion(),
          obtenerSelecciones(),
        ]);
        if (!montado.current) return;
        if (!bracket) {
          setError(true);
          setR32([]);
          setElim([]);
        } else {
          setError(false);
          setR32(bracket.r32);
          setElim(bracket.elim);
        }
        setClasificacion(clas ?? null);
        setSelecciones(sels ?? []);
        setUltimaSync(new Date());
      } finally {
        if (!montado.current) return;
        if (esPrimeraCarga) setCargando(false);
        setRefrescando(false);
      }
    },
    [],
  );

  useEffect(() => {
    montado.current = true;
    void cargarDatos(true);
    const ms = esHome && autoRefreshSeconds > 0 ? autoRefreshSeconds * 1000 : 0;
    const id =
      ms > 0 ? window.setInterval(() => void cargarDatos(false), ms) : null;
    return () => {
      montado.current = false;
      if (id !== null) window.clearInterval(id);
    };
  }, [cargarDatos, esHome, autoRefreshSeconds]);

  useEffect(() => {
    if (slugInicialAplicado.current) return;
    if (!mostrarSelector && slugResaltadoDefecto && selecciones.length > 0) {
      const existe = selecciones.some((s) => s.slug === slugResaltadoDefecto);
      if (existe) {
        setSlugSeleccionado(slugResaltadoDefecto);
        slugInicialAplicado.current = true;
      }
    }
  }, [mostrarSelector, slugResaltadoDefecto, selecciones]);

  const porNumR32 = useMemo(() => mapaPorNumeroR32(r32), [r32]);
  const porNumElim = useMemo(() => mapaPorNumeroElim(elim), [elim]);

  const mapaSiguiente = useMemo(
    () => construyeMapaSiguienteGanador(elim),
    [elim],
  );

  const resaltados = useMemo(() => {
    if (!slugSeleccionado || !r32.length || !elim.length) return new Set<number>();
    const inicios = partidosR32DondeApareceSeleccion(r32, clasificacion, slugSeleccionado);
    if (inicios.length === 0) return new Set<number>();
    return caminoVictoriasDesdePartidos(inicios, mapaSiguiente);
  }, [slugSeleccionado, r32, clasificacion, mapaSiguiente]);

  const porSlug = useMemo(() => {
    const m = new Map<string, SeleccionLista>();
    for (const s of selecciones) m.set(s.slug, s);
    return m;
  }, [selecciones]);

  const seleccionesOrdenadas = useMemo(
    () => [...selecciones].filter((s) => s.clasificada).sort((a, b) => a.nombre.localeCompare(b.nombre)),
    [selecciones],
  );

  const contenedorClase = esHome
    ? "modulo-hud overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] p-3 md:p-4"
    : "tarjeta-mundial border border-white/10 p-4 md:p-6";

  if (cargando) {
    return (
      <div
        className={`${esHome ? "modulo-hud border border-white/10 p-6" : "tarjeta-mundial border border-white/10 p-8"} text-center text-sm text-slate-400`}
      >
        {t("cargando")}
      </div>
    );
  }

  if (error || r32.length === 0) {
    return (
      <div
        className={
          esHome
            ? "modulo-hud border border-amber-500/25 bg-amber-500/5 p-4 text-sm text-amber-200/90"
            : "tarjeta-mundial border border-amber-500/20 bg-amber-500/5 p-6 text-sm text-amber-200/90"
        }
      >
        {t("error")}
      </div>
    );
  }

  const ctxBracket: BracketPartidoCtx = {
    porNumR32,
    porNumElim,
    resaltados,
    porSlug,
    esHome,
    etiquetaVs: t("vs"),
    etiquetaHueco: t("hueco"),
    etiquetaColR32: t("columnas.r32"),
    etiquetaColR16: t("columnas.r16"),
    etiquetaColCuartos: t("columnas.cuartos"),
    etiquetaColSemis: t("columnas.semis"),
  };

  return (
    <div className={`${contenedorClase} relative`}>
      {refrescando ? (
        <div
          className="pointer-events-none absolute right-2 top-2 h-2 w-2 animate-pulse rounded-full bg-home-cyan/80"
          title={tHome("sincronizando")}
          aria-hidden
        />
      ) : null}
      <div className="mb-2 flex flex-col gap-1">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-home-cyan/80 md:text-xs">
            {esHome ? tHome("etiqueta") : t("etiqueta")}
          </p>
          <h2
            className={`mt-1 font-semibold tracking-tight text-white ${esHome ? "text-base md:text-lg" : "text-lg md:text-xl"}`}
          >
            {esHome ? tHome("titulo") : t("titulo")}
          </h2>
        </div>
      </div>

      {esHome && ultimaSync ? (
        <p className="mb-2 text-[10px] text-slate-600">
          {tHome("ultima_actualizacion", {
            hora: ultimaSync.toLocaleTimeString(undefined, {
              hour: "2-digit",
              minute: "2-digit",
            }),
          })}
        </p>
      ) : null}

      <CabeceraFasesBracket
        esHome={esHome}
        etiquetaR32={t("columnas.r32")}
        etiquetaR16={t("columnas.r16")}
        etiquetaCuartos={t("columnas.cuartos")}
        etiquetaSemis={t("columnas.semis")}
        etiquetaFinal={t("centro_final")}
      />

      {mostrarSelector ? (
        <div className="my-4 border-t border-white/10 pt-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            {t("selector_titulo")}
          </p>
          <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => setSlugSeleccionado(null)}
              className={`rounded-full border px-2.5 py-1 text-xs transition ${
                slugSeleccionado === null
                  ? "border-mundial-acento/60 bg-mundial-acento/20 text-white"
                  : "border-white/15 text-slate-400 hover:border-white/25 hover:text-slate-200"
              }`}
            >
              {t("limpiar")}
            </button>
            {seleccionesOrdenadas.map((s) => {
              const activo = slugSeleccionado === s.slug;
              return (
                <button
                  key={s.slug}
                  type="button"
                  onClick={() => setSlugSeleccionado(activo ? null : s.slug)}
                  className={`flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-xs transition ${
                    activo
                      ? "border-mundial-acento/70 bg-mundial-acento/15 text-white shadow-[0_0_16px_rgba(34,211,238,0.12)]"
                      : "border-white/10 text-slate-300 hover:border-white/20"
                  }`}
                >
                  <BanderaSeleccionCircular
                    codigoIso={s.codigo_iso}
                    banderaApi={s.bandera}
                    nombre={s.nombre}
                    tamano="sm"
                  />
                  <span className="max-w-[120px] truncate font-medium">{s.nombre}</span>
                </button>
              );
            })}
          </div>
          {slugSeleccionado && resaltados.size === 0 ? (
            <p className="mt-2 text-xs text-amber-200/80">{t("sin_camino")}</p>
          ) : null}
        </div>
      ) : null}

      <div className="overflow-x-auto pb-2 [-webkit-overflow-scrolling:touch]">
        <div className="mx-auto flex w-max min-w-0 flex-col items-center">
          <div
            className={`flex min-w-0 items-stretch justify-center ${esHome ? "min-w-[920px] md:min-w-[1040px]" : "min-w-[1000px] md:min-w-[1120px]"}`}
          >
            <div className="flex min-w-0 flex-1 justify-end">
              <ArbolMitadIzquierda ctx={ctxBracket} />
            </div>

            <BracketGutterRecto />

            <div
              className={`flex min-h-0 shrink-0 flex-col items-center justify-center border-white/15 px-1.5 md:border-x md:px-2 ${esHome ? "w-[120px] self-stretch md:w-[128px]" : "w-[124px] md:w-[132px]"}`}
            >
              <p
                className={`mb-1.5 w-full shrink-0 text-center font-bold uppercase tracking-[0.08em] ${esHome ? "text-base leading-tight text-home-cyan md:text-lg" : "text-lg leading-tight text-mundial-cyan md:text-2xl"}`}
              >
                {t("centro_final")}
              </p>
              {porNumElim.get(104) ? (
                <div className="w-[104px] shrink-0 md:w-[112px]">
                  <TarjetaCruceBracket
                    numero={104}
                    resaltado={resaltados.has(104)}
                    compacto={esHome}
                    esR32={false}
                    espejo={false}
                    filaElim={porNumElim.get(104)!}
                    porSlug={porSlug}
                    etiquetaVs={t("vs")}
                    etiquetaHueco={t("hueco")}
                  />
                </div>
              ) : null}
            </div>

            <BracketGutterRecto invertido />

            <div className="flex min-w-0 flex-1 justify-start">
              <ArbolMitadDerecha ctx={ctxBracket} />
            </div>
          </div>

          {porNumElim.get(103) ? (
            <div className={`mt-3 w-[104px] border-t border-white/10 pt-2 md:w-[112px] ${esHome ? "mt-2 pt-1.5" : ""}`}>
              <p
                className={`mb-1 text-center font-semibold uppercase tracking-[0.15em] text-slate-500 ${esHome ? "text-[7px]" : "text-[8px]"}`}
              >
                {t("centro_tercer")}
              </p>
              <TarjetaCruceBracket
                numero={103}
                resaltado={resaltados.has(103)}
                compacto={esHome}
                esR32={false}
                espejo={false}
                filaElim={porNumElim.get(103)!}
                porSlug={porSlug}
                etiquetaVs={t("vs")}
                etiquetaHueco={t("hueco")}
              />
            </div>
          ) : null}
        </div>
      </div>

      {esHome ? (
        <footer className="mt-3 border-t border-white/5 pt-2.5">
          <Link
            href="/eliminatorias"
            className="text-[10px] font-medium uppercase tracking-wider text-home-cyan hover:text-mundial-acento"
          >
            {tHome("enlace_completo")} →
          </Link>
        </footer>
      ) : null}
    </div>
  );
}

/** Círculo vacío (hueco T / mejor tercero); misma talla que `BanderaSeleccionCircular` sm (h-8). */
function circuloHuecoTerceroBracket() {
  return (
    <span
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-500/60 bg-white/[0.04]"
      aria-hidden
    />
  );
}

/** Círculo neutro para slots Wn / P1: sin selección resuelta. */
function circuloSlotPendienteBracket() {
  return (
    <span
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/14 bg-white/[0.04]"
      aria-hidden
    />
  );
}

function filaEquipoBracket(
  espejo: boolean,
  compacto: boolean,
  children: ReactNode,
) {
  const h = compacto ? "min-h-[1.875rem]" : "min-h-[2.125rem]";
  if (espejo) {
    return (
      <div
        className={`flex max-w-full flex-row-reverse items-center justify-end gap-1.5 ${h}`}
      >
        {children}
      </div>
    );
  }
  return (
    <div className={`flex w-full min-w-0 items-center gap-1.5 ${h}`}>{children}</div>
  );
}

function TarjetaCruceBracket({
  numero,
  resaltado,
  compacto,
  esR32,
  espejo = false,
  filaR32,
  filaElim,
  porSlug,
  etiquetaVs,
  etiquetaHueco,
}: {
  numero: number;
  resaltado: boolean;
  compacto?: boolean;
  esR32: boolean;
  espejo?: boolean;
  filaR32?: EsquemaR32PartidoApi;
  filaElim?: EsquemaElimPartidoApi;
  porSlug: Map<string, SeleccionLista>;
  etiquetaVs: string;
  etiquetaHueco: string;
}) {
  const slotL = esR32 ? filaR32!.slot_local : filaElim!.slot_local;
  const slotV = esR32 ? filaR32!.slot_visitante : filaElim!.slot_visitante;
  const localRes = esR32
    ? slugEquipoBracket(
        filaR32!.seleccion_local_slug,
        filaR32!.calendario_seleccion_local_slug,
        filaR32!.hueco_tercero_local,
      )
    : slugEquipoBracket(
        filaElim!.seleccion_local_slug,
        filaElim!.calendario_seleccion_local_slug,
        false,
      );
  const visRes = esR32
    ? slugEquipoBracket(
        filaR32!.seleccion_visitante_slug,
        filaR32!.calendario_seleccion_visitante_slug,
        filaR32!.hueco_tercero_visitante,
      )
    : slugEquipoBracket(
        filaElim!.seleccion_visitante_slug,
        filaElim!.calendario_seleccion_visitante_slug,
        false,
      );
  const local = localRes.slug;
  const vis = visRes.slug;
  const huecoL = localRes.hueco;
  const huecoV = visRes.hueco;

  const linea = (slug: string | null, hueco: boolean, slot: string) => {
    if (slug) {
      const s = porSlug.get(slug);
      if (s) {
        return filaEquipoBracket(
          espejo,
          !!compacto,
          <>
            <BanderaSeleccionCircular
              codigoIso={s.codigo_iso}
              banderaApi={s.bandera}
              nombre={s.nombre}
              tamano="sm"
            />
            <span
              className={`min-w-0 flex-1 truncate font-medium text-slate-100 ${compacto ? "text-[10px]" : "text-[11px]"}`}
            >
              {s.nombre}
            </span>
          </>,
        );
      }
      return filaEquipoBracket(
        espejo,
        !!compacto,
        <>
          {circuloSlotPendienteBracket()}
          <span className="min-w-0 flex-1 truncate text-slate-400">{slug}</span>
        </>,
      );
    }
    if (hueco) {
      return filaEquipoBracket(
        espejo,
        !!compacto,
        <>
          {circuloHuecoTerceroBracket()}
          <span
            className={`min-w-0 flex-1 truncate text-slate-500 ${compacto ? "text-[10px]" : "text-[11px]"}`}
          >
            {etiquetaHueco}
          </span>
        </>,
      );
    }
    return filaEquipoBracket(
      espejo,
      !!compacto,
      <>
        {circuloSlotPendienteBracket()}
        <span
          className={`min-w-0 flex-1 truncate font-mono tracking-tight text-slate-500 ${compacto ? "text-[8px]" : "text-[9px]"}`}
          title={slot}
        >
          {slot}
        </span>
      </>,
    );
  };

  const borde = resaltado
    ? "border-mundial-acento/55 bg-mundial-acento/[0.07] shadow-[0_0_20px_rgba(34,211,238,0.15)]"
    : "border-white/10 bg-white/[0.02]";

  const pad = compacto ? "p-1.5" : "p-2";
  const txt = compacto ? "text-[10px]" : "text-[11px]";
  const mLbl = compacto ? "text-[9px] mb-1" : "text-[10px] mb-1.5";
  const alinearBloque = espejo ? "items-end text-right" : "";
  const cardMinH = compacto ? "min-h-[6.5rem]" : "min-h-[7.75rem]";

  return (
    <Link
      href={`/partidos/${numero}`}
      className={`flex min-h-0 w-full min-w-0 flex-col rounded-lg border ${pad} transition hover:border-white/25 ${borde} ${alinearBloque} ${cardMinH}`}
    >
      <p
        className={`shrink-0 ${mLbl} font-semibold uppercase tracking-wider text-mundial-cyan/70 ${espejo ? "text-right" : ""}`}
      >
        M{numero}
      </p>
      <div
        className={`flex min-h-0 flex-1 flex-col justify-center gap-1 ${txt} leading-tight ${espejo ? "items-stretch" : ""}`}
      >
        {linea(local, huecoL, slotL)}
        <p
          className={`flex shrink-0 items-center justify-center uppercase text-slate-600 ${compacto ? "min-h-[0.75rem] text-[8px]" : "min-h-[0.875rem] text-[9px]"}`}
        >
          {etiquetaVs}
        </p>
        {linea(vis, huecoV, slotV)}
      </div>
    </Link>
  );
}

function TarjetaBracketPorNumero({
  numero,
  espejo,
  ctx,
}: {
  numero: number;
  espejo: boolean;
  ctx: BracketPartidoCtx;
}) {
  const esR32 = numero <= 88;
  const fila = esR32 ? ctx.porNumR32.get(numero) : ctx.porNumElim.get(numero);
  if (!fila) return null;
  return (
    <div className="w-[104px] shrink-0 md:w-[112px]">
      <TarjetaCruceBracket
        numero={numero}
        resaltado={ctx.resaltados.has(numero)}
        compacto={ctx.esHome}
        esR32={esR32}
        espejo={espejo}
        filaR32={esR32 ? (fila as EsquemaR32PartidoApi) : undefined}
        filaElim={!esR32 ? (fila as EsquemaElimPartidoApi) : undefined}
        porSlug={ctx.porSlug}
        etiquetaVs={ctx.etiquetaVs}
        etiquetaHueco={ctx.etiquetaHueco}
      />
    </div>
  );
}

function ModuloR32R16({
  r32,
  r16,
  lado,
  ctx,
}: {
  r32: [number, number];
  r16: number;
  lado: "izq" | "der";
  ctx: BracketPartidoCtx;
}) {
  const esp = lado === "der";
  const stack = (
    <div className="flex min-h-0 w-[104px] shrink-0 flex-col md:w-[112px]">
      <EtiquetaFaseColumna />
      <div className="flex min-h-0 flex-1 flex-col justify-between gap-1.5">
        <TarjetaBracketPorNumero numero={r32[0]} espejo={esp} ctx={ctx} />
        <TarjetaBracketPorNumero numero={r32[1]} espejo={esp} ctx={ctx} />
      </div>
    </div>
  );
  const r16Card = (
    <div className="flex min-h-0 w-[104px] shrink-0 flex-col md:w-[112px]">
      <EtiquetaFaseColumna />
      <div className="flex min-h-0 flex-1 items-center">
        <TarjetaBracketPorNumero numero={r16} espejo={esp} ctx={ctx} />
      </div>
    </div>
  );
  const gutter = <BracketGutter pares={1} invertido={lado === "der"} />;
  if (lado === "izq") {
    return (
      <div className="flex min-h-0 min-w-0 flex-row items-stretch">
        {stack}
        {gutter}
        {r16Card}
      </div>
    );
  }
  return (
    <div className="flex min-h-0 min-w-0 flex-row items-stretch">
      {r16Card}
      {gutter}
      {stack}
    </div>
  );
}

type ModuloR16Def = { r32: [number, number]; r16: number };

function BandaCuadroMitad({
  modulosR16,
  cuartos,
  lado,
  ctx,
}: {
  modulosR16: ModuloR16Def[];
  cuartos: number;
  lado: "izq" | "der";
  ctx: BracketPartidoCtx;
}) {
  const espejo = lado === "der";
  const stack = (
    <div className="flex min-h-0 min-w-0 flex-col gap-2">
      {modulosR16.map((m) => (
        <ModuloR32R16
          key={m.r16}
          r32={m.r32}
          r16={m.r16}
          lado={lado}
          ctx={ctx}
        />
      ))}
    </div>
  );
  const cuartosCard = (
    <div className="flex min-h-0 min-w-0 flex-col self-stretch">
      <EtiquetaFaseColumna />
      <div className="flex min-h-0 w-full flex-1 items-center justify-center">
        <TarjetaBracketPorNumero numero={cuartos} espejo={espejo} ctx={ctx} />
      </div>
    </div>
  );
  const gutter = <BracketGutter pares={1} invertido={espejo} />;
  if (lado === "izq") {
    return (
      <div className="flex min-h-0 min-w-0 flex-row items-stretch">
        {stack}
        {gutter}
        {cuartosCard}
      </div>
    );
  }
  return (
    <div className="flex min-h-0 min-w-0 flex-row items-stretch">
      {cuartosCard}
      {gutter}
      {stack}
    </div>
  );
}

/** Dos tramos horizontales cortos (uno por banda), alineados con cada tarjeta de cuartos. */
function ColumnaEnlacesCuartos({ invertido = false }: { invertido?: boolean }) {
  return (
    <div className="flex w-3 shrink-0 flex-col gap-2 self-stretch md:w-4">
      <div className="flex min-h-0 flex-1 items-center">
        <BracketGutterSalidaCuarto invertido={invertido} />
      </div>
      <div className="flex min-h-0 flex-1 items-center">
        <BracketGutterSalidaCuarto invertido={invertido} />
      </div>
    </div>
  );
}

/** Mitad izquierda → M97, M99 → M101 (Francia ∨ España). */
function ArbolMitadIzquierda({ ctx }: { ctx: BracketPartidoCtx }) {
  return (
    <div className="flex min-h-0 min-w-0 flex-row items-center">
      <div className="flex min-h-0 flex-row items-stretch">
        <div className="flex min-h-0 flex-col gap-2">
          <div className="flex min-h-0 flex-1">
            <BandaCuadroMitad
              modulosR16={[
                { r32: [73, 75], r16: 89 },
                { r32: [74, 77], r16: 90 },
              ]}
              cuartos={97}
              lado="izq"
              ctx={ctx}
            />
          </div>
          <div className="flex min-h-0 flex-1">
            <BandaCuadroMitad
              modulosR16={[
                { r32: [83, 84], r16: 93 },
                { r32: [81, 82], r16: 94 },
              ]}
              cuartos={99}
              lado="izq"
              ctx={ctx}
            />
          </div>
        </div>
        <ColumnaEnlacesCuartos />
        <BracketGutterFusionCuartos />
      </div>
      <div className="flex w-[104px] shrink-0 flex-col justify-center md:w-[112px]">
        <EtiquetaFaseColumna />
        <TarjetaBracketPorNumero numero={101} espejo={false} ctx={ctx} />
      </div>
    </div>
  );
}

/** Mitad derecha → M98, M100 → M102 (Brasil ∨ Argentina). */
function ArbolMitadDerecha({ ctx }: { ctx: BracketPartidoCtx }) {
  return (
    <div className="flex min-h-0 min-w-0 flex-row items-center">
      <div className="flex w-[104px] shrink-0 flex-col justify-center md:w-[112px]">
        <EtiquetaFaseColumna />
        <TarjetaBracketPorNumero numero={102} espejo ctx={ctx} />
      </div>
      <div className="flex min-h-0 flex-row items-stretch">
        <BracketGutterFusionCuartos invertido />
        <ColumnaEnlacesCuartos invertido />
        <div className="flex min-h-0 flex-col gap-2">
          <div className="flex min-h-0 flex-1">
            <BandaCuadroMitad
              modulosR16={[
                { r32: [76, 78], r16: 91 },
                { r32: [79, 80], r16: 92 },
              ]}
              cuartos={98}
              lado="der"
              ctx={ctx}
            />
          </div>
          <div className="flex min-h-0 flex-1">
            <BandaCuadroMitad
              modulosR16={[
                { r32: [86, 88], r16: 95 },
                { r32: [85, 87], r16: 96 },
              ]}
              cuartos={100}
              lado="der"
              ctx={ctx}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

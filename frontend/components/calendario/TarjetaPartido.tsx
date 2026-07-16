import { Radio } from "lucide-react";

import LogoRtveAbierto from "@/components/media/LogoRtveAbierto";
import BanderaSeleccionRectangular from "@/components/ui/BanderaSeleccionRectangular";
import { Link } from "@/i18n/navigation";
import type { PartidoLista } from "@/lib/api";
import { formatearHora } from "@/lib/fechas";
import { esPartidoCalendarioPlaceholder } from "@/lib/partidos";
import { resolverPresentacionMarcador } from "@/lib/resultadoPartido";
import { esVentanaPrevia } from "@/lib/partidoEstadoUi";
import { etiquetaFaseCabeceraDesdePartido } from "@/lib/calendarioTarjetaPartido";

type GoleadorFila = { jugador: string; minuto: string; jugador_id?: number };

export type EtiquetasTarjetaPartido = {
  estadio: string;
  tv: string;
  partidoAbiertoTve: string;
  prefijoPartidoNumerado: string;
  verPartido: string;
  enDirecto: string;
  rtveLogoAlt: string;
  previa: string;
  enJuego: string;
  minuto: string;
  etiquetaProgramado: string;
  etiquetaFinalizado: string;
  /** ``getTranslations("Calendario")`` para cabecera de fase (``tarjeta.*``, ``fases.*``). */
  traducirCalendario: (key: string) => string;
};

type Props = {
  partido: PartidoLista;
  locale: string;
  resaltarEspanaEnCalendario?: boolean;
  etiquetas: EtiquetasTarjetaPartido;
};

function clasesEstadoUi(clave: "previa" | "live" | "final" | "default"): string {
  switch (clave) {
    case "live":
      return "border-mundial-verde/40 bg-mundial-verde/10 text-mundial-verde";
    case "previa":
      return "border-amber-400/35 bg-amber-500/10 text-amber-200/95";
    case "final":
      return "border-amber-300/40 bg-amber-500/[0.12] text-amber-100";
    default:
      return "border-mundial-cyan/35 bg-mundial-cyan/10 text-mundial-cyan/95";
  }
}

function badgeEstado(clave: "previa" | "live" | "final" | "default", texto: string) {
  return (
    <span
      className={`inline-flex items-center justify-center gap-1 rounded-md border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${clasesEstadoUi(clave)}`}
    >
      {clave === "live" ? <Radio className="h-3 w-3 shrink-0" aria-hidden /> : null}
      {texto}
    </span>
  );
}

export default function TarjetaPartido({
  partido,
  locale,
  resaltarEspanaEnCalendario = false,
  etiquetas,
}: Props) {
  const ahora = new Date();
  const hrefPartido = `/partidos/${partido.numero_partido}`;
  const enDirecto = partido.estado === "en_directo";
  const finalizado = partido.estado === "finalizado";
  const programado = partido.estado === "programado";
  const aplazado = partido.estado === "aplazado";
  const tieneMarcador =
    partido.goles_local != null && partido.goles_visitante != null;
  const placeholder = esPartidoCalendarioPlaceholder(partido);
  const sede = partido.sede_nombre?.trim();
  const estadio = partido.estadio_nombre?.trim();
  const imgEstadio = partido.estadio_imagen_principal?.trim();
  const esGrupos = partido.fase === "grupos";
  const hayGrupoEnlace =
    esGrupos && partido.grupo_slug && partido.grupo_nombre?.trim();

  const nombreLocal = partido.seleccion_local_nombre?.trim() || "—";
  const nombreVisit = partido.seleccion_visitante_nombre?.trim() || "—";

  const golesLoc = (partido.goles_detalle_local ?? []) as GoleadorFila[];
  const golesVis = (partido.goles_detalle_visitante ?? []) as GoleadorFila[];
  const mostrarGolesBajoEquipos =
    !placeholder && (enDirecto || finalizado) && (golesLoc.length > 0 || golesVis.length > 0);

  const marcadorPres = resolverPresentacionMarcador(partido);
  const marcadorNumeros =
    enDirecto || finalizado || tieneMarcador ? marcadorPres.textoCentro : null;

  const involucraEspana =
    partido.seleccion_local_slug === "espana" ||
    partido.seleccion_visitante_slug === "espana" ||
    partido.seleccion_local_codigo_iso?.trim().toUpperCase() === "ES" ||
    partido.seleccion_visitante_codigo_iso?.trim().toUpperCase() === "ES";
  const bordeEspanaCalendario =
    resaltarEspanaEnCalendario &&
    involucraEspana &&
    !enDirecto &&
    !placeholder;

  const clasesBordeTarjeta = (() => {
    if (enDirecto) {
      return "border-2 border-mundial-verde/35 sombra-acento-suave";
    }
    return "";
  })();

  const lineaFasePartido = `${etiquetaFaseCabeceraDesdePartido(partido, etiquetas.traducirCalendario)} – ${etiquetas.prefijoPartidoNumerado} #${partido.numero_partido}`;

  const ventanaPrevia = programado && esVentanaPrevia(partido, ahora);

  const hrefSede = partido.sede_slug?.trim()
    ? `/sedes/${partido.sede_slug}`
    : null;

  return (
    <div
      className={`tarjeta-mundial group overflow-hidden p-4 transition hover:-translate-y-0.5 md:p-5 ${
        bordeEspanaCalendario ? "tarjeta-mundial--espana-calendario" : ""
      } ${clasesBordeTarjeta}`}
    >
      {placeholder ? (
        <Link
          href={hrefPartido}
          className="block text-center hover:opacity-95"
        >
          <p className="text-sm font-medium leading-snug text-white md:text-base">
            {partido.notas}
          </p>
        </Link>
      ) : (
        <>
          {/* Cabecera: fase + partido # */}
          <div className="mb-2 text-center">
            <p className="text-[11px] font-semibold uppercase leading-snug tracking-[0.14em] text-slate-300 md:text-xs">
              {lineaFasePartido}
            </p>
            {hayGrupoEnlace ? (
              <p className="mt-1.5">
                <Link
                  href={`/grupos/${partido.grupo_slug}`}
                  className="text-[11px] font-semibold uppercase tracking-[0.12em] text-mundial-cyan/90 underline-offset-2 transition hover:text-mundial-acento hover:underline md:text-xs"
                >
                  {partido.grupo_nombre}
                </Link>
              </p>
            ) : null}
          </div>

          {/* Imagen estadio a ancho de tarjeta */}
          <div className="relative -mx-4 mb-3 aspect-[21/9] min-h-[7.5rem] w-[calc(100%+2rem)] overflow-hidden bg-mundial-fondo md:-mx-5 md:mb-4 md:w-[calc(100%+2.5rem)]">
            {imgEstadio ? (
              // eslint-disable-next-line @next/next/no-img-element -- URLs remotas / media.
              <img
                src={imgEstadio}
                alt={estadio ?? ""}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800/80 to-slate-900/90 text-[10px] font-medium uppercase tracking-wider text-slate-500"
                aria-hidden
              >
                {estadio ?? etiquetas.estadio}
              </div>
            )}
          </div>

          {/* Estadio y sede centrados */}
          <div className="mb-4 space-y-1 text-center text-xs font-normal normal-case tracking-normal text-slate-500">
            {estadio && hrefSede ? (
              <p>
                <Link
                  href={hrefSede}
                  className="text-slate-400 transition hover:text-mundial-cyan"
                >
                  {estadio}
                </Link>
              </p>
            ) : estadio ? (
              <p className="text-slate-400">{estadio}</p>
            ) : null}
            {sede && hrefSede ? (
              <p>
                <Link
                  href={hrefSede}
                  className="text-slate-500 transition hover:text-mundial-cyan/90"
                >
                  {sede}
                </Link>
              </p>
            ) : sede ? (
              <p className="text-slate-500">{sede}</p>
            ) : null}
          </div>

          {/* Equipos + marcador / vs */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 md:gap-5">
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
                <span className="w-full text-sm font-medium leading-snug text-white underline-offset-2 group-hover:underline md:text-base">
                  {nombreLocal}
                </span>
              </Link>
              {mostrarGolesBajoEquipos ? (
                <ul className="max-w-full space-y-1 text-[10px] leading-relaxed text-slate-400">
                  {golesLoc.map((g, i) => (
                    <li key={`l-${i}`}>
                      {g.jugador_id ? (
                        <Link
                          href={`/selecciones/${partido.seleccion_local_slug}/jugadores/${g.jugador_id}`}
                          className="inline-block text-right hover:text-mundial-acento"
                        >
                          <span className="font-medium text-slate-300">{g.jugador}</span>{" "}
                          <span className="tabular-nums text-mundial-cyan/80">
                            {g.minuto}′
                          </span>
                        </Link>
                      ) : (
                        <span className="block text-right">
                          <span className="font-medium text-slate-300">{g.jugador}</span>{" "}
                          <span className="tabular-nums text-mundial-cyan/80">
                            {g.minuto}′
                          </span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <Link
              href={hrefPartido}
              className="flex min-w-[4.5rem] flex-col items-center justify-center self-center rounded-lg border border-white/5 bg-mundial-fondo/50 px-3 py-2 transition hover:border-mundial-acento/30 hover:bg-mundial-fondo/70"
            >
              {marcadorNumeros ? (
                <span className="text-xl font-bold tabular-nums text-white md:text-2xl">
                  {marcadorNumeros}
                </span>
              ) : (
                <span className="text-sm font-light text-slate-500">vs</span>
              )}
            </Link>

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
                <span className="w-full text-sm font-medium leading-snug text-white underline-offset-2 group-hover:underline md:text-base">
                  {nombreVisit}
                </span>
              </Link>
              {mostrarGolesBajoEquipos ? (
                <ul className="max-w-full space-y-1 text-[10px] leading-relaxed text-slate-400">
                  {golesVis.map((g, i) => (
                    <li key={`v-${i}`}>
                      {g.jugador_id ? (
                        <Link
                          href={`/selecciones/${partido.seleccion_visitante_slug}/jugadores/${g.jugador_id}`}
                          className="inline-block hover:text-mundial-acento"
                        >
                          <span className="font-medium text-slate-300">{g.jugador}</span>{" "}
                          <span className="tabular-nums text-mundial-cyan/80">
                            {g.minuto}′
                          </span>
                        </Link>
                      ) : (
                        <span>
                          <span className="font-medium text-slate-300">{g.jugador}</span>{" "}
                          <span className="tabular-nums text-mundial-cyan/80">
                            {g.minuto}′
                          </span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>

          {/* Hora + SIN COMENZAR / PREVIA | EN JUEGO (sin hora) | FINALIZADO */}
          <div className="mt-4 flex flex-col items-center gap-2 text-center">
            {aplazado ? (
              badgeEstado("default", partido.estado_etiqueta)
            ) : enDirecto ? (
              <>
                {badgeEstado("live", etiquetas.enJuego)}
                {partido.api_cronometro ? (
                  <span className="text-[11px] font-medium tabular-nums text-mundial-cyan/90">
                    {etiquetas.minuto} {partido.api_cronometro}′
                  </span>
                ) : null}
              </>
            ) : finalizado ? (
              badgeEstado("final", etiquetas.etiquetaFinalizado)
            ) : programado ? (
              <>
                <span className="tabular-nums text-base font-medium text-white">
                  {formatearHora(partido.fecha_hora_espana, locale)}
                </span>
                {badgeEstado(
                  ventanaPrevia ? "previa" : "default",
                  ventanaPrevia ? etiquetas.previa : etiquetas.etiquetaProgramado,
                )}
              </>
            ) : (
              badgeEstado("default", partido.estado_etiqueta)
            )}
          </div>
        </>
      )}

      <div className="mt-5 flex flex-col items-center gap-3 border-t border-white/5 pt-4 text-center text-xs font-light text-slate-500">
        <Link
          href={hrefPartido}
          className="inline-flex items-center gap-1 rounded-md border border-mundial-acento/35 bg-mundial-acento/10 px-3 py-1.5 text-sm font-medium text-mundial-cyan transition hover:border-mundial-acento/55 hover:bg-mundial-acento/15 hover:text-white"
        >
          {etiquetas.verPartido} →
        </Link>
        {partido.tv_rtve_abierto ? (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-[11px] font-normal leading-snug text-slate-400">
              {etiquetas.partidoAbiertoTve}
            </span>
            <LogoRtveAbierto variant="chip" alt={etiquetas.rtveLogoAlt} />
          </div>
        ) : partido.tv_espana?.trim() ? (
          <span>
            {etiquetas.tv}:{" "}
            <span className="text-slate-400">{partido.tv_espana}</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}

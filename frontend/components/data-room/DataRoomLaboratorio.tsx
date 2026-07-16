import { Link } from "@/i18n/navigation";
import type {
  DataRoomFilaMetrica,
  DataRoomFilaPartido,
  DataRoomFilaPartidoPenaltis,
  DataRoomInsightsEliminatorias,
  DataRoomInsightsPayload,
} from "@/lib/api";

type Te = (key: string, values?: Record<string, string | number | Date>) => string;

function fmtInt(n: number, locale: string) {
  return new Intl.NumberFormat(locale === "es" ? "es-ES" : "en-GB").format(n);
}

function fmtDec(n: number, locale: string, digits = 1) {
  return new Intl.NumberFormat(locale === "es" ? "es-ES" : "en-GB", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

function CajaFm({
  titulo,
  fila,
  vacio,
  locale,
  sufijoValor = "",
  esDecimal = false,
}: {
  titulo: string;
  fila: DataRoomFilaMetrica | null;
  vacio: string;
  locale: string;
  sufijoValor?: string;
  esDecimal?: boolean;
}) {
  const valorTxt =
    fila == null
      ? null
      : esDecimal
        ? `${fmtDec(fila.valor, locale)}${sufijoValor}`
        : `${fmtInt(Math.round(fila.valor), locale)}${sufijoValor}`;

  const hrefJugador =
    fila?.jugador_id != null && fila.seleccion_slug
      ? `/selecciones/${fila.seleccion_slug}/jugadores/${fila.jugador_id}`
      : fila?.seleccion_slug
        ? `/selecciones/${fila.seleccion_slug}`
        : null;

  return (
    <div className="relative flex min-h-[7.5rem] flex-col overflow-hidden rounded-lg border border-emerald-950/50 bg-gradient-to-br from-slate-900/80 via-slate-950/90 to-black/80 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] before:pointer-events-none before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-emerald-500/50">
      <p className="pl-2 text-[9px] font-semibold uppercase leading-tight tracking-[0.18em] text-slate-500">
        {titulo}
      </p>
      {!fila || valorTxt == null ? (
        <p className="mt-auto pl-2 text-xs font-light text-slate-600">{vacio}</p>
      ) : (
        <>
          <div className="mt-2 flex flex-1 flex-col justify-end pl-2">
            {hrefJugador ? (
              <Link
                href={hrefJugador}
                className="text-sm font-medium leading-snug text-slate-100 transition hover:text-emerald-300/95"
              >
                {fila.nombre}
              </Link>
            ) : fila.slug ? (
              <Link
                href={`/selecciones/${fila.slug}`}
                className="text-sm font-medium leading-snug text-slate-100 transition hover:text-emerald-300/95"
              >
                {fila.nombre}
              </Link>
            ) : (
              <span className="text-sm font-medium leading-snug text-slate-100">{fila.nombre}</span>
            )}
            {fila.seleccion_nombre ? (
              <span className="mt-0.5 text-[11px] font-light text-slate-500">{fila.seleccion_nombre}</span>
            ) : null}
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums tracking-tight text-emerald-200/90">
              {valorTxt}
            </p>
            {fila.partidos != null && fila.partidos > 0 ? (
              <span className="mt-0.5 text-[10px] text-slate-600">
                {fmtInt(fila.partidos, locale)} PJ
                {fila.muestras_posesion != null && fila.muestras_posesion > 0
                  ? ` · n=${fila.muestras_posesion}`
                  : ""}
              </span>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

function CajaPartidoFm({
  titulo,
  fila,
  vacio,
  locale,
  modo,
}: {
  titulo: string;
  fila: DataRoomFilaPartido | null;
  vacio: string;
  locale: string;
  modo: "goles" | "tarjetas";
}) {
  if (!fila) {
    return (
      <div className="relative flex min-h-[7.5rem] flex-col overflow-hidden rounded-lg border border-emerald-950/50 bg-gradient-to-br from-slate-900/80 to-black/80 p-3 before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-cyan-600/45">
        <p className="pl-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">{titulo}</p>
        <p className="mt-auto pl-2 text-xs font-light text-slate-600">{vacio}</p>
      </div>
    );
  }
  const sub =
    modo === "goles" && fila.goles_local != null && fila.goles_visitante != null
      ? `${fmtInt(fila.goles_local, locale)} — ${fmtInt(fila.goles_visitante, locale)}`
      : modo === "tarjetas" && fila.tarjetas != null
        ? `${fmtInt(fila.tarjetas, locale)} ${locale === "es" ? "tarj." : "cards"}`
        : "—";

  return (
    <div className="relative flex min-h-[7.5rem] flex-col overflow-hidden rounded-lg border border-emerald-950/50 bg-gradient-to-br from-slate-900/80 to-black/80 p-3 before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-cyan-600/45">
      <p className="pl-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">{titulo}</p>
      <div className="mt-2 flex flex-1 flex-col justify-end pl-2">
        <Link
          href={`/partidos/${fila.numero_partido}`}
          className="text-[11px] font-medium uppercase tracking-wider text-slate-400 transition hover:text-emerald-300/90"
        >
          M{fila.numero_partido}
        </Link>
        <p className="mt-1 text-sm leading-snug text-slate-200">
          {fila.local}{" "}
          <span className="text-slate-600">{locale === "es" ? "vs" : "v"}</span> {fila.visitante}
        </p>
        <p className="mt-2 font-mono text-lg tabular-nums text-emerald-200/90">{sub}</p>
      </div>
    </div>
  );
}

function CajaGrupoFm({
  titulo,
  grupo,
  vacio,
  locale,
}: {
  titulo: string;
  grupo: { slug: string; nombre: string; goles: number } | null;
  vacio: string;
  locale: string;
}) {
  if (!grupo) {
    return (
      <div className="relative flex min-h-[7.5rem] flex-col overflow-hidden rounded-lg border border-amber-950/40 bg-gradient-to-br from-slate-900/80 to-black/80 p-3 before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-amber-500/40">
        <p className="pl-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">{titulo}</p>
        <p className="mt-auto pl-2 text-xs font-light text-slate-600">{vacio}</p>
      </div>
    );
  }
  return (
    <div className="relative flex min-h-[7.5rem] flex-col overflow-hidden rounded-lg border border-amber-950/40 bg-gradient-to-br from-slate-900/80 to-black/80 p-3 before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-amber-500/40">
      <p className="pl-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">{titulo}</p>
      <div className="mt-2 flex flex-1 flex-col justify-end pl-2">
        <Link
          href={`/grupos/${grupo.slug}`}
          className="text-sm font-medium text-slate-100 transition hover:text-amber-200/90"
        >
          {grupo.nombre}
        </Link>
        <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-amber-100/90">
          {fmtInt(grupo.goles, locale)} {locale === "es" ? "goles" : "goals"}
        </p>
        <span className="mt-0.5 text-[10px] text-slate-600">
          {locale === "es" ? "Suma fase de grupos" : "Group stage sum"}
        </span>
      </div>
    </div>
  );
}

function CajaResumenKo({
  titulo,
  valor,
}: {
  titulo: string;
  valor: string;
}) {
  return (
    <div className="relative flex min-h-[5.5rem] flex-col overflow-hidden rounded-lg border border-violet-950/45 bg-gradient-to-br from-slate-900/75 to-black/85 p-3 before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-violet-500/45">
      <p className="pl-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">{titulo}</p>
      <p className="mt-auto pl-2 font-mono text-xl font-semibold tabular-nums text-violet-100/90">{valor}</p>
    </div>
  );
}

function CajaPartidoPenaltisFm({
  titulo,
  fila,
  vacio,
  locale,
}: {
  titulo: string;
  fila: DataRoomFilaPartidoPenaltis | null;
  vacio: string;
  locale: string;
}) {
  if (!fila) {
    return (
      <div className="relative flex min-h-[7.5rem] flex-col overflow-hidden rounded-lg border border-violet-950/45 bg-gradient-to-br from-slate-900/80 to-black/80 p-3 before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-violet-500/40">
        <p className="pl-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">{titulo}</p>
        <p className="mt-auto pl-2 text-xs font-light text-slate-600">{vacio}</p>
      </div>
    );
  }
  return (
    <div className="relative flex min-h-[7.5rem] flex-col overflow-hidden rounded-lg border border-violet-950/45 bg-gradient-to-br from-slate-900/80 to-black/80 p-3 before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-violet-500/40">
      <p className="pl-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">{titulo}</p>
      <div className="mt-2 flex flex-1 flex-col justify-end pl-2">
        <Link
          href={`/partidos/${fila.numero_partido}`}
          className="text-[11px] font-medium uppercase tracking-wider text-slate-400 transition hover:text-violet-200/90"
        >
          M{fila.numero_partido}
        </Link>
        <p className="mt-1 text-sm leading-snug text-slate-200">
          {fila.local}{" "}
          <span className="text-slate-600">{locale === "es" ? "vs" : "v"}</span> {fila.visitante}
        </p>
        <p className="mt-2 font-mono text-lg tabular-nums text-violet-100/90">
          {fmtInt(fila.penaltis_local, locale)} — {fmtInt(fila.penaltis_visitante, locale)}
        </p>
      </div>
    </div>
  );
}

function SeccionEliminatorias({
  data,
  te,
  vacio,
  locale,
}: {
  data: DataRoomInsightsEliminatorias;
  te: Te;
  vacio: string;
  locale: string;
}) {
  const r = data.resumen;
  const j = data.jugador;
  const s = data.seleccion;

  return (
    <section className="mb-12 mt-14 border-t border-white/10 pt-10" aria-labelledby="data-room-ko-titulo">
      <div className="mb-6 border-b border-white/10 pb-4">
        <h2 id="data-room-ko-titulo" className="text-sm font-medium uppercase tracking-[0.14em] text-violet-300/90">
          {te("seccion_titulo")}
        </h2>
        <p className="mt-2 max-w-3xl text-xs font-light leading-relaxed text-slate-500">
          {te("seccion_subtitulo")}
        </p>
      </div>

      <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-500/90">
        {te("bloque_resumen")}
      </h3>
      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <CajaResumenKo
          titulo={te("r_partidos_finalizados")}
          valor={fmtInt(r.partidos_finalizados, locale)}
        />
        <CajaResumenKo
          titulo={te("r_partidos_programados")}
          valor={fmtInt(r.partidos_programados, locale)}
        />
        <CajaResumenKo titulo={te("r_goles_totales")} valor={fmtInt(r.goles_totales, locale)} />
        <CajaResumenKo
          titulo={te("r_media_goles")}
          valor={r.media_goles_por_partido != null ? fmtDec(r.media_goles_por_partido, locale, 2) : "—"}
        />
        <CajaResumenKo
          titulo={te("r_prorroga")}
          valor={fmtInt(r.partidos_con_prorroga, locale)}
        />
        <CajaResumenKo
          titulo={te("r_penaltis")}
          valor={fmtInt(r.partidos_decididos_penaltis, locale)}
        />
      </div>

      <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-500/90">
        {te("bloque_jugadores")}
      </h3>
      <div className="mb-8 grid gap-3 sm:grid-cols-2">
        <CajaFm titulo={te("j_mas_minutos")} fila={j.mas_minutos} vacio={vacio} locale={locale} sufijoValor="′" />
        <CajaFm titulo={te("j_mas_goles")} fila={j.mas_goles} vacio={vacio} locale={locale} />
      </div>

      <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-500/90">
        {te("bloque_selecciones")}
      </h3>
      <div className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <CajaFm titulo={te("s_mas_gf")} fila={s.mas_goles_favor} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("s_menos_gf")} fila={s.menos_goles_favor} vacio={vacio} locale={locale} />
        <CajaFm
          titulo={te("s_mas_posesion")}
          fila={s.mas_posesion_media_pct}
          vacio={vacio}
          locale={locale}
          sufijoValor="%"
          esDecimal
        />
      </div>

      <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-400/90">
        {te("bloque_partidos")}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <CajaPartidoFm
          titulo={te("p_mas_goles")}
          fila={data.partido.mas_goles}
          vacio={vacio}
          locale={locale}
          modo="goles"
        />
        <CajaPartidoFm
          titulo={te("p_mas_tarjetas")}
          fila={data.partido.mas_tarjetas_estadisticas}
          vacio={vacio}
          locale={locale}
          modo="tarjetas"
        />
        <CajaPartidoPenaltisFm
          titulo={te("p_ultimo_penaltis")}
          fila={data.partido.ultimo_decidido_penaltis}
          vacio={vacio}
          locale={locale}
        />
      </div>
    </section>
  );
}

export default function DataRoomLaboratorio({
  data,
  te,
  teKo,
  locale,
}: {
  data: DataRoomInsightsPayload | null;
  te: Te;
  teKo?: Te;
  locale: string;
}) {
  if (!data) return null;

  const vacio = te("sin_dato");
  const j = data.jugador;
  const s = data.seleccion;

  return (
    <section className="mb-12" aria-labelledby="data-room-lab-titulo">
      <div className="mb-6 border-b border-white/10 pb-4">
        <h2 id="data-room-lab-titulo" className="text-sm font-medium uppercase tracking-[0.14em] text-slate-400">
          {te("seccion_titulo")}
        </h2>
      </div>

      <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-600/90">
        {te("bloque_jugadores")}
      </h3>
      <div className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <CajaFm titulo={te("j_mas_minutos")} fila={j.mas_minutos} vacio={vacio} locale={locale} sufijoValor="′" />
        <CajaFm titulo={te("j_menos_minutos")} fila={j.menos_minutos} vacio={vacio} locale={locale} sufijoValor="′" />
        <CajaFm titulo={te("j_mas_goles")} fila={j.mas_goles} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("j_mas_veterano")} fila={j.mas_veterano} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("j_mas_joven")} fila={j.mas_joven} vacio={vacio} locale={locale} />
      </div>

      <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-600/90">
        {te("bloque_selecciones")}
      </h3>
      <div className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <CajaFm titulo={te("s_mas_gf")} fila={s.mas_goles_favor} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("s_menos_gf")} fila={s.menos_goles_favor} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("s_mas_gc")} fila={s.mas_goles_contra} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("s_menos_gc")} fila={s.menos_goles_contra} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("s_mas_tarjetas")} fila={s.mas_tarjetas} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("s_menos_tarjetas")} fila={s.menos_tarjetas} vacio={vacio} locale={locale} />
        <CajaFm
          titulo={te("s_mas_posesion")}
          fila={s.mas_posesion_media_pct}
          vacio={vacio}
          locale={locale}
          sufijoValor="%"
          esDecimal
        />
        <CajaFm
          titulo={te("s_menos_posesion")}
          fila={s.menos_posesion_media_pct}
          vacio={vacio}
          locale={locale}
          sufijoValor="%"
          esDecimal
        />
        <CajaFm titulo={te("s_mas_corners")} fila={s.mas_corners_acumulado} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("s_mas_tiros_puerta")} fila={s.mas_tiros_a_puerta_acumulado} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("s_mas_tiros")} fila={s.mas_tiros_totales_acumulado} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("s_mas_faltas")} fila={s.mas_faltas_acumulado} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("s_mas_fueras")} fila={s.mas_fueras_de_juego_acumulado} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("s_mas_ataques")} fila={s.mas_ataques_acumulado} vacio={vacio} locale={locale} />
        <CajaFm titulo={te("s_mas_ataques_pel")} fila={s.mas_ataques_peligrosos_acumulado} vacio={vacio} locale={locale} />
      </div>

      <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-600/85">
        {te("bloque_partidos")}
      </h3>
      <div className="mb-8 grid gap-3 sm:grid-cols-2">
        <CajaPartidoFm
          titulo={te("p_mas_goles")}
          fila={data.partido.mas_goles}
          vacio={vacio}
          locale={locale}
          modo="goles"
        />
        <CajaPartidoFm
          titulo={te("p_mas_tarjetas")}
          fila={data.partido.mas_tarjetas_estadisticas}
          vacio={vacio}
          locale={locale}
          modo="tarjetas"
        />
      </div>

      <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-600/85">
        {te("bloque_grupos")}
      </h3>
      <div className="grid max-w-md gap-3">
        <CajaGrupoFm titulo={te("g_mas_goles")} grupo={data.grupo.mas_goles_fase_grupos} vacio={vacio} locale={locale} />
      </div>

      {data.eliminatorias && teKo ? (
        <SeccionEliminatorias
          data={data.eliminatorias}
          te={teKo}
          vacio={vacio}
          locale={locale}
        />
      ) : null}
    </section>
  );
}

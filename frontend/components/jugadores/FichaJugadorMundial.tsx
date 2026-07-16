import type { ReactNode } from "react";
import { Goal, Shield, Sparkles, Star, Swords, Timer, Trophy } from "lucide-react";

import { Link } from "@/i18n/navigation";
import type {
  AparicionJugadorTorneo,
  JugadorFichaDetalle,
  PerfilFichaJugadorApi,
  RankingsMundialJugador,
  TorneoStatsDetalladoJugador,
} from "@/lib/api";

type TJug = (key: string) => string;

function n(v: unknown): number {
  if (v == null) return 0;
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}

function FmPanel({
  titulo,
  subtitulo,
  icono,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  icono: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-500/15 bg-gradient-to-br from-[#0a1210] via-[#060a0c] to-[#050608] shadow-[0_0_40px_-12px_rgba(16,185,129,0.25)]">
      <div className="flex items-start gap-3 border-b border-white/[0.06] bg-emerald-950/20 px-5 py-4">
        <span className="mt-0.5 text-emerald-400/90">{icono}</span>
        <div>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-300/95">
            {titulo}
          </h2>
          {subtitulo ? (
            <p className="mt-1 text-xs font-light leading-snug text-slate-500">{subtitulo}</p>
          ) : null}
        </div>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function StatGrid({
  items,
  cols = "sm:grid-cols-2 lg:grid-cols-3",
}: {
  items: Array<{ k: string; v: string }>;
  cols?: string;
}) {
  const filtradas = items.filter((x) => x.v !== "" && x.v !== "—");
  if (!filtradas.length) return null;
  return (
    <dl className={`grid gap-2 ${cols}`}>
      {filtradas.map((row) => (
        <div
          key={row.k}
          className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-black/25 px-3 py-2.5"
        >
          <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-500">{row.k}</dt>
          <dd className="text-sm font-semibold tabular-nums text-slate-100">{row.v}</dd>
        </div>
      ))}
    </dl>
  );
}

function esPortero(pos: string | null | undefined): boolean {
  const p = (pos || "").toLowerCase();
  return p.includes("goalkeeper") || p === "g" || p.includes("portero");
}

function Nivel1Basico({
  jugador,
  perfil,
  t,
}: {
  jugador: JugadorFichaDetalle;
  perfil?: PerfilFichaJugadorApi | null;
  t: TJug;
}) {
  const filas: Array<{ k: string; v: string }> = [
    { k: t("st.seleccion"), v: jugador.seleccion_nombre },
    { k: t("st.posicion"), v: jugador.posicion || "—" },
    { k: t("st.dorsal"), v: jugador.dorsal != null ? String(jugador.dorsal) : "—" },
    { k: t("st.edad"), v: jugador.edad != null ? String(jugador.edad) : "—" },
  ];
  if (perfil?.club_nombre) filas.push({ k: t("st.club"), v: perfil.club_nombre });
  if (perfil?.liga_nombre) filas.push({ k: t("st.liga"), v: perfil.liga_nombre });
  if (perfil?.nacionalidad) filas.push({ k: t("st.nacionalidad"), v: perfil.nacionalidad });
  if (perfil?.altura) filas.push({ k: t("st.altura"), v: perfil.altura });
  if (perfil?.peso) filas.push({ k: t("st.peso"), v: perfil.peso });
  if (perfil?.nacimiento_fecha)
    filas.push({
      k: t("st.nacimiento"),
      v: [perfil.nacimiento_fecha, perfil.nacimiento_lugar].filter(Boolean).join(" · "),
    });

  return (
    <FmPanel titulo={t("fm.nivel1_titulo")} subtitulo={t("fm.nivel1_sub")} icono={<Shield className="h-5 w-5" />}>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <div className="mx-auto shrink-0 sm:mx-0">
          {jugador.foto_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={jugador.foto_url}
              alt=""
              width={160}
              height={160}
              className="h-36 w-36 rounded-2xl border border-white/10 object-cover shadow-lg shadow-black/40 sm:h-40 sm:w-40"
            />
          ) : (
            <div className="flex h-36 w-36 items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.03] text-4xl text-slate-600 sm:h-40 sm:w-40">
              ?
            </div>
          )}
        </div>
        <StatGrid items={filas.map((r) => ({ k: r.k, v: r.v }))} cols="grid-cols-1 sm:grid-cols-2" />
      </div>
    </FmPanel>
  );
}

function statsMundialRows(st: TorneoStatsDetalladoJugador, t: TJug): Record<string, Array<{ k: string; v: string }>> {
  const pct = (x: number | null | undefined) =>
    x != null && Number.isFinite(x) ? `${x}%` : "—";
  return {
    participacion: [
      { k: t("st.partidos"), v: String(n(st.partidos)) },
      { k: t("st.titularidades"), v: String(n(st.titular)) },
      { k: t("st.suplencias"), v: String(n(st.suplente)) },
      { k: t("st.minutos"), v: String(n(st.minutos)) },
    ],
    ataque: [
      { k: t("st.goles"), v: String(n(st.goles)) },
      { k: t("st.asistencias"), v: String(n(st.asistencias)) },
      { k: t("st.tiros"), v: String(n(st.tiros)) },
      { k: t("st.tiros_a_puerta"), v: String(n(st.tiros_a_puerta)) },
      { k: t("st.penaltis_marcados"), v: String(n(st.penaltis_marcados)) },
    ],
    creacion: [
      { k: t("st.pases"), v: String(n(st.pases)) },
      { k: t("st.pases_clave"), v: String(n(st.pases_clave)) },
      { k: t("st.precision_pase"), v: pct(st.pase_precision_pct) },
      { k: t("st.regates"), v: `${n(st.regates_exitos)}/${n(st.regates_intentos)}` },
    ],
    defensa: [
      { k: t("st.entradas"), v: String(n(st.entradas)) },
      { k: t("st.intercepciones"), v: String(n(st.interceptaciones)) },
      { k: t("st.despejes"), v: String(n(st.despejes)) },
      { k: t("st.duelos"), v: `${n(st.duelos_ganados)}/${n(st.duelos_totales)}` },
    ],
    disciplina: [
      { k: t("st.amarillas"), v: String(n(st.amarillas)) },
      { k: t("st.rojas"), v: String(n(st.rojas)) },
      { k: t("st.faltas_cometidas"), v: String(n(st.faltas_cometidas)) },
      { k: t("st.faltas_recibidas"), v: String(n(st.faltas_recibidas)) },
    ],
    portero: [
      { k: t("st.paradas"), v: String(n(st.paradas)) },
      { k: t("st.goles_encajados"), v: String(n(st.goles_encajados)) },
      { k: t("st.porteria_cero"), v: String(n(st.porterias_cero)) },
      { k: t("st.penaltis_detenidos"), v: String(n(st.penaltis_detenidos)) },
    ],
  };
}

function Nivel2Mundial({
  st,
  posicion,
  t,
}: {
  st: TorneoStatsDetalladoJugador | null | undefined;
  posicion: string;
  t: TJug;
}) {
  if (!st || (n(st.partidos) === 0 && n(st.minutos) === 0)) {
    return (
      <FmPanel titulo={t("fm.nivel2_titulo")} subtitulo={t("fm.nivel2_sub")} icono={<Swords className="h-5 w-5" />}>
        <p className="text-sm font-light text-slate-500">{t("sin_datos_torneo")}</p>
      </FmPanel>
    );
  }
  const rows = statsMundialRows(st, t);
  const gk = esPortero(posicion) || n(st.paradas) > 0;
  return (
    <FmPanel titulo={t("fm.nivel2_titulo")} subtitulo={t("fm.nivel2_sub")} icono={<Swords className="h-5 w-5" />}>
      <div className="space-y-6">
        <div>
          <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            {t("fm.sec_participacion")}
          </h3>
          <StatGrid items={rows.participacion} />
        </div>
        <div>
          <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            {t("fm.sec_ataque")}
          </h3>
          <StatGrid items={rows.ataque} />
        </div>
        <div>
          <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            {t("fm.sec_creacion")}
          </h3>
          <StatGrid items={rows.creacion} />
        </div>
        <div>
          <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            {t("fm.sec_defensa")}
          </h3>
          <StatGrid items={rows.defensa} />
        </div>
        <div>
          <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            {t("fm.sec_disciplina")}
          </h3>
          <StatGrid items={rows.disciplina} />
        </div>
        {gk ? (
          <div>
            <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              {t("fm.sec_portero")}
            </h3>
            <StatGrid items={rows.portero} />
          </div>
        ) : null}
        {st.rating_medio != null ? (
          <div className="rounded-lg border border-amber-500/20 bg-amber-950/20 px-4 py-3 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-amber-200/80">
              {t("st.valoracion_media")}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-amber-100">{st.rating_medio}</p>
          </div>
        ) : null}
      </div>
    </FmPanel>
  );
}

function Nivel3Rankings({ rk, t }: { rk: RankingsMundialJugador | null | undefined; t: TJug }) {
  const chips: Array<{ key: keyof RankingsMundialJugador; label: string; icon: ReactNode }> = [
    { key: "goleador", label: t("fm.rk_goleador"), icon: <Goal className="h-4 w-4" /> },
    { key: "asistencias", label: t("fm.rk_asistencias"), icon: <Sparkles className="h-4 w-4" /> },
    { key: "minutos", label: t("fm.rk_minutos"), icon: <Timer className="h-4 w-4" /> },
    { key: "valoracion_media", label: t("fm.rk_valoracion"), icon: <Star className="h-4 w-4" /> },
  ];
  const vis = chips.filter((c) => rk && rk[c.key] != null);
  if (!vis.length) {
    return (
      <FmPanel titulo={t("fm.nivel3_titulo")} subtitulo={t("fm.nivel3_sub_vacio")} icono={<Trophy className="h-5 w-5" />}>
        <p className="text-sm font-light text-slate-500">{t("fm.rankings_vacio")}</p>
      </FmPanel>
    );
  }
  return (
    <FmPanel titulo={t("fm.nivel3_titulo")} subtitulo={t("fm.nivel3_sub")} icono={<Trophy className="h-5 w-5" />}>
      <ul className="grid gap-3 sm:grid-cols-2">
        {vis.map((c) => (
          <li
            key={c.key}
            className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-gradient-to-r from-white/[0.04] to-transparent px-4 py-3"
          >
            <div className="flex items-center gap-2 text-slate-400">
              {c.icon}
              <span className="text-xs font-medium text-slate-300">{c.label}</span>
            </div>
            <span className="font-mono text-lg font-bold text-emerald-300">#{rk ? rk[c.key] : ""}</span>
          </li>
        ))}
      </ul>
    </FmPanel>
  );
}

function TimelineItem({
  a,
  seleccionNombre,
  t,
}: {
  a: AparicionJugadorTorneo;
  seleccionNombre: string;
  t: TJug;
}) {
  const badges: string[] = [];
  if (a.goles > 0) badges.push(t("fm.badge_gol"));
  if ((a.asistencias ?? 0) > 0) badges.push(t("fm.badge_asistencia"));
  if (a.destaca_valoracion) badges.push(t("fm.badge_mvp"));

  const tituloLinea =
    a.marcador_linea?.trim() ||
    (a.rival_nombre ? `${seleccionNombre} — ${a.rival_nombre}` : seleccionNombre);

  return (
    <li className="relative flex gap-4 pl-2">
      <div className="absolute bottom-0 left-[7px] top-6 w-px bg-emerald-500/20" aria-hidden />
      <div className="relative z-[1] mt-1 h-3 w-3 shrink-0 rounded-full border-2 border-emerald-400/80 bg-[#060a0c]" />
      <div className="min-w-0 flex-1 pb-8">
        <Link
          href={`/partidos/${a.numero_partido}`}
          className="text-sm font-semibold text-emerald-200/95 hover:text-emerald-100"
        >
          {tituloLinea}
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>#{a.numero_partido}</span>
          <span>·</span>
          <span>{a.minutos}′</span>
          {a.rating ? (
            <>
              <span>·</span>
              <span>
                {t("rating")} {a.rating}
              </span>
            </>
          ) : null}
          <span>·</span>
          <span>{a.titular ? t("titular_si") : t("titular_no")}</span>
        </div>
        {badges.length ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {badges.map((b, i) => (
              <span
                key={`${b}-${i}`}
                className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-100/90"
              >
                {b}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </li>
  );
}

export default function FichaJugadorMundial({
  jugador,
  t,
}: {
  jugador: JugadorFichaDetalle;
  t: TJug;
}) {
  const ap = jugador.apariciones ?? [];
  return (
    <div className="space-y-8">
      <Nivel1Basico jugador={jugador} perfil={jugador.perfil_ficha} t={t} />
      <div className="grid gap-8 lg:grid-cols-2">
        <Nivel2Mundial st={jugador.torneo_stats_detallado} posicion={jugador.posicion} t={t} />
        <Nivel3Rankings rk={jugador.rankings_mundial} t={t} />
      </div>
      {ap.length ? (
        <FmPanel titulo={t("fm.nivel4_titulo")} subtitulo={t("fm.nivel4_sub")} icono={<Timer className="h-5 w-5" />}>
          <ol className="mt-2">
            {ap.map((a) => (
              <TimelineItem
                key={`${a.numero_partido}-${a.fecha_hora_espana ?? ""}`}
                a={a}
                seleccionNombre={jugador.seleccion_nombre}
                t={t}
              />
            ))}
          </ol>
        </FmPanel>
      ) : null}
    </div>
  );
}

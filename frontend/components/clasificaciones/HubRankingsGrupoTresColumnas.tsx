import type { ReactNode } from "react";

import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import type {
  HubGrupoAsistenteFila,
  HubGrupoDisciplinaFila,
  HubGrupoGoleadorFila,
} from "@/lib/api";

type Props = {
  goleadores: HubGrupoGoleadorFila[];
  asistentes: HubGrupoAsistenteFila[];
  disciplina: HubGrupoDisciplinaFila[];
};

function filaJugadorHref(
  slug: string,
  jugadorId: number | null,
): string | null {
  if (!slug || !jugadorId) return null;
  return `/selecciones/${slug}/jugadores/${jugadorId}`;
}

function PanelRanking({
  titulo,
  emoji,
  accentClass,
  children,
}: {
  titulo: string;
  emoji: string;
  accentClass: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-[260px] flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-gradient-to-b from-white/[0.04] to-black/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
      <div
        className={`flex items-center gap-2 border-b border-white/10 px-4 py-3 ${accentClass}`}
      >
        <span className="text-lg leading-none" aria-hidden>
          {emoji}
        </span>
        <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-white/95">
          {titulo}
        </h3>
      </div>
      <div className="flex-1 overflow-x-auto">{children}</div>
    </div>
  );
}

function CeldaNombreJugador({
  indice,
  nombre,
  fotoUrl,
  dorsal,
  href,
}: {
  indice: number;
  nombre: string;
  fotoUrl: string;
  dorsal: number | null;
  href: string | null;
}) {
  const contenido = (
    <div className="flex items-center gap-2">
      <span className="w-4 shrink-0 text-center font-mono text-[10px] text-slate-600">
        {indice}
      </span>
      {fotoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={fotoUrl}
          alt=""
          className="h-7 w-7 shrink-0 rounded-full border border-white/10 object-cover"
        />
      ) : (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 font-mono text-[10px] text-slate-400">
          {dorsal != null ? dorsal : "—"}
        </span>
      )}
      <span className="min-w-0 truncate font-medium text-slate-100">{nombre}</span>
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block py-0.5 text-left transition hover:text-mundial-cyan"
      >
        {contenido}
      </Link>
    );
  }
  return <div className="py-0.5">{contenido}</div>;
}

function esFilaPlaceholderStats(row: {
  jugador_id: number | null;
  api_football_id: number;
}): boolean {
  return row.jugador_id == null && row.api_football_id < 0;
}

export default async function HubRankingsGrupoTresColumnas({
  goleadores,
  asistentes,
  disciplina,
}: Props) {
  const t = await getTranslations("Clasificaciones");
  const tm = await getTranslations("Clasificaciones.tabla_mini");

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <PanelRanking
        titulo={t("rankings_titulos.goleadores")}
        emoji="⚽"
        accentClass="bg-emerald-500/[0.08]"
      >
        <table className="w-full min-w-[200px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/5 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2 font-medium">{tm("jugador")}</th>
                <th className="hidden px-2 py-2 font-medium sm:table-cell">
                  {tm("seleccion")}
                </th>
                <th className="px-2 py-2 text-center font-medium">{tm("goles")}</th>
                <th className="px-2 py-2 text-center font-medium text-slate-600">
                  {tm("pj")}
                </th>
              </tr>
            </thead>
            <tbody>
              {goleadores.map((row, i) => {
                const href = filaJugadorHref(row.seleccion_slug, row.jugador_id);
                const ph = esFilaPlaceholderStats(row);
                return (
                  <tr
                    key={`g-${row.api_football_id}`}
                    className={`border-b border-white/[0.04] transition hover:bg-white/[0.03] ${ph ? "opacity-[0.72]" : ""}`}
                  >
                    <td className="px-3 py-2.5">
                      <CeldaNombreJugador
                        indice={i + 1}
                        nombre={row.nombre}
                        fotoUrl={row.foto_url}
                        dorsal={row.dorsal}
                        href={href}
                      />
                    </td>
                    <td className="hidden max-w-[5.5rem] truncate px-2 py-2.5 text-slate-500 sm:table-cell">
                      {row.seleccion_nombre}
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono text-sm font-bold tabular-nums text-emerald-300/95">
                      {row.goles}
                    </td>
                    <td className="px-2 py-2.5 text-center tabular-nums text-slate-500">
                      {row.partidos}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
      </PanelRanking>

      <PanelRanking
        titulo={t("rankings_titulos.asistentes")}
        emoji="🅰️"
        accentClass="bg-sky-500/[0.08]"
      >
        <table className="w-full min-w-[200px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/5 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2 font-medium">{tm("jugador")}</th>
                <th className="hidden px-2 py-2 font-medium sm:table-cell">
                  {tm("seleccion")}
                </th>
                <th className="px-2 py-2 text-center font-medium">
                  {tm("asistencias")}
                </th>
                <th className="px-2 py-2 text-center font-medium text-slate-600">
                  {tm("pj")}
                </th>
              </tr>
            </thead>
            <tbody>
              {asistentes.map((row, i) => {
                const href = filaJugadorHref(row.seleccion_slug, row.jugador_id);
                const ph = esFilaPlaceholderStats(row);
                return (
                  <tr
                    key={`a-${row.api_football_id}`}
                    className={`border-b border-white/[0.04] transition hover:bg-white/[0.03] ${ph ? "opacity-[0.72]" : ""}`}
                  >
                    <td className="px-3 py-2.5">
                      <CeldaNombreJugador
                        indice={i + 1}
                        nombre={row.nombre}
                        fotoUrl={row.foto_url}
                        dorsal={row.dorsal}
                        href={href}
                      />
                    </td>
                    <td className="hidden max-w-[5.5rem] truncate px-2 py-2.5 text-slate-500 sm:table-cell">
                      {row.seleccion_nombre}
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono text-sm font-bold tabular-nums text-sky-300/95">
                      {row.asistencias}
                    </td>
                    <td className="px-2 py-2.5 text-center tabular-nums text-slate-500">
                      {row.partidos}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
      </PanelRanking>

      <PanelRanking
        titulo={t("rankings_titulos.disciplina")}
        emoji="📋"
        accentClass="bg-amber-500/[0.08]"
      >
        <table className="w-full min-w-[200px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/5 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2 font-medium">{tm("jugador")}</th>
                <th className="hidden px-2 py-2 font-medium sm:table-cell">
                  {tm("seleccion")}
                </th>
                <th className="px-2 py-2 text-center font-medium text-amber-200/90">
                  {tm("amarillas")}
                </th>
                <th className="px-2 py-2 text-center font-medium text-red-300/90">
                  {tm("rojas")}
                </th>
              </tr>
            </thead>
            <tbody>
              {disciplina.map((row, i) => {
                const href = filaJugadorHref(row.seleccion_slug, row.jugador_id);
                const ph = esFilaPlaceholderStats(row);
                return (
                  <tr
                    key={`d-${row.api_football_id}`}
                    className={`border-b border-white/[0.04] transition hover:bg-white/[0.03] ${ph ? "opacity-[0.72]" : ""}`}
                  >
                    <td className="px-3 py-2.5">
                      <CeldaNombreJugador
                        indice={i + 1}
                        nombre={row.nombre}
                        fotoUrl={row.foto_url}
                        dorsal={row.dorsal}
                        href={href}
                      />
                    </td>
                    <td className="hidden max-w-[5.5rem] truncate px-2 py-2.5 text-slate-500 sm:table-cell">
                      {row.seleccion_nombre}
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono text-sm font-semibold tabular-nums text-amber-200/90">
                      {row.amarillas}
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono text-sm font-semibold tabular-nums text-red-300/85">
                      {row.rojas}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
      </PanelRanking>
    </div>
  );
}

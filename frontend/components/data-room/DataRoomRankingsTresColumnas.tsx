import type { ReactNode } from "react";

import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import type {
  AsistenteTorneoFila,
  GoleadorTorneoFila,
  TarjetasTorneoFila,
} from "@/lib/api";

type Props = {
  goles: GoleadorTorneoFila[];
  asistencias: AsistenteTorneoFila[];
  tarjetas: TarjetasTorneoFila[];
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
    <div className="flex min-h-[200px] flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-gradient-to-b from-white/[0.04] to-black/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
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

export default async function DataRoomRankingsTresColumnas({
  goles,
  asistencias,
  tarjetas,
}: Props) {
  const t = await getTranslations("DataRoom.goleadores");

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(17rem,1.35fr)]">
      <PanelRanking
        titulo={t("columnas.goles")}
        emoji="⚽"
        accentClass="bg-emerald-500/[0.08]"
      >
        {goles.length === 0 ? (
          <p className="px-4 py-6 text-sm text-slate-500">{t("tabla.vacio_columna")}</p>
        ) : (
          <table className="w-full min-w-[200px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/5 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2 font-medium">{t("tabla.jugador")}</th>
                <th className="hidden px-2 py-2 font-medium sm:table-cell">
                  {t("tabla.seleccion")}
                </th>
                <th className="px-2 py-2 text-center font-medium">{t("tabla.goles")}</th>
                <th className="px-2 py-2 text-center font-medium text-slate-600">
                  {t("tabla.partidos")}
                </th>
              </tr>
            </thead>
            <tbody>
              {goles.map((row, i) => {
                const href = filaJugadorHref(row.seleccion_slug, row.jugador_id);
                return (
                  <tr
                    key={`g-${row.api_football_id}-${i}`}
                    className="border-b border-white/[0.04] transition hover:bg-white/[0.03]"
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
        )}
      </PanelRanking>

      <PanelRanking
        titulo={t("columnas.asistencias")}
        emoji="🅰️"
        accentClass="bg-sky-500/[0.08]"
      >
        {asistencias.length === 0 ? (
          <p className="px-4 py-6 text-sm text-slate-500">{t("tabla.vacio_columna")}</p>
        ) : (
          <table className="w-full min-w-[200px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/5 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2 font-medium">{t("tabla.jugador")}</th>
                <th className="hidden px-2 py-2 font-medium sm:table-cell">
                  {t("tabla.seleccion")}
                </th>
                <th className="px-2 py-2 text-center font-medium">
                  {t("tabla.asistencias")}
                </th>
                <th className="px-2 py-2 text-center font-medium text-slate-600">
                  {t("tabla.partidos")}
                </th>
              </tr>
            </thead>
            <tbody>
              {asistencias.map((row, i) => {
                const href = filaJugadorHref(row.seleccion_slug, row.jugador_id);
                return (
                  <tr
                    key={`a-${row.api_football_id}-${i}`}
                    className="border-b border-white/[0.04] transition hover:bg-white/[0.03]"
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
        )}
      </PanelRanking>

      <PanelRanking
        titulo={t("columnas.tarjetas")}
        emoji="📋"
        accentClass="bg-amber-500/[0.08]"
      >
        {tarjetas.length === 0 ? (
          <p className="px-4 py-6 text-sm text-slate-500">{t("tabla.vacio_columna")}</p>
        ) : (
          <table className="w-full min-w-[17rem] table-fixed text-left text-xs">
            <thead>
              <tr className="border-b border-white/5 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2 font-medium">{t("tabla.jugador")}</th>
                <th className="hidden w-[26%] px-2 py-2 font-medium xl:table-cell">
                  {t("tabla.seleccion")}
                </th>
                <th className="w-11 shrink-0 px-1.5 py-2 text-center font-medium text-amber-200/90">
                  {t("tabla.amarillas")}
                </th>
                <th className="w-11 shrink-0 px-1.5 py-2 text-center font-medium text-red-300/90">
                  {t("tabla.rojas")}
                </th>
              </tr>
            </thead>
            <tbody>
              {tarjetas.map((row, i) => {
                const href = filaJugadorHref(row.seleccion_slug, row.jugador_id);
                return (
                  <tr
                    key={`d-${row.api_football_id}-${i}`}
                    className="border-b border-white/[0.04] transition hover:bg-white/[0.03]"
                  >
                    <td className="max-w-0 px-3 py-2.5">
                      <CeldaNombreJugador
                        indice={i + 1}
                        nombre={row.nombre}
                        fotoUrl={row.foto_url}
                        dorsal={row.dorsal}
                        href={href}
                      />
                    </td>
                    <td className="hidden max-w-0 truncate px-2 py-2.5 text-slate-500 xl:table-cell">
                      {row.seleccion_nombre}
                    </td>
                    <td className="w-11 shrink-0 px-1.5 py-2.5 text-center font-mono text-sm font-semibold tabular-nums text-amber-200/90">
                      {row.amarillas}
                    </td>
                    <td className="w-11 shrink-0 px-1.5 py-2.5 text-center font-mono text-sm font-semibold tabular-nums text-red-300/85">
                      {row.rojas}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </PanelRanking>
    </div>
  );
}

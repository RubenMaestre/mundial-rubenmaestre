"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type { PartidoLista } from "@/lib/api";
import { formatearHora } from "@/lib/fechas";
import { emojiBandera } from "@/lib/banderas";

const ZONA = "Europe/Madrid";

function fechaPartidoCorta(iso: string | null, locale: string): string {
  if (!iso) return "—";
  const loc = locale.toLowerCase().startsWith("es") ? "es-ES" : "en-GB";
  const d = new Date(iso);
  const dia = d.toLocaleDateString(loc, { timeZone: ZONA, day: "numeric" });
  const mes = d.toLocaleDateString(loc, { timeZone: ZONA, month: "long" });
  return `${dia} ${mes}`;
}

type Props = {
  partidos: PartidoLista[];
  locale: string;
};

export default function PartidosGrupoPorJornada({ partidos, locale }: Props) {
  const t = useTranslations("Clasificaciones");
  const [jornadaActiva, setJornadaActiva] = useState<1 | 2 | 3>(1);

  const porJornada = useMemo(() => {
    const map: Record<1 | 2 | 3, PartidoLista[]> = { 1: [], 2: [], 3: [] };
    for (const p of partidos) {
      const j = p.jornada;
      if (j === 1 || j === 2 || j === 3) {
        map[j].push(p);
      }
    }
    for (const k of [1, 2, 3] as const) {
      map[k].sort((a, b) => {
        const ta = a.fecha_hora_espana ?? "";
        const tb = b.fecha_hora_espana ?? "";
        return ta.localeCompare(tb) || a.numero_partido - b.numero_partido;
      });
    }
    return map;
  }, [partidos]);

  const lista = porJornada[jornadaActiva];
  const hayAlguno = partidos.length > 0;

  if (!hayAlguno) {
    return (
      <div className="tarjeta-mundial border border-dashed border-white/10 bg-white/[0.02] px-5 py-10 text-center">
        <p className="text-sm font-light text-slate-400">{t("vacio_partidos")}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-gradient-to-b from-white/[0.05] to-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
      <div className="flex flex-wrap gap-1 border-b border-white/10 bg-black/20 p-1.5">
        {([1, 2, 3] as const).map((j) => {
          const count = porJornada[j].length;
          const activa = jornadaActiva === j;
          return (
            <button
              key={j}
              type="button"
              onClick={() => setJornadaActiva(j)}
              className={`min-w-[7.5rem] flex-1 rounded-lg px-3 py-2.5 text-center transition ${
                activa
                  ? "bg-mundial-cyan/15 text-white shadow-[0_0_0_1px_rgba(34,211,238,0.35)]"
                  : "text-slate-500 hover:bg-white/[0.04] hover:text-slate-300"
              }`}
            >
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em]">
                {t("jornada", { n: j })}
              </span>
              <span className="mt-0.5 block text-[11px] font-light text-slate-500">
                {t("partidos_en_jornada", { count })}
              </span>
            </button>
          );
        })}
      </div>

      <ul className="divide-y divide-white/[0.06]">
        {lista.length === 0 ? (
          <li className="px-5 py-10 text-center text-sm font-light text-slate-500">
            {t("vacio_jornada")}
          </li>
        ) : (
          lista.map((p) => {
            const finalOlive =
              p.estado === "finalizado" || p.estado === "en_directo";
            const gl = p.goles_local ?? 0;
            const gv = p.goles_visitante ?? 0;
            const marcador =
              finalOlive && p.goles_local != null && p.goles_visitante != null
                ? `${gl}–${gv}`
                : null;
            const fechaTxt = fechaPartidoCorta(p.fecha_hora_espana, locale);
            const horaTxt = formatearHora(p.fecha_hora_espana, locale);

            return (
              <li key={p.id}>
                <Link
                  href={`/partidos/${p.numero_partido}`}
                  className="group flex flex-col gap-3 px-4 py-4 transition hover:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
                    <div className="flex min-w-0 flex-1 items-center justify-between gap-2 sm:justify-end sm:pr-2">
                      <span className="truncate text-right text-sm font-medium text-slate-100 sm:max-w-[42%]">
                        {p.seleccion_local_nombre}
                      </span>
                      <span className="shrink-0 text-lg leading-none opacity-90" aria-hidden>
                        {p.seleccion_local_bandera ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.seleccion_local_bandera}
                            alt=""
                            className="h-4 w-6 object-contain"
                          />
                        ) : (
                          emojiBandera(p.seleccion_local_codigo_iso)
                        )}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center justify-center sm:w-24">
                      {marcador != null ? (
                        <span className="rounded-md border border-amber-400/25 bg-amber-500/10 px-3 py-1.5 font-mono text-sm font-bold tabular-nums tracking-tight text-amber-100">
                          {marcador}
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">
                          vs
                        </span>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 items-center justify-between gap-2 sm:pl-2">
                      <span className="shrink-0 text-lg leading-none opacity-90" aria-hidden>
                        {p.seleccion_visitante_bandera ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.seleccion_visitante_bandera}
                            alt=""
                            className="h-4 w-6 object-contain"
                          />
                        ) : (
                          emojiBandera(p.seleccion_visitante_codigo_iso)
                        )}
                      </span>
                      <span className="truncate text-left text-sm font-medium text-slate-100 sm:max-w-[42%]">
                        {p.seleccion_visitante_nombre}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 border-t border-white/5 pt-2 text-right sm:border-0 sm:pt-0 sm:text-right">
                    <p className="text-xs font-medium text-slate-400 group-hover:text-mundial-cyan/90">
                      {fechaTxt}
                      <span className="mx-1.5 text-slate-600">·</span>
                      {horaTxt}
                    </p>
                    <p className="mt-0.5 text-[10px] font-light uppercase tracking-wider text-slate-600">
                      {t("partido_numero", { n: p.numero_partido })}
                      <span className="mx-1.5">·</span>
                      {p.estado_etiqueta}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}

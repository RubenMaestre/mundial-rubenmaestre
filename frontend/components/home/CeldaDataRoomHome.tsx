"use client";

import { BarChart3, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";

import { Link } from "@/i18n/navigation";
import {
  type GoleadorTorneoFila,
  type ResumenTorneo,
  obtenerGoleadoresDataRoom,
  obtenerResumenTorneo,
} from "@/lib/api";

const REFRESH_MS = 60_000;

function sumaGolesJugadores(filas: GoleadorTorneoFila[]): number {
  return filas.reduce((acc, g) => acc + (Number.isFinite(g.goles) ? g.goles : 0), 0);
}

type Props = {
  retraso?: number;
};

export default function CeldaDataRoomHome({ retraso = 0.42 }: Props) {
  const t = useTranslations("Home.modulos");

  const [resumen, setResumen] = useState<ResumenTorneo | null>(null);
  const [goleadores, setGoleadores] = useState<GoleadorTorneoFila[]>([]);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    const [r, g] = await Promise.all([
      obtenerResumenTorneo(),
      obtenerGoleadoresDataRoom(),
    ]);
    setResumen(r);
    setGoleadores(g?.goles ?? []);
    setCargando(false);
  }, []);

  useEffect(() => {
    let activo = true;
    void cargar();
    const id = window.setInterval(() => {
      if (activo) void cargar();
    }, REFRESH_MS);
    return () => {
      activo = false;
      window.clearInterval(id);
    };
  }, [cargar]);

  const totalGoles = sumaGolesJugadores(goleadores);
  const podio = [...goleadores.slice(0, 3)];
  while (podio.length < 3) {
    podio.push({
      jugador_id: null,
      api_football_id: -podio.length - 1,
      nombre: "",
      seleccion_slug: "",
      seleccion_nombre: "",
      goles: 0,
      partidos: 0,
      minutos: 0,
      foto_url: "",
      dorsal: null,
    });
  }

  const partidos = resumen?.partidos ?? 0;
  const partidosJugados = resumen?.partidos_jugados ?? 0;
  const selecciones = resumen?.selecciones ?? 0;
  const gGoles = resumen?.grupo_max_goles;
  const gTarj = resumen?.grupo_max_tarjetas;

  const kpis = [
    { clave: "partidos" as const, valor: partidos },
    { clave: "partidos_jugados" as const, valor: partidosJugados },
    { clave: "selecciones" as const, valor: selecciones },
    { clave: "goles" as const, valor: totalGoles },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.8,
        delay: retraso,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <div className="modulo-hud relative flex h-full min-h-[260px] flex-col gap-2.5 p-4 md:min-h-0 md:gap-3 md:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300">
            <BarChart3 className="h-5 w-5" aria-hidden />
          </div>
          <Link
            href="/data-room"
            className="text-slate-600 transition hover:text-home-cyan"
            aria-label={t("dataRoom.titulo")}
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-white">
          {t("dataRoom.titulo")}
        </h3>

        <div className="grid grid-cols-2 gap-2">
          {kpis.map(({ clave, valor }) => (
            <div
              key={clave}
              className="rounded-md border border-white/5 bg-black/20 px-2 py-2"
            >
              <p className="text-[9px] font-medium uppercase tracking-wider text-slate-500">
                {t(`dataRoom.kpi.${clave}`)}
              </p>
              <p
                className={`mt-0.5 text-lg font-bold tabular-nums leading-none ${
                  clave === "partidos_jugados" && valor > 0
                    ? "text-mundial-verde"
                    : "text-white"
                } ${cargando ? "opacity-50" : ""}`}
              >
                {cargando ? "…" : valor}
              </p>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 border-t border-white/5 pt-2 text-[10px] leading-tight">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <span className="shrink-0 font-medium uppercase tracking-wider text-slate-500">
              {t("dataRoom.grupo_goles")}
            </span>
            <span className="min-w-0 text-right text-slate-200">
              {gGoles?.slug ? (
                <>
                  <Link
                    href={`/grupos/${gGoles.slug}`}
                    className="font-medium text-white transition hover:text-home-cyan"
                  >
                    {gGoles.nombre}
                  </Link>
                  <span className="ml-1 tabular-nums text-home-cyan/90">{gGoles.valor}</span>
                </>
              ) : (
                <span className="text-slate-600">—</span>
              )}
            </span>
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <span className="shrink-0 font-medium uppercase tracking-wider text-slate-500">
              {t("dataRoom.grupo_tarjetas")}
            </span>
            <span className="min-w-0 text-right text-slate-200">
              {gTarj?.slug ? (
                <>
                  <Link
                    href={`/grupos/${gTarj.slug}`}
                    className="font-medium text-white transition hover:text-home-cyan"
                  >
                    {gTarj.nombre}
                  </Link>
                  <span className="ml-1 tabular-nums text-home-cyan/90">{gTarj.valor}</span>
                </>
              ) : (
                <span className="text-slate-600">—</span>
              )}
            </span>
          </div>
        </div>

        <div className="min-h-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            {t("dataRoom.goleadores")}
          </p>
          <div className="mt-2 overflow-x-auto overflow-y-hidden rounded-md border border-white/10">
            <table className="w-full min-w-[200px] text-left text-[11px]">
              <thead className="border-b border-white/10 bg-white/[0.03] text-[9px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-5 px-1.5 py-1.5 sm:px-2">{t("dataRoom.col_num")}</th>
                  <th className="px-1.5 py-1.5 sm:px-2">{t("dataRoom.col_jugador")}</th>
                  <th className="min-w-[3.5rem] px-1.5 py-1.5 sm:px-2">{t("dataRoom.col_seleccion")}</th>
                  <th className="w-7 px-1.5 py-1.5 text-right sm:px-2">{t("dataRoom.col_gol")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {podio.map((f, idx) => {
                  const rank = idx + 1;
                  const vacio = !f.nombre?.trim();
                  return (
                    <tr key={`${f.api_football_id}-${rank}`}>
                      <td className="px-1.5 py-1.5 font-mono text-slate-500 sm:px-2">{rank}</td>
                      <td className="max-w-[5rem] truncate px-1.5 py-1.5 font-medium text-white sm:max-w-[6rem] sm:px-2">
                        {vacio ? (
                          <span className="text-slate-600">—</span>
                        ) : f.jugador_id != null && f.seleccion_slug ? (
                          <Link
                            href={`/selecciones/${f.seleccion_slug}/jugadores/${f.jugador_id}`}
                            className="block truncate transition hover:text-home-cyan"
                          >
                            {f.nombre}
                          </Link>
                        ) : (
                          <span className="block truncate">{f.nombre}</span>
                        )}
                      </td>
                      <td className="max-w-[4rem] truncate px-1.5 py-1.5 text-slate-400 sm:max-w-[5.5rem] sm:px-2">
                        {vacio ? (
                          <span className="text-slate-600">—</span>
                        ) : f.seleccion_slug ? (
                          <Link
                            href={`/selecciones/${f.seleccion_slug}`}
                            className="block truncate transition hover:text-home-cyan"
                          >
                            {f.seleccion_nombre || f.seleccion_slug}
                          </Link>
                        ) : (
                          <span className="block truncate">{f.seleccion_nombre || "—"}</span>
                        )}
                      </td>
                      <td className="px-1.5 py-1.5 text-right tabular-nums font-semibold text-home-cyan/90 sm:px-2">
                        {vacio ? "0" : f.goles}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-auto border-t border-white/5 pt-2">
          <Link
            href="/data-room"
            className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-home-cyan transition hover:text-home-cyan/80"
          >
            {t("dataRoom.enlace")}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

import {
  BarChart2,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import DataRoomLaboratorio from "@/components/data-room/DataRoomLaboratorio";
import DataRoomRankingsTresColumnas from "@/components/data-room/DataRoomRankingsTresColumnas";
import { Link } from "@/i18n/navigation";
import {
  obtenerDataRoomInsights,
  obtenerGoleadoresDataRoom,
  obtenerResumenTorneo,
} from "@/lib/api";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return {
    title: locale === "es" ? "Data Room" : "Data Room",
  };
}

export default async function PaginaDataRoom({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("DataRoom");
  const ti = await getTranslations("DataRoom.insights");
  const tiKo = await getTranslations("DataRoom.insights_eliminatorias");

  const [resumen, rankingsResp, insights] = await Promise.all([
    obtenerResumenTorneo(),
    obtenerGoleadoresDataRoom(),
    obtenerDataRoomInsights(),
  ]);
  const filasGoles = rankingsResp?.goles ?? [];
  const filasAsistencias = rankingsResp?.asistencias ?? [];
  const filasTarjetas = rankingsResp?.tarjetas ?? [];

  const te = (key: string, values?: Record<string, string | number | Date>) =>
    ti(key, values);
  const teKo = (key: string, values?: Record<string, string | number | Date>) =>
    tiKo(key, values);

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 md:px-10 md:py-12">
      <header className="mb-8">
        <p className="text-xs font-light uppercase tracking-[0.25em] text-mundial-cyan/80">
          {t("etiqueta")}
        </p>
        <h1 className="mt-2 flex flex-wrap items-center gap-3 text-3xl font-bold tracking-tight text-white md:text-4xl">
          {t("titulo")}
          <BarChart2 className="h-8 w-8 text-mundial-acento/80" aria-hidden />
        </h1>
      </header>

      {resumen && resumen.partidos > 0 ? (
        <div className="tarjeta-mundial mb-8 grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">
              {t("stats.partidos")}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-white">
              {resumen.partidos}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">
              {t("stats.selecciones")}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-white">
              {resumen.selecciones}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">
              {t("stats.estadios")}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-white">
              {resumen.estadios}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">
              {t("stats.partidos_jugados")}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-white">
              {resumen.partidos_jugados}
            </p>
          </div>
        </div>
      ) : null}

      {insights ? (
        <DataRoomLaboratorio data={insights} te={te} teKo={teKo} locale={locale} />
      ) : null}

      <section className="mb-10">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-[0.14em] text-slate-400">
          {t("goleadores.titulo_seccion")}
        </h2>
        <DataRoomRankingsTresColumnas
          goles={filasGoles}
          asistencias={filasAsistencias}
          tarjetas={filasTarjetas}
        />
      </section>

      <section>
        <h2 className="mb-4 text-sm font-medium uppercase tracking-[0.14em] text-slate-400">
          {t("disponible.titulo")}
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/clasificaciones"
            className="rounded-lg border border-white/10 bg-mundial-fondo-sec/50 px-4 py-2.5 text-sm text-slate-300 transition hover:border-mundial-acento/40 hover:text-white"
          >
            {t("disponible.clasificaciones")}
          </Link>
          <Link
            href="/calendario"
            className="rounded-lg border border-white/10 bg-mundial-fondo-sec/50 px-4 py-2.5 text-sm text-slate-300 transition hover:border-mundial-acento/40 hover:text-white"
          >
            {t("disponible.calendario")}
          </Link>
          <Link
            href="/selecciones"
            className="rounded-lg border border-white/10 bg-mundial-fondo-sec/50 px-4 py-2.5 text-sm text-slate-300 transition hover:border-mundial-acento/40 hover:text-white"
          >
            {t("disponible.selecciones")}
          </Link>
        </div>
      </section>
    </main>
  );
}

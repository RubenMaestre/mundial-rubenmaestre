import { ArrowRight, Flag } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import HubEspanaPartidosVivoClient from "@/components/espana/HubEspanaPartidosVivoClient";
import { Link } from "@/i18n/navigation";
import {
  obtenerClasificacion,
  obtenerPartidos,
  obtenerSeleccionDetalle,
  obtenerSeleccionEspana,
} from "@/lib/api";
import { emojiBandera, srcBanderaSeleccion } from "@/lib/banderas";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return {
    title: locale === "es" ? "España — Hub" : "Spain — Hub",
  };
}

export default async function PaginaHubEspana({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Espana");
  const tCal = await getTranslations("Calendario.tarjeta");
  const tTabla = await getTranslations("Clasificaciones.tabla");

  const resumen = await obtenerSeleccionEspana();
  const slug = resumen?.slug ?? "espana";

  const [detalle, proximos, todos, clasificacionGrupo] = await Promise.all([
    obtenerSeleccionDetalle(slug),
    obtenerPartidos({ espana: true, proximos: true }),
    obtenerPartidos({ espana: true }),
    resumen?.grupo_slug
      ? obtenerClasificacion(resumen.grupo_slug)
      : Promise.resolve(null),
  ]);

  const proximoPartido =
    proximos?.find((p) => p.estado === "en_directo") ??
    proximos?.[0] ??
    null;

  const partidosRestantes = (todos ?? []).filter(
    (p) => p.id !== proximoPartido?.id,
  );

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 md:px-10 md:py-12">
      <header className="relative mb-10 overflow-hidden rounded-2xl border border-home-cyan/20 bg-gradient-to-br from-home-fondo-2 via-mundial-fondo-sec to-home-fondo-1 p-8 md:p-10">
        <div
          className="pointer-events-none absolute -right-16 top-0 h-64 w-64 rounded-full bg-home-cyan/10 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-wrap items-center gap-6">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-home-cyan/30 bg-home-cyan/10 text-5xl">
            {srcBanderaSeleccion(detalle?.codigo_iso ?? "es", detalle?.bandera) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={srcBanderaSeleccion(detalle?.codigo_iso ?? "es", detalle?.bandera)!}
                alt=""
                className="h-12 w-12 object-contain"
              />
            ) : (
              <span aria-hidden>{emojiBandera("ES")}</span>
            )}
          </div>
          <div>
            <p className="flex items-center gap-2 text-xs font-light uppercase tracking-[0.3em] text-home-cyan/90">
              <Flag className="h-3.5 w-3.5" aria-hidden />
              {t("etiqueta")}
            </p>
            <h1 className="mt-2 text-3xl font-black uppercase tracking-tight text-white md:text-5xl">
              {t("titulo")}
            </h1>
            <p className="mt-3 max-w-xl text-sm font-light leading-relaxed text-slate-400">
              {t("subtitulo")}
            </p>
          </div>
        </div>

        <div className="relative mt-8 flex flex-wrap gap-3">
          <Link
            href="/calendario?espana=true"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:border-home-cyan/30 hover:text-white"
          >
            {t("enlaces.calendario")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          {resumen ? (
            <Link
              href={`/selecciones/${slug}`}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:border-home-cyan/30 hover:text-white"
            >
              {t("enlaces.ficha")}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : null}
          {resumen?.grupo_slug ? (
            <Link
              href={`/clasificaciones?grupo=${resumen.grupo_slug}`}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:border-home-cyan/30 hover:text-white"
            >
              {t("enlaces.grupo")}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : null}
          <Link
            href="/espana/plantilla"
            className="inline-flex items-center gap-1 rounded-lg border border-home-cyan/25 bg-home-cyan/10 px-4 py-2 text-sm text-home-cyan transition hover:border-home-cyan/40 hover:text-white"
          >
            {t("enlaces.plantilla")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </header>

      <HubEspanaPartidosVivoClient
        locale={locale}
        slug={slug}
        grupoSlug={resumen?.grupo_slug ?? null}
        proximoInicial={proximoPartido}
        restantesInicial={partidosRestantes}
        clasificacionInicial={clasificacionGrupo}
        etiquetasProximo={{
          titulo: t("proximo.titulo"),
          sinPartido: t("proximo.sin_partido"),
          verPartido: tCal("ver_partido"),
          enDirecto: tCal("en_directo"),
          vs: t("proximo.vs"),
        }}
        etiquetasTabla={{
          pos: tTabla("pos"),
          seleccion: tTabla("seleccion"),
          pj: tTabla("pj"),
          g: tTabla("g"),
          e: tTabla("e"),
          p: tTabla("p"),
          gf: tTabla("gf"),
          gc: tTabla("gc"),
          dg: tTabla("dg"),
          pts: tTabla("pts"),
        }}
        tituloClasificacion={t("clasificacion_grupo", {
          grupo: resumen?.grupo_nombre ?? "",
        })}
        tituloPartidosRestantes={t("partidos.titulo")}
        editorialSinTabla={
          clasificacionGrupo && clasificacionGrupo.length > 0
            ? undefined
            : {
                titulo: t("editorial.titulo"),
                cuerpo: detalle?.descripcion?.trim() || t("editorial.placeholder"),
              }
        }
      />

      {!resumen && !proximoPartido && !todos?.length ? (
        <div className="tarjeta-mundial mt-8 px-6 py-12 text-center">
          <p className="text-sm font-light text-slate-400">{t("vacio.mensaje")}</p>
        </div>
      ) : null}
    </main>
  );
}

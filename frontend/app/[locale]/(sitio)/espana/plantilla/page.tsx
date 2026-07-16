import { ArrowLeft, Flag, Users } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import PlantillaSeleccion from "@/components/selecciones/PlantillaSeleccion";
import { Link } from "@/i18n/navigation";
import { obtenerSeleccionDetalle, obtenerSeleccionEspana } from "@/lib/api";
import { cargarTraduccionesPlantillaSeleccion } from "@/lib/plantillaSeleccionServer";
import { emojiBandera, srcBanderaSeleccion } from "@/lib/banderas";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return {
    title:
      locale === "es"
        ? "España — Plantilla"
        : "Spain — Squad",
  };
}

export default async function PaginaHubEspanaPlantilla({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Espana");
  const tPlantillaPag = await getTranslations("Espana.plantilla_pagina");

  const resumen = await obtenerSeleccionEspana();
  const slug = resumen?.slug ?? "espana";

  const [detalle, tradPlantilla] = await Promise.all([
    obtenerSeleccionDetalle(slug),
    cargarTraduccionesPlantillaSeleccion(),
  ]);

  const jugadores = detalle?.jugadores ?? [];

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 md:px-10 md:py-12">
      <Link
        href={`/selecciones/${slug}`}
        className="mb-8 inline-flex items-center gap-2 text-sm font-light text-slate-400 transition hover:text-home-cyan"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {tPlantillaPag("volver_hub")}
      </Link>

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
              <Users className="h-3.5 w-3.5" aria-hidden />
              {t("etiqueta")}
            </p>
            <h1 className="mt-2 text-3xl font-black uppercase tracking-tight text-white md:text-4xl">
              {tPlantillaPag("titulo")}
            </h1>
            <p className="mt-3 max-w-2xl text-sm font-light leading-relaxed text-slate-400">
              {tPlantillaPag("subtitulo")}
            </p>
          </div>
        </div>

        <div className="relative mt-8 flex flex-wrap gap-3">
          <Link
            href={`/selecciones/${slug}`}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:border-home-cyan/30 hover:text-white"
          >
            <Flag className="h-4 w-4" aria-hidden />
            {t("titulo")}
          </Link>
          <Link
            href="/calendario?espana=true"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:border-home-cyan/30 hover:text-white"
          >
            {t("enlaces.calendario")}
          </Link>
          <Link
            href={`/selecciones/${slug}`}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:border-home-cyan/30 hover:text-white"
          >
            {t("enlaces.ficha")}
          </Link>
          {resumen?.grupo_slug ? (
            <Link
              href={`/clasificaciones?grupo=${resumen.grupo_slug}`}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:border-home-cyan/30 hover:text-white"
            >
              {t("enlaces.grupo")}
            </Link>
          ) : null}
        </div>
      </header>

      <PlantillaSeleccion
        seleccionSlug={slug}
        jugadores={jugadores}
        etiquetas={tradPlantilla.buildEtiquetas(jugadores.length)}
        etiquetaPosicion={tradPlantilla.etiquetaPosicion}
      />
    </main>
  );
}

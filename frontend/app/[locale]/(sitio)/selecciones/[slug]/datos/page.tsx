import { ArrowLeft, Calendar } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import ListaPartidosPorDia from "@/components/calendario/ListaPartidosPorDia";
import TablaGoleadoresTorneo from "@/components/data-room/TablaGoleadoresTorneo";
import { Link } from "@/i18n/navigation";
import {
  obtenerGoleadoresTorneoSeleccion,
  obtenerPartidos,
  obtenerSeleccionDetalle,
} from "@/lib/api";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug, locale } = await params;
  const sel = await obtenerSeleccionDetalle(slug);
  const t = await getTranslations({ locale, namespace: "Selecciones.datos" });
  if (!sel) {
    return { title: locale === "es" ? "Selección" : "Team" };
  }
  return {
    title: t("meta_titulo", { seleccion: sel.nombre }),
  };
}

export default async function PaginaDatosSeleccion({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Selecciones.datos");
  const tCal = await getTranslations("Calendario.tarjeta");
  const tLista = await getTranslations("Calendario.lista");
  const tCalendario = await getTranslations("Calendario");

  const seleccion = await obtenerSeleccionDetalle(slug);
  if (!seleccion) notFound();

  const [goleadoresResp, partidos] = await Promise.all([
    obtenerGoleadoresTorneoSeleccion(slug, 40),
    obtenerPartidos({ seleccion: slug }),
  ]);

  const filas = goleadoresResp?.goleadores ?? [];
  const partidosMostrar = (partidos ?? []).slice(0, 8);

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 md:px-10 md:py-12">
      <Link
        href={`/selecciones/${slug}`}
        className="mb-8 inline-flex items-center gap-2 text-sm font-light text-slate-400 transition hover:text-mundial-acento"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t("volver")}
      </Link>

      <header className="mb-10">
        <p className="text-xs font-light uppercase tracking-[0.25em] text-mundial-cyan/80">
          {seleccion.nombre}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white md:text-4xl">
          {t("titulo")}
        </h1>
        <p className="mt-3 max-w-2xl text-sm font-light leading-relaxed text-slate-400 md:text-base">
          {t("subtitulo")}
        </p>
      </header>

      <section className="mb-12">
        <h2 className="mb-1 text-lg font-bold text-white">{t("goleadores_titulo")}</h2>
        <p className="mb-4 text-xs font-light text-slate-500">{t("goleadores_sub")}</p>
        <TablaGoleadoresTorneo
          filas={filas}
          etiquetas={{
            vacio: t("tabla.vacio"),
            jugador: t("tabla.jugador"),
            seleccion: t("tabla.seleccion"),
            goles: t("tabla.goles"),
            partidos: t("tabla.partidos"),
            minutos: t("tabla.minutos"),
            dorsal: t("tabla.dorsal"),
          }}
        />
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-lg font-bold text-white">{t("partidos_titulo")}</h2>
          <Link
            href={`/calendario?seleccion=${slug}`}
            className="inline-flex items-center gap-1 text-sm text-mundial-cyan hover:text-mundial-acento"
          >
            <Calendar className="h-4 w-4" aria-hidden />
            {t("ver_calendario")}
          </Link>
        </div>
        {partidosMostrar.length === 0 ? (
          <p className="tarjeta-mundial p-6 text-sm font-light text-slate-400">{t("sin_partidos")}</p>
        ) : (
          <ListaPartidosPorDia
            partidos={partidosMostrar}
            locale={locale}
            etiquetas={{
              estadio: tCal("estadio"),
              tv: tCal("tv"),
              partidoAbiertoTve: tCal("partido_abierto_tve"),
              prefijoPartidoNumerado: tCal("prefijo_partido_numerado"),
              verPartido: tCal("ver_partido"),
              enDirecto: tCal("en_directo"),
              sinFecha: tLista("sin_fecha"),
              rtveLogoAlt: tCal("rtve_logo_alt"),
              previa: tCal("previa"),
              enJuego: tCal("en_juego"),
              minuto: tCal("minuto"),
              etiquetaProgramado: tCal("etiqueta_programado"),
              etiquetaFinalizado: tCal("etiqueta_finalizado"),
              traducirCalendario: (key) => tCalendario(key),
              contadorPartidosDia: (count) =>
                tLista("contador_partidos_dia", { count }),
            }}
          />
        )}
      </section>
    </main>
  );
}

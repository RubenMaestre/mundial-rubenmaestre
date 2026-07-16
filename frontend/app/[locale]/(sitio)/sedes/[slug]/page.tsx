import { ArrowLeft, Calendar, MapPin, Trophy, Users } from "lucide-react";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import MapaSedes from "@/components/sedes/MapaSedes";
import SedesSugeridasDescubrir from "@/components/sedes/SedesSugeridasDescubrir";
import SeleccionesQueJueganEnSede from "@/components/sedes/SeleccionesQueJueganEnSede";
import { Link } from "@/i18n/navigation";
import { obtenerSedeDetalle, obtenerSedes } from "@/lib/api";
import { elegirSedesSugeridas } from "@/lib/sedes-sugeridas";
import type { EstadioResumen } from "@/lib/api";
import { emojiBandera } from "@/lib/banderas";

type Props = { params: Promise<{ locale: string; slug: string }> };

/** `next/image` puede fallar en SSR con rutas `/...` si el fichero no existe en `public/`. HTTPS remotas (p. ej. Wikimedia) sí están permitidas en `next.config`. */
function imagenConNextImage(src: string): boolean {
  return src.startsWith("https://");
}

function etiquetaFaseMundial(
  t: Awaited<ReturnType<typeof getTranslations>>,
  code: string,
): string {
  switch (code) {
    case "grupos":
      return t("fases.grupos");
    case "dieciseisavos":
      return t("fases.dieciseisavos");
    case "octavos":
      return t("fases.octavos");
    case "cuartos":
      return t("fases.cuartos");
    case "semifinal":
      return t("fases.semifinal");
    case "final":
      return t("fases.final");
    default:
      return code;
  }
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const sede = await obtenerSedeDetalle(slug);
  return { title: sede?.nombre ?? "Sede" };
}

export default async function PaginaDetalleSede({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Sedes.detalle");

  const sede = await obtenerSedeDetalle(slug);
  if (!sede) notFound();

  const estadio: EstadioResumen | null = sede.estadios[0] ?? null;
  const todasSedes = (await obtenerSedes()) ?? [];
  const sedesMapa =
    todasSedes.length > 0
      ? todasSedes
      : [
          {
            id: sede.id,
            nombre: sede.nombre,
            slug: sede.slug,
            ciudad_principal: sede.ciudad_principal,
            ciudad_estadio: sede.ciudad_estadio,
            region_estado: sede.region_estado,
            pais_nombre: sede.pais.nombre,
            codigo_pais: sede.codigo_pais,
            pais_codigo_iso: sede.codigo_pais,
            latitud: sede.latitud,
            longitud: sede.longitud,
            zona_horaria: sede.zona_horaria,
            descripcion: sede.descripcion,
            imagen_principal: sede.imagen_principal,
            activa: sede.activa,
            estadio_slug: estadio?.slug ?? null,
            estadio_nombre: estadio?.nombre ?? null,
            estadio_capacidad: estadio?.capacidad ?? null,
            estadio_imagen: estadio?.imagen_principal ?? null,
            es_sede_final: estadio?.es_sede_final ?? false,
            es_sede_inaugural: estadio?.es_sede_inaugural ?? false,
            fase_maxima: estadio?.fase_maxima ?? null,
          },
        ];

  const imgSede = sede.imagen_principal?.trim();
  const imgEstadio = estadio?.imagen_principal?.trim();
  const imagenPortada = imgSede || imgEstadio || null;

  const sedesSugeridas = elegirSedesSugeridas(todasSedes, slug, 6);

  const coordsSedeDistintas =
    estadio &&
    sede.latitud &&
    sede.longitud &&
    estadio.latitud &&
    estadio.longitud &&
    (Number(sede.latitud).toFixed(2) !== Number(estadio.latitud).toFixed(2) ||
      Number(sede.longitud).toFixed(2) !== Number(estadio.longitud).toFixed(2));

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 md:px-10 md:py-12">
      <Link
        href="/sedes"
        className="mb-8 inline-flex items-center gap-2 text-sm font-light text-slate-400 transition hover:text-mundial-acento"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t("volver")}
      </Link>

      {imagenPortada ? (
        <div className="relative mb-10 aspect-[5/3] w-full max-w-full overflow-hidden rounded-xl border border-white/10 bg-white/5">
          {imagenConNextImage(imagenPortada) ? (
            <Image
              src={imagenPortada}
              alt=""
              fill
              className="object-cover object-center"
              sizes="(max-width: 1440px) 100vw, 1440px"
              priority
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- rutas locales / legacy sin asset en public
            <img
              src={imagenPortada}
              alt=""
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          )}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-home-fondo-1/90 via-transparent to-transparent"
            aria-hidden
          />
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <p className="text-xs font-light uppercase tracking-wider text-slate-500">
            <span aria-hidden>{emojiBandera(sede.pais.codigo_iso)}</span>{" "}
            {sede.ciudad_principal}
            {sede.region_estado ? ` · ${sede.region_estado}` : ""} · {sede.pais.nombre}
          </p>
          <h1 className="mt-2 text-3xl font-bold text-white">{sede.nombre}</h1>

          {estadio ? (
            <div className="tarjeta-mundial mt-6 overflow-hidden">
              {estadio.imagen_principal &&
              imagenPortada?.trim() !== estadio.imagen_principal.trim() ? (
                <div className="relative aspect-[5/3] w-full bg-white/5">
                  {imagenConNextImage(estadio.imagen_principal) ? (
                    <Image
                      src={estadio.imagen_principal}
                      alt={estadio.nombre}
                      fill
                      className="object-cover object-center"
                      sizes="(max-width: 720px) 100vw, 50vw"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={estadio.imagen_principal}
                      alt={estadio.nombre}
                      className="absolute inset-0 h-full w-full object-cover object-center"
                    />
                  )}
                </div>
              ) : null}
              <div className="p-5">
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  {t("estadio")}
                </p>
                <h2 className="mt-1 text-xl font-bold text-white">{estadio.nombre}</h2>
                {estadio.nombre_fifa ? (
                  <p className="mt-1 text-sm text-slate-400">{estadio.nombre_fifa}</p>
                ) : null}
              </div>
            </div>
          ) : null}

          <dl className="tarjeta-mundial mt-6 grid gap-4 p-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                {t("ficha_estadio")}
              </dt>
            </div>
            {estadio?.capacidad ? (
              <div>
                <dt className="flex items-center gap-1 text-xs uppercase tracking-wider text-slate-500">
                  <Users className="h-3.5 w-3.5" aria-hidden />
                  {t("capacidad")}
                </dt>
                <dd className="mt-1 text-lg font-bold text-white tabular-nums">
                  {estadio.capacidad.toLocaleString(locale === "es" ? "es-ES" : "en-US")}
                </dd>
              </div>
            ) : null}
            {estadio?.fase_maxima ? (
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">
                  {t("fase_maxima")}
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-200">
                  {etiquetaFaseMundial(t, estadio.fase_maxima)}
                </dd>
              </div>
            ) : null}
            {estadio?.anio_inauguracion ? (
              <div>
                <dt className="flex items-center gap-1 text-xs uppercase tracking-wider text-slate-500">
                  <Calendar className="h-3.5 w-3.5" aria-hidden />
                  {t("anio_inauguracion")}
                </dt>
                <dd className="mt-1 text-sm text-slate-300 tabular-nums">
                  {estadio.anio_inauguracion}
                </dd>
              </div>
            ) : null}
            {estadio?.superficie ? (
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">
                  {t("superficie")}
                </dt>
                <dd className="mt-1 text-sm text-slate-300">{estadio.superficie}</dd>
              </div>
            ) : null}
            {estadio?.equipo_local ? (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wider text-slate-500">
                  {t("equipo_local")}
                </dt>
                <dd className="mt-1 text-sm text-slate-300">{estadio.equipo_local}</dd>
              </div>
            ) : null}
            {estadio?.direccion ? (
              <div className="sm:col-span-2">
                <dt className="flex items-center gap-1 text-xs uppercase tracking-wider text-slate-500">
                  <MapPin className="h-3.5 w-3.5" aria-hidden />
                  {t("direccion")}
                </dt>
                <dd className="mt-1 text-sm leading-relaxed text-slate-300">
                  {estadio.direccion}
                </dd>
              </div>
            ) : null}
            {sede.latitud && sede.longitud ? (
              <div>
                <dt className="flex items-center gap-1 text-xs uppercase tracking-wider text-slate-500">
                  <MapPin className="h-3.5 w-3.5" aria-hidden />
                  {t("coordenadas")}
                </dt>
                <dd className="mt-1 text-sm text-slate-300 tabular-nums">
                  {Number(sede.latitud).toFixed(4)}°, {Number(sede.longitud).toFixed(4)}°
                </dd>
              </div>
            ) : null}
            {coordsSedeDistintas && estadio ? (
              <div>
                <dt className="flex items-center gap-1 text-xs uppercase tracking-wider text-slate-500">
                  <MapPin className="h-3.5 w-3.5" aria-hidden />
                  {t("coordenadas_recinto")}
                </dt>
                <dd className="mt-1 text-sm text-slate-300 tabular-nums">
                  {Number(estadio.latitud).toFixed(4)}°, {Number(estadio.longitud).toFixed(4)}°
                </dd>
              </div>
            ) : null}
            {sede.zona_horaria ? (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wider text-slate-500">
                  {t("zona_horaria")}
                </dt>
                <dd className="mt-1 text-sm text-slate-300">{sede.zona_horaria}</dd>
              </div>
            ) : null}
            {estadio?.es_sede_final ? (
              <div className="sm:col-span-2">
                <dt className="flex items-center gap-1 text-xs uppercase tracking-wider text-amber-500/80">
                  <Trophy className="h-3.5 w-3.5" aria-hidden />
                  {t("sede_final")}
                </dt>
              </div>
            ) : null}
            {estadio?.es_sede_inaugural ? (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wider text-sky-400/90">
                  {t("sede_inaugural")}
                </dt>
              </div>
            ) : null}
          </dl>

          {sede.descripcion ? (
            <div className="tarjeta-mundial mt-4 p-5">
              <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">
                {t("descripcion")}
              </h2>
              <p className="mt-2 text-sm font-light leading-relaxed text-slate-300">
                {sede.descripcion}
              </p>
            </div>
          ) : null}

          {sede.contexto_mundialista ? (
            <div className="tarjeta-mundial mt-4 p-5">
              <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">
                {t("contexto_mundialista")}
              </h2>
              <p className="mt-2 text-sm font-light leading-relaxed text-slate-300">
                {sede.contexto_mundialista}
              </p>
            </div>
          ) : null}

          {sede.clima_general ? (
            <div className="tarjeta-mundial mt-4 p-5">
              <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">
                {t("clima")}
              </h2>
              <p className="mt-2 text-sm font-light leading-relaxed text-slate-300">
                {sede.clima_general}
              </p>
            </div>
          ) : null}

          {estadio?.descripcion ? (
            <div className="tarjeta-mundial mt-4 p-5">
              <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">
                {t("descripcion_estadio")}
              </h2>
              <p className="mt-2 text-sm font-light leading-relaxed text-slate-300">
                {estadio.descripcion}
              </p>
            </div>
          ) : null}

          {estadio?.curiosidades ? (
            <div className="tarjeta-mundial mt-4 p-5">
              <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">
                {t("curiosidades")}
              </h2>
              <p className="mt-2 text-sm font-light leading-relaxed text-slate-300">
                {estadio.curiosidades}
              </p>
            </div>
          ) : null}
        </div>

        <div className="tarjeta-mundial overflow-hidden p-1">
          <div className="h-[min(400px,50vh)] w-full">
            <MapaSedes
              sedes={sedesMapa}
              seleccionado={sede.slug}
              mostrarPanel={false}
            />
          </div>
          <SeleccionesQueJueganEnSede
            titulo={t("selecciones_que_juegan")}
            selecciones={sede.selecciones_que_juegan}
          />
          <SedesSugeridasDescubrir
            sedes={sedesSugeridas}
            titulo={t("sedes_sugeridas_titulo")}
          />
        </div>
      </div>
    </main>
  );
}

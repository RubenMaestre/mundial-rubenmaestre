import { MapPin, Trophy } from "lucide-react";

import LogoRtveAbierto from "@/components/media/LogoRtveAbierto";
import { Link } from "@/i18n/navigation";
import type { PartidoLista } from "@/lib/api";
import {
  formatearHora,
  formatearHoraEnZona,
  textoDeltaVsMadrid,
} from "@/lib/fechas";

import FichaPartidoAccionesClient from "./FichaPartidoAccionesClient";

type Etiquetas = {
  horaEspana: string;
  etiquetaColumnaLocal: string;
  horaLocalSinDato: string;
  deltaIgual: string;
  deltaMenos: string;
  deltaMas: string;
  pieZonaIana?: string;
  verGrupo: string;
  verSede: string;
  jornadaGrupoSeparador: string;
  anadirCalendario: string;
  compartir: string;
  compartirEn: string;
  compartirCopiarEnlace: string;
  compartirX: string;
  compartirWhatsapp: string;
  compartirFacebook: string;
  compartirLinkedin: string;
  compartirNativo: string;
  copiado: string;
  compartirNoDisponible: string;
  rtveLogoAlt: string;
};

type Props = {
  partido: PartidoLista;
  locale: string;
  etiquetas: Etiquetas;
};

export default function FichaPartidoHero({ partido, locale, etiquetas }: Props) {
  const tituloShare = `${partido.seleccion_local_nombre} vs ${partido.seleccion_visitante_nombre}`;
  const horaEs = formatearHora(partido.fecha_hora_espana, locale);
  const zona = partido.zona_horaria_sede?.trim() ?? "";
  const horaLoc =
    zona && partido.fecha_hora_espana
      ? formatearHoraEnZona(partido.fecha_hora_espana, zona, locale)
      : null;
  const delta =
    zona && partido.fecha_hora_espana
      ? textoDeltaVsMadrid(partido.fecha_hora_espana, zona, locale, {
          igual: etiquetas.deltaIgual,
          menos: etiquetas.deltaMenos,
          mas: etiquetas.deltaMas,
        })
      : null;

  const lineaTorneo = [
    partido.jornada_etiqueta,
    partido.grupo_nombre,
  ]
    .filter(Boolean)
    .join(` ${etiquetas.jornadaGrupoSeparador} `);

  const etiquetaNum =
    locale === "es" ? `n.º ${partido.numero_partido}` : `No. ${partido.numero_partido}`;
  const textoCompartir = [
    tituloShare,
    etiquetaNum,
    partido.fase_etiqueta,
    lineaTorneo || null,
    partido.estado_etiqueta,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section className="relative rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-transparent px-5 py-8 md:px-10 md:py-10">
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        aria-hidden
      >
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-mundial-cyan/5 blur-3xl" />
      </div>

      <div className="relative z-[1]">
      <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-mundial-cyan/90">
        #{partido.numero_partido} · {partido.fase_etiqueta}
      </p>

      <h1 className="mt-8 flex flex-col items-center gap-6 text-center md:flex-row md:items-start md:justify-between md:gap-4 md:text-left">
        <span className="flex flex-1 flex-col items-center md:items-end">
          {partido.seleccion_local_bandera ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={partido.seleccion_local_bandera}
              alt=""
              className="h-14 w-14 object-contain md:h-16 md:w-16"
            />
          ) : null}
          <span className="mt-3 block text-2xl font-bold tracking-tight text-white md:text-3xl">
            {partido.seleccion_local_nombre}
          </span>
          <Link
            href={`/selecciones/${partido.seleccion_local_slug}`}
            className="mt-1 text-xs font-light text-mundial-acento/90 hover:text-mundial-acento"
          >
            {partido.seleccion_local_nombre} →
          </Link>
        </span>

        <span className="shrink-0 pt-0 text-lg font-light text-slate-600 md:pt-10 md:text-xl">
          vs
        </span>

        <span className="flex flex-1 flex-col items-center md:items-start">
          {partido.seleccion_visitante_bandera ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={partido.seleccion_visitante_bandera}
              alt=""
              className="h-14 w-14 object-contain md:h-16 md:w-16"
            />
          ) : null}
          <span className="mt-3 block text-2xl font-bold tracking-tight text-white md:text-3xl">
            {partido.seleccion_visitante_nombre}
          </span>
          <Link
            href={`/selecciones/${partido.seleccion_visitante_slug}`}
            className="mt-1 text-xs font-light text-mundial-acento/90 hover:text-mundial-acento"
          >
            {partido.seleccion_visitante_nombre} →
          </Link>
        </span>
      </h1>

      <div className="mt-10 grid gap-4 border-t border-white/10 pt-8 sm:grid-cols-2">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            {etiquetas.horaEspana}
          </p>
          <p className="mt-1 text-2xl font-light tabular-nums text-white">{horaEs}</p>
        </div>
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            {etiquetas.etiquetaColumnaLocal}
          </p>
          <p className="mt-1 text-2xl font-light tabular-nums text-white">
            {horaLoc ?? etiquetas.horaLocalSinDato}
          </p>
          {delta ? (
            <p className="mt-2 text-xs font-light leading-snug text-slate-400">{delta}</p>
          ) : null}
          {etiquetas.pieZonaIana ? (
            <p className="mt-1 font-mono text-[10px] leading-relaxed text-slate-600">
              {etiquetas.pieZonaIana}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-start gap-2 text-sm font-light text-slate-300">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-mundial-cyan/80" aria-hidden />
        <div>
          <p className="font-medium text-white">{partido.estadio_nombre}</p>
          <p className="text-slate-400">{partido.sede_nombre}</p>
        </div>
      </div>

      {lineaTorneo ? (
        <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <Trophy className="h-3.5 w-3.5 text-mundial-cyan/60" aria-hidden />
          {lineaTorneo}
        </p>
      ) : null}

      <div className="mt-4">
        <span
          className={`inline-flex rounded-md border px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${
            partido.estado === "en_directo"
              ? "border-mundial-verde/50 bg-mundial-verde/10 text-mundial-verde"
              : partido.estado === "finalizado"
                ? "border-white/10 bg-white/[0.04] text-slate-400"
                : partido.estado === "aplazado"
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
                  : "border-mundial-cyan/30 bg-mundial-cyan/5 text-mundial-cyan"
          }`}
        >
          {partido.estado_etiqueta}
        </span>
      </div>

      {partido.tv_rtve_abierto ? (
        <div className="mt-6 flex flex-col items-start gap-2 border-t border-white/5 pt-6 sm:flex-row sm:items-center sm:gap-4">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            RTVE
          </p>
          <LogoRtveAbierto variant="ficha" alt={etiquetas.rtveLogoAlt} />
          {partido.tv_espana ? (
            <span className="text-xs text-slate-500">{partido.tv_espana}</span>
          ) : null}
        </div>
      ) : null}

      <div className="mt-8 flex flex-col gap-4 border-t border-white/5 pt-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {partido.grupo_slug ? (
            <Link
              href={`/grupos/${partido.grupo_slug}`}
              className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-mundial-cyan/40 hover:text-white"
            >
              {etiquetas.verGrupo}
            </Link>
          ) : null}
          {partido.sede_slug ? (
            <Link
              href={`/sedes/${partido.sede_slug}`}
              className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-mundial-cyan/40 hover:text-white"
            >
              {etiquetas.verSede}
            </Link>
          ) : null}
        </div>
        <FichaPartidoAccionesClient
          tituloCalendario={tituloShare}
          textoCompartir={textoCompartir}
          fechaIso={partido.fecha_hora_espana}
          etiquetas={{
            anadirCalendario: etiquetas.anadirCalendario,
            compartir: etiquetas.compartir,
            compartirEn: etiquetas.compartirEn,
            compartirCopiarEnlace: etiquetas.compartirCopiarEnlace,
            compartirX: etiquetas.compartirX,
            compartirWhatsapp: etiquetas.compartirWhatsapp,
            compartirFacebook: etiquetas.compartirFacebook,
            compartirLinkedin: etiquetas.compartirLinkedin,
            compartirNativo: etiquetas.compartirNativo,
            copiado: etiquetas.copiado,
            compartirNoDisponible: etiquetas.compartirNoDisponible,
          }}
        />
      </div>
      </div>
    </section>
  );
}

import { MapPin } from "lucide-react";

import { Link } from "@/i18n/navigation";
import type { EstadioDetalle } from "@/lib/api";

type Etiquetas = {
  titulo: string;
  capacidad: string;
  espectadores: string;
  verFichaSede: string;
};

type Props = {
  estadio: EstadioDetalle;
  locale: string;
  etiquetas: Etiquetas;
};

export default function FichaPartidoBloqueSede({ estadio, locale, etiquetas }: Props) {
  const img = estadio.imagen_principal || estadio.imagen;
  const cap =
    estadio.capacidad != null
      ? estadio.capacidad.toLocaleString(locale === "es" ? "es-ES" : "en-GB")
      : null;
  const sedeSlug = estadio.sede.slug;

  return (
    <section aria-labelledby="ficha-sede-titulo">
      <h2
        id="ficha-sede-titulo"
        className="text-sm font-medium uppercase tracking-[0.14em] text-slate-400"
      >
        {etiquetas.titulo}
      </h2>
      <div className="tarjeta-mundial mt-4 overflow-hidden">
        {img ? (
          <div className="relative aspect-[21/9] w-full bg-mundial-fondo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />
          </div>
        ) : null}
        <div className="space-y-3 p-5 md:p-6">
          <h3 className="text-xl font-bold text-white">{estadio.nombre}</h3>
          {cap ? (
            <p className="text-sm text-slate-400">
              <span className="text-slate-500">{etiquetas.capacidad}: </span>
              <span className="font-medium text-slate-200">{cap}</span>{" "}
              {etiquetas.espectadores}
            </p>
          ) : null}
          <p className="flex items-start gap-2 text-sm font-light text-slate-300">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-mundial-cyan/70" aria-hidden />
            <span>
              {estadio.ciudad}
              <span className="text-slate-500"> · </span>
              {estadio.pais_nombre}
            </span>
          </p>
          <Link
            href={`/sedes/${sedeSlug}`}
            className="inline-flex rounded-lg border border-mundial-cyan/30 bg-mundial-cyan/5 px-4 py-2 text-xs font-medium text-mundial-cyan transition hover:border-mundial-cyan/60 hover:bg-mundial-cyan/10"
          >
            {etiquetas.verFichaSede} →
          </Link>
        </div>
      </div>
    </section>
  );
}

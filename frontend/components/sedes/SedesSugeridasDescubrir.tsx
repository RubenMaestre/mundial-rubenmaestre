import Image from "next/image";

import { Link } from "@/i18n/navigation";
import type { SedeLista } from "@/lib/api";
import { emojiBandera } from "@/lib/banderas";

function imagenConNextImage(src: string): boolean {
  return src.startsWith("https://");
}

type Props = {
  sedes: SedeLista[];
  titulo: string;
};

export default function SedesSugeridasDescubrir({ sedes, titulo }: Props) {
  if (sedes.length === 0) return null;

  return (
    <section
      className="border-t border-white/10 px-3 pb-5 pt-5 md:px-4"
      aria-labelledby="sedes-sugeridas-titulo"
    >
      <h3
        id="sedes-sugeridas-titulo"
        className="text-xs font-medium uppercase tracking-wider text-slate-500"
      >
        {titulo}
      </h3>

      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {sedes.map((s) => {
          const src =
            s.imagen_principal?.trim() || s.estadio_imagen?.trim() || null;
          const ubicacion = [s.ciudad_principal, s.region_estado].filter(Boolean).join(" · ");

          return (
            <li key={s.slug}>
              <Link
                href={`/sedes/${s.slug}`}
                className="group block overflow-hidden rounded-lg border border-white/10 bg-white/[0.03] transition hover:border-home-cyan/35 hover:bg-home-cyan/10"
              >
                {src ? (
                  <div className="relative aspect-[5/3] w-full bg-white/5">
                    {imagenConNextImage(src) ? (
                      <Image
                        src={src}
                        alt={s.nombre}
                        fill
                        className="object-cover object-center transition group-hover:opacity-95"
                        sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 220px"
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={src}
                        alt={s.nombre}
                        className="absolute inset-0 h-full w-full object-cover object-center transition group-hover:opacity-95"
                      />
                    )}
                  </div>
                ) : (
                  <div
                    className="flex aspect-[5/3] w-full items-center justify-center bg-gradient-to-br from-white/10 to-white/[0.02] text-slate-500"
                    aria-hidden
                  >
                    <span className="text-3xl">{emojiBandera(s.pais_codigo_iso)}</span>
                  </div>
                )}

                <div className="p-2.5 sm:p-3">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                    <span aria-hidden>{emojiBandera(s.pais_codigo_iso)}</span>{" "}
                    {ubicacion || s.ciudad_estadio}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-white group-hover:text-home-cyan">
                    {s.nombre}
                  </p>
                  {s.estadio_nombre ? (
                    <p className="mt-1 line-clamp-1 text-[11px] font-light text-slate-500">
                      {s.estadio_nombre}
                    </p>
                  ) : null}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

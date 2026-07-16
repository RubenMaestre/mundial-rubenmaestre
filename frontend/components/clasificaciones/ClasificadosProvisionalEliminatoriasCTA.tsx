import { Link } from "@/i18n/navigation";
import type { ClasificacionFila } from "@/lib/api";
import { emojiBandera } from "@/lib/banderas";

type Props = {
  filas: ClasificacionFila[] | null | undefined;
  titulo: string;
  vacio: string;
  cta: string;
};

export default function ClasificadosProvisionalEliminatoriasCTA({
  filas,
  titulo,
  vacio,
  cta,
}: Props) {
  const orden = [...(filas ?? [])].sort((a, b) => a.posicion - b.posicion);
  const top = orden.slice(0, 2);

  return (
    <section className="relative mt-14 border-t border-white/10 pt-10">
      <h3 className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-mundial-cyan/75">
        {titulo}
      </h3>

      {top.length === 0 ? (
        <p className="mt-4 text-center text-sm font-light text-slate-500">{vacio}</p>
      ) : (
        <>
          <ul className="mx-auto mt-6 flex max-w-lg flex-col gap-3 sm:flex-row sm:justify-center sm:gap-4">
            {top.map((f) => (
              <li
                key={f.id}
                className="flex flex-1 items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 sm:min-w-[13rem]"
              >
                <span className="font-mono text-lg font-bold tabular-nums text-slate-500">
                  {f.posicion}º
                </span>
                <span className="text-lg leading-none" aria-hidden>
                  {f.seleccion_bandera ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={f.seleccion_bandera}
                      alt=""
                      className="h-5 w-7 object-contain"
                    />
                  ) : (
                    emojiBandera(f.seleccion_codigo_iso)
                  )}
                </span>
                <div className="min-w-0 text-left">
                  <p className="truncate text-sm font-semibold text-white">
                    {f.seleccion_nombre}
                  </p>
                  <p className="text-[11px] font-light text-slate-500">
                    {f.puntos} pts · {f.partidos_jugados} PJ
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-8 flex justify-center">
        <Link
          href="/eliminatorias"
          className="inline-flex min-w-[16rem] items-center justify-center rounded-lg border border-mundial-cyan/40 bg-mundial-cyan/10 px-8 py-3.5 text-sm font-semibold uppercase tracking-[0.14em] text-mundial-cyan transition hover:border-mundial-cyan/70 hover:bg-mundial-cyan/20 hover:text-white"
        >
          {cta}
        </Link>
      </div>
    </section>
  );
}

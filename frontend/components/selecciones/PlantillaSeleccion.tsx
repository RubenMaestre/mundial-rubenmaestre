import { Link } from "@/i18n/navigation";
import type { JugadorSeleccion } from "@/lib/api";

export type EtiquetasPlantillaSeleccion = {
  titulo: string;
  vacio: string;
  n_jugadores: string;
  dorsal: string;
  nombre: string;
  posicion: string;
  edad: string;
  pj: string;
  goles: string;
  amarillas: string;
  rojas: string;
  minutos: string;
  titular: string;
  ver_ficha: string;
};

type Props = {
  seleccionSlug: string;
  jugadores: JugadorSeleccion[];
  etiquetas: EtiquetasPlantillaSeleccion;
  /** Traduce códigos de posición de la API (inglés) al locale. */
  etiquetaPosicion: (posicionApi: string) => string;
};

export default function PlantillaSeleccion({
  seleccionSlug,
  jugadores,
  etiquetas,
  etiquetaPosicion,
}: Props) {
  if (!jugadores.length) {
    return (
      <section className="mt-10">
        <h2 className="text-lg font-bold text-white">{etiquetas.titulo}</h2>
        <p className="tarjeta-mundial mt-4 p-6 text-sm font-light text-slate-400">
          {etiquetas.vacio}
        </p>
      </section>
    );
  }

  return (
    <section className="mt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-bold text-white">{etiquetas.titulo}</h2>
        <p className="text-sm font-light text-slate-500">{etiquetas.n_jugadores}</p>
      </div>

      <div className="tarjeta-mundial overflow-x-auto">
        <table className="w-full min-w-[880px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-500">
              <th className="px-3 py-3 font-medium tabular-nums">{etiquetas.dorsal}</th>
              <th className="w-14 px-2 py-3 font-medium" aria-hidden />
              <th className="px-3 py-3 font-medium">{etiquetas.nombre}</th>
              <th className="px-3 py-3 font-medium">{etiquetas.posicion}</th>
              <th className="px-3 py-3 font-medium tabular-nums">{etiquetas.edad}</th>
              <th className="px-2 py-3 font-medium tabular-nums">{etiquetas.pj}</th>
              <th className="px-2 py-3 font-medium tabular-nums">{etiquetas.goles}</th>
              <th className="px-2 py-3 font-medium tabular-nums">{etiquetas.amarillas}</th>
              <th className="px-2 py-3 font-medium tabular-nums">{etiquetas.rojas}</th>
              <th className="px-2 py-3 font-medium tabular-nums">{etiquetas.minutos}</th>
              <th className="px-2 py-3 font-medium tabular-nums">{etiquetas.titular}</th>
              <th className="px-3 py-3 font-medium">{etiquetas.ver_ficha}</th>
            </tr>
          </thead>
          <tbody>
            {jugadores.map((j) => {
              const pj = j.torneo_partidos ?? 0;
              const gl = j.torneo_goles ?? 0;
              const am = j.torneo_amarillas ?? 0;
              const ro = j.torneo_rojas ?? 0;
              const mn = j.torneo_minutos ?? 0;
              const ti = j.torneo_titular ?? 0;
              const su = j.torneo_suplente ?? 0;
              return (
                <tr
                  key={j.id}
                  className="border-b border-white/5 transition hover:bg-white/[0.03]"
                >
                  <td className="px-3 py-2.5 align-middle text-base tabular-nums text-slate-200">
                    {j.dorsal != null ? j.dorsal : "—"}
                  </td>
                  <td className="px-2 py-2 align-middle">
                    {j.foto_url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- URLs CDN API-Sports
                      <img
                        src={j.foto_url}
                        alt=""
                        width={40}
                        height={40}
                        loading="lazy"
                        className="h-10 w-10 rounded-full border border-white/10 object-cover"
                      />
                    ) : (
                      <div
                        className="h-10 w-10 rounded-full border border-white/10 bg-white/5"
                        aria-hidden
                      />
                    )}
                  </td>
                  <td className="px-3 py-2.5 align-middle font-medium text-slate-100">
                    <Link
                      href={`/selecciones/${seleccionSlug}/jugadores/${j.id}`}
                      className="text-mundial-cyan hover:text-mundial-acento hover:underline"
                    >
                      {j.nombre}
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 align-middle text-slate-400">
                    {j.posicion ? etiquetaPosicion(j.posicion) : "—"}
                  </td>
                  <td className="px-3 py-2.5 align-middle tabular-nums text-slate-400">
                    {j.edad != null ? j.edad : "—"}
                  </td>
                  <td className="px-2 py-2.5 align-middle tabular-nums text-slate-300">{pj}</td>
                  <td className="px-2 py-2.5 align-middle tabular-nums text-slate-300">{gl}</td>
                  <td className="px-2 py-2.5 align-middle tabular-nums text-slate-300">{am}</td>
                  <td className="px-2 py-2.5 align-middle tabular-nums text-slate-300">{ro}</td>
                  <td className="px-2 py-2.5 align-middle tabular-nums text-slate-300">{mn}</td>
                  <td className="px-2 py-2.5 align-middle tabular-nums text-slate-400">
                    {ti}
                    <span className="text-slate-600">·</span>
                    {su}
                  </td>
                  <td className="px-3 py-2.5 align-middle">
                    <Link
                      href={`/selecciones/${seleccionSlug}/jugadores/${j.id}`}
                      className="text-xs font-medium text-mundial-cyan hover:text-mundial-acento"
                    >
                      {etiquetas.ver_ficha} →
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

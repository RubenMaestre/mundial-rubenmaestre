import { Link } from "@/i18n/navigation";
import type { ClasificacionFila } from "@/lib/api";
import { emojiBandera } from "@/lib/banderas";

type Props = {
  filas: ClasificacionFila[];
  etiquetas: {
    pos: string;
    seleccion: string;
    pj: string;
    g: string;
    e: string;
    p: string;
    gf: string;
    gc: string;
    dg: string;
    pts: string;
  };
  /** Destaca una fila (p. ej. España en la página de clasificación). */
  destacarSlug?: string;
  /** Destaca varias filas (p. ej. local y visitante en la ficha de partido). Tiene prioridad sobre `destacarSlug`. */
  destacarSlugs?: string[];
};

export default function TablaClasificacion({
  filas,
  etiquetas,
  destacarSlug,
  destacarSlugs,
}: Props) {
  const ordenadas = [...filas].sort((a, b) => a.posicion - b.posicion);
  const slugsDestacar = new Set<string>();
  if (destacarSlugs?.length) {
    for (const s of destacarSlugs) slugsDestacar.add(s);
  } else if (destacarSlug) {
    slugsDestacar.add(destacarSlug);
  }

  return (
    <div className="tarjeta-mundial overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.03] text-[10px] font-medium uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">{etiquetas.pos}</th>
              <th className="px-4 py-3">{etiquetas.seleccion}</th>
              <th className="px-3 py-3 text-center">{etiquetas.pj}</th>
              <th className="px-2 py-3 text-center">{etiquetas.g}</th>
              <th className="px-2 py-3 text-center">{etiquetas.e}</th>
              <th className="px-2 py-3 text-center">{etiquetas.p}</th>
              <th className="px-2 py-3 text-center">{etiquetas.gf}</th>
              <th className="px-2 py-3 text-center">{etiquetas.gc}</th>
              <th className="px-2 py-3 text-center">{etiquetas.dg}</th>
              <th className="px-4 py-3 text-center">{etiquetas.pts}</th>
            </tr>
          </thead>
          <tbody>
            {ordenadas.map((fila) => {
              const destacada = slugsDestacar.has(fila.seleccion_slug);
              return (
                <tr
                  key={fila.id}
                  className={`border-b border-white/5 transition ${
                    destacada
                      ? "bg-home-cyan/10"
                      : "hover:bg-white/[0.02]"
                  }`}
                >
                  <td className="px-4 py-3 tabular-nums font-medium text-slate-400">
                    {fila.posicion}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/selecciones/${fila.seleccion_slug}`}
                      className={`inline-flex items-center gap-2 font-medium ${
                        destacada ? "text-home-cyan" : "text-white hover:text-mundial-acento"
                      }`}
                    >
                      <span aria-hidden>
                        {fila.seleccion_bandera ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={fila.seleccion_bandera}
                            alt=""
                            className="h-4 w-4 object-contain"
                          />
                        ) : (
                          emojiBandera(fila.seleccion_codigo_iso)
                        )}
                      </span>
                      {fila.seleccion_nombre}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums text-slate-400">
                    {fila.partidos_jugados}
                  </td>
                  <td className="px-2 py-3 text-center tabular-nums text-slate-400">
                    {fila.ganados}
                  </td>
                  <td className="px-2 py-3 text-center tabular-nums text-slate-400">
                    {fila.empatados}
                  </td>
                  <td className="px-2 py-3 text-center tabular-nums text-slate-400">
                    {fila.perdidos}
                  </td>
                  <td className="px-2 py-3 text-center tabular-nums text-slate-400">
                    {fila.goles_favor}
                  </td>
                  <td className="px-2 py-3 text-center tabular-nums text-slate-400">
                    {fila.goles_contra}
                  </td>
                  <td
                    className={`px-2 py-3 text-center tabular-nums font-medium ${
                      fila.diferencia_goles > 0
                        ? "text-mundial-verde"
                        : fila.diferencia_goles < 0
                          ? "text-mundial-rojo/80"
                          : "text-slate-400"
                    }`}
                  >
                    {fila.diferencia_goles > 0 ? "+" : ""}
                    {fila.diferencia_goles}
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums font-bold text-white">
                    {fila.puntos}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

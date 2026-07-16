import { Link } from "@/i18n/navigation";
import type { ClasificacionFila } from "@/lib/api";
import { emojiBandera } from "@/lib/banderas";

type Etiquetas = {
  titulo: string;
  verCompleta: string;
  pos: string;
  equipo: string;
  pts: string;
};

type Props = {
  filas: ClasificacionFila[];
  grupoSlug: string;
  destacarSlugs: string[];
  etiquetas: Etiquetas;
};

export default function FichaPartidoClasificacionGrupo({
  filas,
  grupoSlug,
  destacarSlugs,
  etiquetas,
}: Props) {
  const set = new Set(destacarSlugs);
  const ordenadas = [...filas].sort((a, b) => a.posicion - b.posicion);

  return (
    <section aria-labelledby="ficha-clasificacion-titulo">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2
          id="ficha-clasificacion-titulo"
          className="text-sm font-medium uppercase tracking-[0.14em] text-slate-400"
        >
          {etiquetas.titulo}
        </h2>
        <Link
          href={`/clasificaciones?grupo=${grupoSlug}`}
          className="text-xs font-medium text-mundial-acento/90 hover:text-mundial-acento"
        >
          {etiquetas.verCompleta} →
        </Link>
      </div>
      <div className="tarjeta-mundial mt-4 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.03] text-[10px] font-medium uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">{etiquetas.pos}</th>
              <th className="px-4 py-3">{etiquetas.equipo}</th>
              <th className="px-4 py-3 text-right">{etiquetas.pts}</th>
            </tr>
          </thead>
          <tbody>
            {ordenadas.map((fila) => {
              const d = set.has(fila.seleccion_slug);
              return (
                <tr
                  key={fila.id}
                  className={`border-b border-white/5 ${
                    d ? "bg-home-cyan/10" : "hover:bg-white/[0.02]"
                  }`}
                >
                  <td className="px-4 py-3 tabular-nums text-slate-400">{fila.posicion}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/selecciones/${fila.seleccion_slug}`}
                      className={`inline-flex items-center gap-2 font-medium ${
                        d ? "text-home-cyan" : "text-white hover:text-mundial-acento"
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
                  <td className="px-4 py-3 text-right tabular-nums font-bold text-white">
                    {fila.puntos}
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

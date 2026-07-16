import { Link } from "@/i18n/navigation";
import type { GoleadorTorneoFila } from "@/lib/api";

type Props = {
  filas: GoleadorTorneoFila[];
  etiquetas: {
    vacio: string;
    jugador: string;
    seleccion: string;
    goles: string;
    partidos: string;
    minutos: string;
    dorsal: string;
  };
};

export default function TablaGoleadoresTorneo({ filas, etiquetas }: Props) {
  if (!filas.length) {
    return (
      <p className="rounded-lg border border-white/10 bg-mundial-fondo-sec/40 p-6 text-sm font-light text-slate-400">
        {etiquetas.vacio}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-white/10">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead className="border-b border-white/10 bg-white/[0.03] text-[10px] font-medium uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3">{etiquetas.dorsal}</th>
            <th className="px-4 py-3">{etiquetas.jugador}</th>
            <th className="px-4 py-3">{etiquetas.seleccion}</th>
            <th className="px-4 py-3 text-right tabular-nums">{etiquetas.goles}</th>
            <th className="px-4 py-3 text-right tabular-nums">{etiquetas.partidos}</th>
            <th className="px-4 py-3 text-right tabular-nums">{etiquetas.minutos}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {filas.map((f, i) => {
            const hrefFicha =
              f.jugador_id != null && f.seleccion_slug
                ? `/selecciones/${f.seleccion_slug}/jugadores/${f.jugador_id}`
                : null;
            return (
              <tr key={`${f.api_football_id}-${i}`} className="text-slate-200">
                <td className="px-4 py-2.5 tabular-nums text-slate-500">
                  {f.dorsal != null ? f.dorsal : "—"}
                </td>
                <td className="px-4 py-2.5 font-medium text-white">
                  {hrefFicha ? (
                    <Link
                      href={hrefFicha}
                      className="transition hover:text-mundial-cyan"
                    >
                      {f.nombre}
                    </Link>
                  ) : (
                    f.nombre
                  )}
                </td>
                <td className="px-4 py-2.5 text-slate-400">
                  {f.seleccion_slug ? (
                    <Link
                      href={`/selecciones/${f.seleccion_slug}`}
                      className="transition hover:text-mundial-cyan"
                    >
                      {f.seleccion_nombre || f.seleccion_slug}
                    </Link>
                  ) : (
                    (f.seleccion_nombre || "—") as string
                  )}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-mundial-verde">
                  {f.goles}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums text-slate-400">
                  {f.partidos}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums text-slate-400">
                  {f.minutos}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

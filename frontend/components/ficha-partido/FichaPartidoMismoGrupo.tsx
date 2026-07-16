import { Link } from "@/i18n/navigation";
import type { PartidoLista } from "@/lib/api";
import { formatearDiaSemanaCortoYHora } from "@/lib/fechas";
import { esPartidoCalendarioPlaceholder } from "@/lib/partidos";

type Etiquetas = {
  titulo: string;
  vacio: string;
};

type Props = {
  partidos: PartidoLista[];
  numeroActual: number;
  locale: string;
  etiquetas: Etiquetas;
};

export default function FichaPartidoMismoGrupo({
  partidos,
  numeroActual,
  locale,
  etiquetas,
}: Props) {
  const otros = partidos
    .filter((p) => p.numero_partido !== numeroActual)
    .sort((a, b) => {
      const ta = a.fecha_hora_espana ? new Date(a.fecha_hora_espana).getTime() : 0;
      const tb = b.fecha_hora_espana ? new Date(b.fecha_hora_espana).getTime() : 0;
      return ta - tb;
    });

  if (otros.length === 0) {
    return (
      <section aria-labelledby="ficha-mismo-grupo-titulo">
        <h2
          id="ficha-mismo-grupo-titulo"
          className="text-sm font-medium uppercase tracking-[0.14em] text-slate-400"
        >
          {etiquetas.titulo}
        </h2>
        <p className="mt-3 text-sm font-light text-slate-500">{etiquetas.vacio}</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="ficha-mismo-grupo-titulo">
      <h2
        id="ficha-mismo-grupo-titulo"
        className="text-sm font-medium uppercase tracking-[0.14em] text-slate-400"
      >
        {etiquetas.titulo}
      </h2>
      <ul className="mt-4 divide-y divide-white/5 rounded-xl border border-white/10 bg-white/[0.02]">
        {otros.map((p) => {
          const ph = esPartidoCalendarioPlaceholder(p);
          const marcador =
            p.goles_local != null && p.goles_visitante != null
              ? `${p.goles_local}–${p.goles_visitante}`
              : null;
          return (
            <li key={p.id}>
              <Link
                href={`/partidos/${p.numero_partido}`}
                className="flex flex-col gap-1 px-4 py-3 transition hover:bg-white/[0.04] md:flex-row md:items-center md:justify-between"
              >
                <span className="text-sm font-medium text-white">
                  {ph ? (p.notas ?? "—") : `${p.seleccion_local_nombre} vs ${p.seleccion_visitante_nombre}`}
                </span>
                <span className="text-xs tabular-nums text-slate-500">
                  {marcador ??
                    (p.fecha_hora_espana
                      ? formatearDiaSemanaCortoYHora(p.fecha_hora_espana, locale)
                      : p.estado_etiqueta)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

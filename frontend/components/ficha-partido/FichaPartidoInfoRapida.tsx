import {
  ListaUltimosResultadosCompacta,
  type LineaUltimoResultado,
} from "@/components/selecciones/FichaSeleccionExtras";
import { Link } from "@/i18n/navigation";
import type { SeleccionDetalle } from "@/lib/api";

type Etiquetas = {
  titulo: string;
  rankingFifa: string;
  entrenador: string;
  posicionGrupo: string;
  sinPosicion: string;
  ultimos5Titulo: string;
  ultimosVacio: string;
  verSeleccion: string;
};

type Props = {
  nombreLocal: string;
  slugLocal: string;
  nombreVisitante: string;
  slugVisitante: string;
  local: SeleccionDetalle | null;
  visitante: SeleccionDetalle | null;
  posicionLocal: number | null;
  posicionVisitante: number | null;
  ultimosLineasLocal: LineaUltimoResultado[];
  ultimosLineasVisitante: LineaUltimoResultado[];
  etiquetas: Etiquetas;
};

function celda(val: string | number | null | undefined): string {
  if (val === null || val === undefined || val === "") return "—";
  return String(val);
}

function Columna({
  titulo,
  slug,
  datos,
  posGrupo,
  ultimosLineas,
  etiquetas,
}: {
  titulo: string;
  slug: string;
  datos: SeleccionDetalle | null;
  posGrupo: number | null;
  ultimosLineas: LineaUltimoResultado[];
  etiquetas: Etiquetas;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5 md:p-6">
      <h3 className="text-lg font-bold text-white">{titulo}</h3>
      {slug ? (
        <Link
          href={`/selecciones/${slug}`}
          className="mt-1 inline-block text-xs text-mundial-acento/90 hover:text-mundial-acento"
        >
          {etiquetas.verSeleccion}
        </Link>
      ) : null}
      <dl className="mt-6 space-y-4 text-sm">
        <div>
          <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            {etiquetas.rankingFifa}
          </dt>
          <dd className="mt-1 font-medium text-slate-200">
            {celda(datos?.posicion_ranking_fifa)}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            {etiquetas.entrenador}
          </dt>
          <dd className="mt-1 font-light text-slate-300">{celda(datos?.entrenador)}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            {etiquetas.posicionGrupo}
          </dt>
          <dd className="mt-1 font-medium text-slate-200">
            {posGrupo != null ? `${posGrupo}º` : etiquetas.sinPosicion}
          </dd>
        </div>
        <div className="border-t border-white/5 pt-4">
          <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            {etiquetas.ultimos5Titulo}
          </dt>
          <dd className="mt-1 text-left">
            {ultimosLineas.length > 0 ? (
              <ListaUltimosResultadosCompacta lineas={ultimosLineas} />
            ) : (
              <p className="mt-2 text-xs font-light text-slate-500">{etiquetas.ultimosVacio}</p>
            )}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function FichaPartidoInfoRapida({
  nombreLocal,
  slugLocal,
  nombreVisitante,
  slugVisitante,
  local,
  visitante,
  posicionLocal,
  posicionVisitante,
  ultimosLineasLocal,
  ultimosLineasVisitante,
  etiquetas,
}: Props) {
  return (
    <section aria-labelledby="ficha-info-rapida-titulo">
      <h2
        id="ficha-info-rapida-titulo"
        className="text-sm font-medium uppercase tracking-[0.14em] text-slate-400"
      >
        {etiquetas.titulo}
      </h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Columna
          titulo={local?.nombre ?? nombreLocal}
          slug={slugLocal}
          datos={local}
          posGrupo={posicionLocal}
          ultimosLineas={ultimosLineasLocal}
          etiquetas={etiquetas}
        />
        <Columna
          titulo={visitante?.nombre ?? nombreVisitante}
          slug={slugVisitante}
          datos={visitante}
          posGrupo={posicionVisitante}
          ultimosLineas={ultimosLineasVisitante}
          etiquetas={etiquetas}
        />
      </div>
    </section>
  );
}

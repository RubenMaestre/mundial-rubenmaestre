import { ChevronDown } from "lucide-react";

type Props = {
  titulo: string;
  pasos: string[];
};

export default function FichaPartidoCaminoTitulo({ titulo, pasos }: Props) {
  if (pasos.length === 0) return null;

  return (
    <section aria-labelledby="ficha-camino-titulo">
      <h2
        id="ficha-camino-titulo"
        className="text-sm font-medium uppercase tracking-[0.14em] text-slate-400"
      >
        {titulo}
      </h2>
      <div className="tarjeta-mundial mt-4 flex flex-col items-center gap-1 py-6 md:py-8">
        {pasos.map((texto, i) => (
          <div key={`${texto}-${i}`} className="flex flex-col items-center">
            <span className="rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2 text-center text-sm font-medium text-white">
              {texto}
            </span>
            {i < pasos.length - 1 ? (
              <ChevronDown className="my-1 h-5 w-5 text-mundial-cyan/50" aria-hidden />
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}

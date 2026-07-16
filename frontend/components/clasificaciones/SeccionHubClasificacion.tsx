import type { ReactNode } from "react";

type Props = {
  indice: number;
  titulo: string;
  descripcion?: string;
  children: ReactNode;
};

export default function SeccionHubClasificacion({
  indice,
  titulo,
  descripcion,
  children,
}: Props) {
  const prefijo = indice < 10 ? `0${indice}` : String(indice);

  return (
    <section className="relative mt-10">
      <header className="mb-5 border-b border-white/[0.08] pb-4">
        <div className="flex items-baseline gap-3">
          <span
            className="font-mono text-[11px] font-semibold tabular-nums text-mundial-cyan/55"
            aria-hidden
          >
            {prefijo}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold tracking-tight text-white md:text-xl">
              {titulo}
            </h2>
            {descripcion ? (
              <p className="mt-1.5 max-w-3xl text-xs font-light leading-relaxed text-slate-500 md:text-sm">
                {descripcion}
              </p>
            ) : null}
          </div>
        </div>
      </header>
      {children}
    </section>
  );
}

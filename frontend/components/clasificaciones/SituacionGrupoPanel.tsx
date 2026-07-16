type Props = {
  lineas: string[];
  titulo: string;
  descripcion?: string;
  indice: number;
  vacio?: string;
};

export default function SituacionGrupoPanel({
  lineas,
  titulo,
  descripcion,
  indice,
  vacio,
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

      {!lineas.length ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-10 text-center">
          <p className="text-sm font-light text-slate-500">
            {vacio ?? "—"}
          </p>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-xl border border-amber-400/15 bg-gradient-to-br from-amber-500/[0.07] via-black/20 to-sky-500/[0.05] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <div className="rounded-[11px] bg-black/35 px-5 py-6 md:px-7 md:py-7">
            <ul className="space-y-4 text-sm font-light leading-relaxed text-slate-200 md:text-[15px] md:leading-relaxed">
              {lineas.map((texto, i) => (
                <li key={i} className="flex gap-3">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400/80 shadow-[0_0_10px_rgba(251,191,36,0.45)]"
                    aria-hidden
                  />
                  <span>{texto}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}

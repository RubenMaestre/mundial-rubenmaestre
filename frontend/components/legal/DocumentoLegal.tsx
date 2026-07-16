import type { LegalDocument } from "@/content/legal/types";

type Props = {
  doc: LegalDocument;
};

export default function DocumentoLegal({ doc }: Props) {
  return (
    <article className="text-slate-300">
      <header className="mb-10 border-b border-white/10 pb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">
          {doc.titulo}
        </h1>
        <p className="mt-2 text-sm text-slate-500">{doc.fechaActualizacion}</p>
      </header>

      {doc.bloques.map((b) => (
        <section key={b.titulo} className="mb-10 last:mb-0">
          <h2 className="text-lg font-semibold text-mundial-cyan/95">{b.titulo}</h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed md:text-[15px]">
            {b.parrafos.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </section>
      ))}
    </article>
  );
}

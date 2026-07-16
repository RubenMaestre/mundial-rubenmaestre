import type { ContactoRumazaPromo } from "@/content/contacto-rumaza/types";

function IntroConLink({
  lineas,
  hrefSitio,
}: {
  lineas: string[];
  hrefSitio: string;
}) {
  return (
    <div className="space-y-4 text-sm leading-relaxed text-slate-300 md:text-[15px]">
      {lineas.map((linea, i) => {
        const partes = linea.split("**rumaza.io**");
        if (partes.length === 1) {
          return (
            <p key={i} className="text-pretty">
              {linea}
            </p>
          );
        }
        return (
          <p key={i} className="text-pretty">
            {partes[0]}
            <a
              href={hrefSitio}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-mundial-cyan underline decoration-mundial-cyan/40 underline-offset-2 transition hover:text-mundial-acento"
            >
              rumaza.io
            </a>
            {partes[1]}
          </p>
        );
      })}
    </div>
  );
}

type Props = {
  doc: ContactoRumazaPromo;
};

export default function PaginaContactoRumaza({ doc }: Props) {
  const { urls } = doc;

  return (
    <article className="text-slate-300">
      <header className="mb-12 border-b border-white/10 pb-10">
        <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-home-cyan/80">
          RUMAZA Studio
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white md:text-4xl">
          {doc.titulo}
        </h1>
        <p className="mt-8 text-2xl font-bold leading-tight text-white md:text-3xl">
          <span className="block text-mundial-cyan">{doc.lemaLinea1}</span>
          <span className="mt-1 block">{doc.lemaLinea2}</span>
        </p>
        <div className="mt-8">
          <IntroConLink lineas={doc.intro} hrefSitio={urls.sitio} />
        </div>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <a
            href={urls.contacto}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-lg bg-mundial-cyan px-6 py-3 text-sm font-semibold text-mundial-fondo-sec transition hover:bg-mundial-acento hover:text-white"
          >
            {doc.ctaPrincipal}
          </a>
          <a
            href={urls.sitio}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-lg border border-white/20 bg-white/[0.04] px-6 py-3 text-sm font-medium text-white transition hover:border-mundial-cyan/50 hover:bg-white/[0.07]"
          >
            {doc.ctaSecundario}
          </a>
        </div>
      </header>

      <section className="mb-14">
        <h2 className="text-lg font-semibold text-white">{doc.diagnosticoTitulo}</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {doc.diagnosticoItems.map((item) => (
            <li
              key={item.titulo}
              className="rounded-lg border border-white/10 bg-white/[0.02] p-4"
            >
              <p className="text-sm font-medium text-mundial-cyan">{item.titulo}</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">{item.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-14">
        <h2 className="text-lg font-semibold text-white">{doc.queHacemosTitulo}</h2>
        <p className="mt-2 text-sm text-slate-500">{doc.queHacemosSub}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {doc.servicios.map((s) => (
            <div
              key={s.titulo}
              className="flex flex-col rounded-lg border border-white/10 bg-white/[0.02] p-5 transition hover:border-mundial-cyan/25"
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {s.etiqueta}
              </span>
              <h3 className="mt-2 text-base font-semibold text-white">{s.titulo}</h3>
              <p className="mt-3 flex-1 text-xs leading-relaxed text-slate-400">{s.descripcion}</p>
              <p className="mt-4 border-t border-white/5 pt-3 text-[11px] text-slate-500">
                <span className="font-medium text-slate-400">{doc.etiquetaEntregable}</span>{" "}
                {s.entregable}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-14">
        <h2 className="text-lg font-semibold text-white">{doc.metodoTitulo}</h2>
        <p className="mt-2 text-sm text-slate-500">{doc.metodoSub}</p>
        <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {doc.metodoPasos.map((p) => (
            <li
              key={p.num}
              className="flex gap-3 rounded-lg border border-white/10 bg-white/[0.02] p-4"
            >
              <span className="font-mono text-lg font-bold text-mundial-cyan/90">{p.num}</span>
              <div>
                <p className="text-sm font-medium text-white">{p.titulo}</p>
                <p className="mt-1 text-[11px] text-slate-500">{p.entregable}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mb-14">
        <h2 className="text-lg font-semibold text-white">{doc.ejemplosTitulo}</h2>
        <p className="mt-2 text-sm text-slate-500">{doc.ejemplosSub}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {doc.ejemplos.map((e) => (
            <div key={e.titulo} className="rounded-lg border border-white/10 bg-white/[0.02] p-5">
              <span className="font-mono text-xs font-bold text-mundial-cyan">{e.etiqueta}</span>
              <h3 className="mt-2 text-sm font-semibold text-white">{e.titulo}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">{e.descripcion}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-14 rounded-xl border border-mundial-cyan/20 bg-mundial-cyan/[0.06] p-6 md:p-8">
        <h2 className="text-lg font-semibold text-white">{doc.deporteTitulo}</h2>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-200">
          {doc.deporteParrafos.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <a
          href={urls.sitio}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex text-sm font-medium text-mundial-cyan transition hover:text-mundial-acento"
        >
          {doc.deporteCta} →
        </a>
      </section>

      <section className="mb-14">
        <h2 className="text-lg font-semibold text-white">{doc.stackTitulo}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {doc.stackItems.map((s) => (
            <div key={s.nombre} className="rounded-lg border border-white/10 p-4 text-center">
              <p className="text-base font-bold text-mundial-cyan">{s.nombre}</p>
              <p className="mt-2 text-xs text-slate-400">{s.texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-white/10 bg-white/[0.03] p-8 text-center">
        <h2 className="text-xl font-semibold text-white">{doc.cierreTitulo}</h2>
        <p className="mt-3 text-sm text-slate-400">{doc.cierreSub}</p>
        <a
          href={urls.contacto}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 inline-flex items-center justify-center rounded-lg bg-mundial-cyan px-8 py-3.5 text-sm font-semibold text-mundial-fondo-sec transition hover:bg-mundial-acento hover:text-white"
        >
          {doc.ctaPrincipal}
        </a>
      </section>

      <p className="mt-10 text-center text-[11px] leading-relaxed text-slate-600">{doc.notaPie}</p>
      <p className="mt-4 text-center text-[11px] text-slate-500">
        <a
          href="mailto:contact@rumaza.io"
          className="text-mundial-cyan/90 transition hover:text-mundial-acento"
        >
          contact@rumaza.io
        </a>
        {" · "}
        <a
          href={urls.contacto}
          target="_blank"
          rel="noopener noreferrer"
          className="text-mundial-cyan/90 transition hover:text-mundial-acento"
        >
          rumaza.io/contacto
        </a>
      </p>
    </article>
  );
}

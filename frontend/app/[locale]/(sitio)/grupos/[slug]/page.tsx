import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { letraGrupo } from "@/lib/grupos";
import FilaEquipoGrupo from "@/components/selecciones/FilaEquipoGrupo";
import { obtenerGrupos, obtenerSelecciones } from "@/lib/api";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const grupos = await obtenerGrupos();
  const grupo = grupos?.find((g) => g.slug === slug);
  if (!grupo) return { title: locale === "es" ? "Grupo" : "Group" };
  return {
    title: locale === "es" ? `Grupo ${letraGrupo(slug)}` : `Group ${letraGrupo(slug)}`,
  };
}

export default async function PaginaGrupoDetalle({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Selecciones.grupo");

  const [grupos, selecciones] = await Promise.all([
    obtenerGrupos(),
    obtenerSelecciones({ grupo: slug }),
  ]);

  const grupo = grupos?.find((g) => g.slug === slug);
  if (!grupo) notFound();

  const equipos = selecciones ?? [];
  const letra = letraGrupo(grupo.slug);

  return (
    <div className="px-6 py-10 md:px-10 md:py-12">
      <Link
        href="/selecciones"
        className="text-xs font-medium uppercase tracking-wider text-mundial-cyan hover:text-mundial-acento"
      >
        ← {t("volver")}
      </Link>

      <header className="mt-6 mb-8">
        <p className="text-xs font-light uppercase tracking-[0.25em] text-mundial-cyan/80">
          {t("etiqueta")}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white md:text-4xl">
          {t("titulo", { letra })}
        </h1>
        <p className="mt-3 max-w-2xl text-sm font-light text-slate-400">
          {t("subtitulo")}
        </p>
      </header>

      <section className="tarjeta-mundial max-w-lg overflow-hidden">
        <ul className="divide-y divide-white/5 px-2 py-1">
          {equipos.map((s) => (
            <li key={s.id}>
              <FilaEquipoGrupo seleccion={s} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

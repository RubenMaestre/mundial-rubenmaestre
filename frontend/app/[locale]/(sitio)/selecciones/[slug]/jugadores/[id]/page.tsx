import { ArrowLeft } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import FichaJugadorMundial from "@/components/jugadores/FichaJugadorMundial";
import { Link } from "@/i18n/navigation";
import { obtenerJugadorSeleccion } from "@/lib/api";

type Props = { params: Promise<{ locale: string; slug: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale, slug, id } = await params;
  const jid = parseInt(id, 10);
  if (Number.isNaN(jid)) {
    return { title: locale === "es" ? "Jugador" : "Player" };
  }
  const j = await obtenerJugadorSeleccion(slug, jid);
  if (!j) {
    return { title: locale === "es" ? "Jugador" : "Player" };
  }
  const t = await getTranslations({ locale, namespace: "Selecciones.detalle.jugador" });
  return {
    title: t("meta_titulo", { nombre: j.nombre, seleccion: j.seleccion_nombre }),
  };
}

export default async function PaginaJugadorSeleccion({ params }: Props) {
  const { locale, slug, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Selecciones.detalle.jugador");

  const jid = parseInt(id, 10);
  if (Number.isNaN(jid)) notFound();

  const jugador = await obtenerJugadorSeleccion(slug, jid);
  if (!jugador) notFound();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10 md:px-10 md:py-12">
      <Link
        href={`/selecciones/${slug}`}
        className="mb-8 inline-flex items-center gap-2 text-sm font-light text-slate-400 transition hover:text-mundial-acento"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t("volver_plantilla")}
      </Link>

      <header className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-emerald-950/30 via-[#0a1014] to-[#050608] px-6 py-8 md:px-10 md:py-10">
        <div
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl"
          aria-hidden
        />
        <p className="relative text-[10px] font-medium uppercase tracking-[0.28em] text-emerald-400/90">
          {jugador.seleccion_nombre}
        </p>
        <h1 className="relative mt-3 text-3xl font-bold tracking-tight text-white md:text-5xl">
          {jugador.nombre}
        </h1>
        <p className="relative mt-3 text-sm text-slate-400 md:text-base">
          {jugador.posicion ? `${jugador.posicion} · ` : ""}
          {jugador.dorsal != null ? `#${jugador.dorsal}` : ""}
          {jugador.edad != null ? ` · ${jugador.edad}` : ""}
        </p>
      </header>

      <div className="mt-10">
        <FichaJugadorMundial jugador={jugador} t={t} />
      </div>

      <p className="mt-12 text-center">
        <Link
          href={`/selecciones/${slug}`}
          className="text-sm text-mundial-cyan hover:text-mundial-acento"
        >
          {t("volver_seleccion")} →
        </Link>
      </p>
    </main>
  );
}

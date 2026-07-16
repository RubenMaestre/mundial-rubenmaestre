"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import ListaPartidosPorDia from "@/components/calendario/ListaPartidosPorDia";
import TablaClasificacion from "@/components/clasificaciones/TablaClasificacion";
import TarjetaProximoPartidoEspana from "@/components/espana/TarjetaProximoPartidoEspana";
import {
  obtenerClasificacionFresh,
  obtenerPartidosFresh,
  type ClasificacionFila,
  type PartidoLista,
} from "@/lib/api";
import { CRON_SYNC_PARTIDOS_MS } from "@/lib/refrescoDatosvivo";

type EtiquetasProximo = {
  titulo: string;
  sinPartido: string;
  verPartido: string;
  enDirecto: string;
  vs: string;
};

type EtiquetasTabla = {
  pos: string;
  seleccion: string;
  pj: string;
  g: string;
  e: string;
  p: string;
  gf: string;
  gc: string;
  dg: string;
  pts: string;
};

type Props = {
  locale: string;
  slug: string;
  grupoSlug: string | null;
  proximoInicial: PartidoLista | null;
  restantesInicial: PartidoLista[];
  clasificacionInicial: ClasificacionFila[] | null;
  etiquetasProximo: EtiquetasProximo;
  etiquetasTabla: EtiquetasTabla;
  tituloClasificacion: string;
  tituloPartidosRestantes: string;
  /** Bloque editorial cuando no hay tabla (HTML ya resuelto en servidor). */
  editorialSinTabla?: { titulo: string; cuerpo: string };
};

export default function HubEspanaPartidosVivoClient({
  locale,
  slug,
  grupoSlug,
  proximoInicial,
  restantesInicial,
  clasificacionInicial,
  etiquetasProximo,
  etiquetasTabla,
  tituloClasificacion,
  tituloPartidosRestantes,
  editorialSinTabla,
}: Props) {
  const tCal = useTranslations("Calendario.tarjeta");
  const tLista = useTranslations("Calendario.lista");
  const tCalendario = useTranslations("Calendario");

  const [proximo, setProximo] = useState<PartidoLista | null>(proximoInicial);
  const [restantes, setRestantes] = useState<PartidoLista[]>(restantesInicial);
  const [clasificacion, setClasificacion] = useState<ClasificacionFila[] | null>(
    clasificacionInicial,
  );

  useEffect(() => {
    setProximo(proximoInicial);
    setRestantes(restantesInicial);
    setClasificacion(clasificacionInicial);
  }, [proximoInicial, restantesInicial, clasificacionInicial]);

  const refrescar = useCallback(async () => {
    const [proximos, todos, clasif] = await Promise.all([
      obtenerPartidosFresh({ espana: true, proximos: true }),
      obtenerPartidosFresh({ espana: true }),
      grupoSlug ? obtenerClasificacionFresh(grupoSlug) : Promise.resolve(null),
    ]);
    const live = (proximos ?? []).find((p) => p.estado === "en_directo");
    const prox = live ?? proximos?.[0] ?? null;
    setProximo(prox);
    setRestantes((todos ?? []).filter((p) => p.id !== prox?.id));
    if (clasif && clasif.length > 0) setClasificacion(clasif);
  }, [grupoSlug]);

  useEffect(() => {
    const id = window.setInterval(() => void refrescar(), CRON_SYNC_PARTIDOS_MS);
    return () => window.clearInterval(id);
  }, [refrescar]);

  const etiquetasLista = {
    estadio: tCal("estadio"),
    tv: tCal("tv"),
    partidoAbiertoTve: tCal("partido_abierto_tve"),
    prefijoPartidoNumerado: tCal("prefijo_partido_numerado"),
    verPartido: tCal("ver_partido"),
    enDirecto: tCal("en_directo"),
    sinFecha: tLista("sin_fecha"),
    rtveLogoAlt: tCal("rtve_logo_alt"),
    previa: tCal("previa"),
    enJuego: tCal("en_juego"),
    minuto: tCal("minuto"),
    etiquetaProgramado: tCal("etiqueta_programado"),
    etiquetaFinalizado: tCal("etiqueta_finalizado"),
    traducirCalendario: (key: string) => tCalendario(key),
    contadorPartidosDia: (count: number) => tLista("contador_partidos_dia", { count }),
  };

  const columnaDerecha =
    clasificacion && clasificacion.length > 0 ? (
      <div>
        <h2 className="mb-4 text-sm font-medium uppercase tracking-[0.14em] text-slate-400">
          {tituloClasificacion}
        </h2>
        <TablaClasificacion
          filas={clasificacion}
          etiquetas={etiquetasTabla}
          destacarSlug={slug}
        />
      </div>
    ) : editorialSinTabla ? (
      <div className="tarjeta-mundial flex h-full flex-col justify-center p-6 md:p-8">
        <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
          {editorialSinTabla.titulo}
        </h2>
        <p className="mt-3 text-sm font-light leading-relaxed text-slate-400">
          {editorialSinTabla.cuerpo}
        </p>
      </div>
    ) : null;

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        <TarjetaProximoPartidoEspana
          partido={proximo}
          locale={locale}
          etiquetas={etiquetasProximo}
        />
        {columnaDerecha}
      </div>

      {restantes.length > 0 ? (
        <section className="mt-12">
          <h2 className="mb-6 text-lg font-bold text-white">{tituloPartidosRestantes}</h2>
          <ListaPartidosPorDia
            partidos={restantes}
            locale={locale}
            etiquetas={etiquetasLista}
          />
        </section>
      ) : null}
    </>
  );
}

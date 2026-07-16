"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import ListaPartidosEnSeccionUnica from "@/components/calendario/ListaPartidosEnSeccionUnica";
import { obtenerPartidosFresh, type PartidoLista } from "@/lib/api";
import { CRON_SYNC_PARTIDOS_MS } from "@/lib/refrescoDatosvivo";

type Props = {
  slug: string;
  locale: string;
  partidosMostrarInicial: PartidoLista[];
};

export default function SeleccionListaPartidosVivoClient({
  slug,
  locale,
  partidosMostrarInicial,
}: Props) {
  const tCal = useTranslations("Calendario.tarjeta");
  const tLista = useTranslations("Calendario.lista");
  const tCalendario = useTranslations("Calendario");
  const [partidos, setPartidos] = useState<PartidoLista[]>(partidosMostrarInicial);

  useEffect(() => {
    setPartidos(partidosMostrarInicial);
  }, [partidosMostrarInicial]);

  const refrescar = useCallback(async () => {
    const proximos = await obtenerPartidosFresh({ seleccion: slug, proximos: true });
    const mostrar =
      proximos && proximos.length > 0
        ? proximos
        : ((await obtenerPartidosFresh({ seleccion: slug })) ?? []).slice(0, 5);
    setPartidos(mostrar);
  }, [slug]);

  useEffect(() => {
    const id = window.setInterval(() => void refrescar(), CRON_SYNC_PARTIDOS_MS);
    return () => window.clearInterval(id);
  }, [refrescar]);

  const etiquetas = {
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
  };

  return (
    <ListaPartidosEnSeccionUnica
      partidos={partidos}
      locale={locale}
      etiquetas={etiquetas}
    />
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import type { FiltrosPartidos, PartidoLista } from "@/lib/api";
import { obtenerPartidosFresh } from "@/lib/api";
import { CRON_SYNC_PARTIDOS_MS } from "@/lib/refrescoDatosvivo";

import EstadoVacioCalendario from "@/components/calendario/EstadoVacioCalendario";
import ListaPartidosPorDia from "./ListaPartidosPorDia";

type Props = {
  filtros: FiltrosPartidos;
  partidosInicial: PartidoLista[];
  locale: string;
  resaltarEspanaEnCalendario?: boolean;
  /** Cada cuánto ms volver a pedir la lista (por defecto alineado al cron 5 min). */
  intervaloMs?: number;
  /** Texto encima de la lista: «N partidos» (clave Calendario.contador). */
  mostrarContador?: boolean;
  /** Si la lista está vacía pero hay filtros, mensaje de «sin resultados». */
  vacioFiltrado?: { titulo: string; mensaje: string } | null;
};

export default function ListaPartidosPorDiaConRefresco({
  filtros,
  partidosInicial,
  locale,
  resaltarEspanaEnCalendario = false,
  intervaloMs = CRON_SYNC_PARTIDOS_MS,
  mostrarContador = true,
  vacioFiltrado = null,
}: Props) {
  const tCal = useTranslations("Calendario.tarjeta");
  const tLista = useTranslations("Calendario.lista");
  const tCalendario = useTranslations("Calendario");
  const [partidos, setPartidos] = useState<PartidoLista[]>(partidosInicial);

  const {
    fecha,
    grupo,
    seleccion,
    espana,
    estado,
    fase,
    proximos,
  } = filtros;

  useEffect(() => {
    setPartidos(partidosInicial);
  }, [partidosInicial]);

  const refrescar = useCallback(async () => {
    const lista = await obtenerPartidosFresh({
      fecha,
      grupo,
      seleccion,
      espana,
      estado,
      fase,
      proximos,
    });
    if (lista) setPartidos(lista);
  }, [fecha, grupo, seleccion, espana, estado, fase, proximos]);

  useEffect(() => {
    if (intervaloMs <= 0) return;
    const id = window.setInterval(() => void refrescar(), intervaloMs);
    return () => window.clearInterval(id);
  }, [intervaloMs, refrescar]);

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
    contadorPartidosDia: (count: number) => tLista("contador_partidos_dia", { count }),
  };

  return (
    <div>
      {partidos.length === 0 && vacioFiltrado ? (
        <EstadoVacioCalendario titulo={vacioFiltrado.titulo} mensaje={vacioFiltrado.mensaje} />
      ) : (
        <>
          {mostrarContador && partidos.length > 0 ? (
            <p className="mb-6 text-xs font-light text-slate-500">
              {tCalendario("contador", { count: partidos.length })}
            </p>
          ) : null}
          <ListaPartidosPorDia
            partidos={partidos}
            locale={locale}
            resaltarEspanaEnCalendario={resaltarEspanaEnCalendario}
            etiquetas={etiquetas}
          />
        </>
      )}
    </div>
  );
}

"use client";

import { type ReactNode, useEffect, useState } from "react";

import {
  type GrupoLista,
  type PartidoLista,
  type SedeLista,
  type SeleccionLista,
  obtenerSedes,
  obtenerGrupos,
  obtenerPartidosFresh,
  obtenerSelecciones,
} from "@/lib/api";
import { CRON_SYNC_PARTIDOS_MS } from "@/lib/refrescoDatosvivo";

import CabeceraHomeFina from "./CabeceraHomeFina";
import SeccionCommandCenter from "./SeccionCommandCenter";

type Props = {
  pie: ReactNode;
};

export default function PaginaCommandCenter({ pie }: Props) {
  const [sedes, setSedes] = useState<SedeLista[]>([]);
  const [partidosProximos, setPartidosProximos] = useState<PartidoLista[]>([]);
  const [selecciones, setSelecciones] = useState<SeleccionLista[]>([]);
  const [grupos, setGrupos] = useState<GrupoLista[]>([]);

  useEffect(() => {
    let activo = true;

    const cargar = () => {
      obtenerPartidosFresh({ proximos: true }).then((lista) => {
        if (activo && lista) setPartidosProximos(lista);
      });
    };

    cargar();
    const idPartidos = window.setInterval(cargar, CRON_SYNC_PARTIDOS_MS);

    obtenerSedes().then((lista) => {
      if (activo && lista) setSedes(lista);
    });
    obtenerSelecciones().then((lista) => {
      if (activo && lista) setSelecciones(lista);
    });
    obtenerGrupos().then((lista) => {
      if (activo && lista) setGrupos(lista);
    });

    return () => {
      activo = false;
      window.clearInterval(idPartidos);
    };
  }, []);

  return (
    <div className="pagina-command-center relative flex min-h-screen w-full max-w-[100vw] flex-col overflow-x-clip bg-home-fondo-1">
      <CabeceraHomeFina />

      <main className="relative z-10 w-full flex-1">
        <SeccionCommandCenter
          sedes={sedes}
          partidos={partidosProximos}
          selecciones={selecciones}
          grupos={grupos}
        />
      </main>

      <div className="relative z-10 w-full bg-home-fondo-1">{pie}</div>
    </div>
  );
}

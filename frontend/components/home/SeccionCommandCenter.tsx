"use client";

import type {
  GrupoLista,
  PartidoLista,
  SedeLista,
  SeleccionLista,
} from "@/lib/api";

import CapaOverlayTactico from "./CapaOverlayTactico";
import FilaAccesosRapidos from "./FilaAccesosRapidos";
import HubCentral from "./HubCentral";
import PanelTacticoHome from "./PanelTacticoHome";

type Props = {
  sedes: SedeLista[];
  partidos: PartidoLista[];
  selecciones: SeleccionLista[];
  grupos: GrupoLista[];
};

export default function SeccionCommandCenter({
  sedes,
  partidos,
  selecciones,
  grupos,
}: Props) {
  return (
    <section
      className="home-seccion relative w-full bg-home-fondo-1 pb-10 pt-[19rem] sm:pt-[20.5rem] md:pt-[22rem] lg:pt-[22.5rem]"
      aria-label="Command Center"
    >
      <CapaOverlayTactico />

      <div className="relative z-10 w-full">
        <div className="px-4 pb-4 pt-6 md:px-8 md:pt-8 lg:px-10 xl:px-12">
          <HubCentral />
        </div>

        <PanelTacticoHome
          sedes={sedes}
          partidos={partidos}
          selecciones={selecciones}
          grupos={grupos}
        />

        <FilaAccesosRapidos />
      </div>
    </section>
  );
}

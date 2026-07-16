"use client";

import type {
  GrupoLista,
  PartidoLista,
  SedeLista,
  SeleccionLista,
} from "@/lib/api";

import ColumnaCalendarioHome from "./panel-tactico/ColumnaCalendarioHome";
import ColumnaMapaSedesHome from "./panel-tactico/ColumnaMapaSedesHome";
import ColumnaSeleccionesHome from "./panel-tactico/ColumnaSeleccionesHome";

type Props = {
  sedes: SedeLista[];
  partidos: PartidoLista[];
  selecciones: SeleccionLista[];
  grupos: GrupoLista[];
};

export default function PanelTacticoHome({
  sedes,
  partidos,
  selecciones,
  grupos,
}: Props) {
  return (
    <div className="home-panel-tactico grid w-full grid-cols-1 gap-3 px-3 sm:px-5 md:px-8 lg:grid-cols-6 lg:gap-4 lg:px-10 xl:px-12">
      <div className="hidden lg:col-span-1 lg:block lg:h-[820px]">
        <ColumnaCalendarioHome partidos={partidos} />
      </div>
      <div className="h-[435px] lg:col-span-4 lg:h-[820px]">
        <ColumnaMapaSedesHome sedes={sedes} />
      </div>
      <div className="h-[290px] lg:col-span-1 lg:h-[820px]">
        <ColumnaSeleccionesHome selecciones={selecciones} grupos={grupos} />
      </div>
    </div>
  );
}

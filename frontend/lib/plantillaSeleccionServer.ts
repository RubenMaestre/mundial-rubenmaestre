import { getTranslations } from "next-intl/server";

import type { EtiquetasPlantillaSeleccion } from "@/components/selecciones/PlantillaSeleccion";

const POSICIONES_API = [
  "Goalkeeper",
  "Defender",
  "Midfielder",
  "Attacker",
  "Forward",
] as const;

export type PlantillaSeleccionTraducciones = {
  buildEtiquetas: (count: number) => EtiquetasPlantillaSeleccion;
  etiquetaPosicion: (posicionApi: string) => string;
};

/** Textos de tabla de plantilla (reutiliza claves de Selecciones.detalle). */
export async function cargarTraduccionesPlantillaSeleccion(): Promise<PlantillaSeleccionTraducciones> {
  const tPlant = await getTranslations("Selecciones.detalle.plantilla");
  const tPos = await getTranslations("Selecciones.detalle.posiciones");
  const mapPos: Record<string, string> = Object.fromEntries(
    POSICIONES_API.map((k) => [k, tPos(k)]),
  );

  const etiquetaPosicion = (p: string) => {
    const clave = p.trim();
    if (!clave) return "—";
    return mapPos[clave] ?? clave;
  };

  const buildEtiquetas = (count: number): EtiquetasPlantillaSeleccion => ({
    titulo: tPlant("titulo"),
    vacio: tPlant("vacio"),
    n_jugadores: tPlant("n_jugadores", { count }),
    dorsal: tPlant("dorsal"),
    nombre: tPlant("nombre"),
    posicion: tPlant("posicion"),
    edad: tPlant("edad"),
    pj: tPlant("pj"),
    goles: tPlant("goles"),
    amarillas: tPlant("amarillas"),
    rojas: tPlant("rojas"),
    minutos: tPlant("minutos"),
    titular: tPlant("titular"),
    ver_ficha: tPlant("ver_ficha"),
  });

  return { buildEtiquetas, etiquetaPosicion };
}

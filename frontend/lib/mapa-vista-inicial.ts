import mapboxgl from "mapbox-gl";

import type { SedeLista } from "@/lib/api";

/** Easing suave al volver a la vista general (ease-out quad). */
export function easingMapaSuave(t: number): number {
  return t * (2 - t);
}

export type OpcionesFitVista = {
  padding: number | mapboxgl.PaddingOptions;
  maxZoom: number;
  duracion?: number;
};

export function boundsDesdeSedes(
  sedes: SedeLista[],
  puntosExtra: [number, number][] = [],
): mapboxgl.LngLatBounds | null {
  const coords: [number, number][] = sedes
    .filter((s) => s.latitud != null && s.longitud != null)
    .map((s) => [Number(s.longitud), Number(s.latitud)]);

  for (const p of puntosExtra) coords.push(p);

  if (coords.length === 0) return null;

  const bounds = new mapboxgl.LngLatBounds();
  for (const c of coords) bounds.extend(c);
  return bounds;
}

export function aplicarVistaInicial(
  mapa: mapboxgl.Map,
  bounds: mapboxgl.LngLatBounds,
  opciones: OpcionesFitVista,
): void {
  mapa.fitBounds(bounds, {
    padding: opciones.padding,
    maxZoom: opciones.maxZoom,
    duration: opciones.duracion ?? 1200,
    easing: easingMapaSuave,
  });
}

export function restaurarVistaInicial(
  mapa: mapboxgl.Map,
  bounds: mapboxgl.LngLatBounds | null,
  fallback: { center: [number, number]; zoom: number },
  opciones: OpcionesFitVista,
): void {
  const duracion = opciones.duracion ?? 1500;

  if (bounds && !bounds.isEmpty()) {
    mapa.fitBounds(bounds, {
      padding: opciones.padding,
      maxZoom: opciones.maxZoom,
      duration: duracion,
      easing: easingMapaSuave,
    });
    return;
  }

  mapa.flyTo({
    center: fallback.center,
    zoom: fallback.zoom,
    pitch: 0,
    bearing: 0,
    duration: duracion,
    essential: true,
    easing: easingMapaSuave,
  });
}

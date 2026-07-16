import type { SedeLista } from "@/lib/api";

/** Puntos de sede para capas circle de Mapbox (clic fiable, sin DOM markers). */
export function sedesAListadoGeoJSON(
  sedes: SedeLista[],
): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: sedes
      .filter((s) => s.latitud != null && s.longitud != null)
      .map((s) => ({
        type: "Feature" as const,
        properties: {
          slug: s.slug,
          es_sede_final: s.es_sede_final ? 1 : 0,
        },
        geometry: {
          type: "Point" as const,
          coordinates: [Number(s.longitud), Number(s.latitud)],
        },
      })),
  };
}

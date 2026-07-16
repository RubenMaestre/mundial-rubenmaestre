import mapboxgl from "mapbox-gl";

/** Estilo Mapbox (misma convención que GeoRabbit). */
export function estiloMapbox(): string {
  return (
    process.env.NEXT_PUBLIC_MAPBOX_STYLE?.trim() ||
    "mapbox://styles/mapbox/dark-v11"
  );
}

/**
 * Controles discretos: zoom abajo-izquierda, atribución compacta abajo-derecha.
 * Requiere `attributionControl: false` en el constructor del mapa.
 */
export function anadirControlesMapboxDiscretos(mapa: mapboxgl.Map): void {
  mapa.addControl(
    new mapboxgl.NavigationControl({
      visualizePitch: false,
      showCompass: false,
    }),
    "bottom-left",
  );
  mapa.addControl(
    new mapboxgl.AttributionControl({ compact: true }),
    "bottom-right",
  );
}

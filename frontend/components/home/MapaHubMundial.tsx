"use client";

import mapboxgl from "mapbox-gl";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import PanelSedeMapa from "@/components/sedes/PanelSedeMapa";
import type { SedeLista } from "@/lib/api";
import { sedesAListadoGeoJSON } from "@/lib/mapa-sedes-geojson";
import {
  aplicarVistaInicial,
  boundsDesdeSedes,
  restaurarVistaInicial,
} from "@/lib/mapa-vista-inicial";
import {
  anadirControlesMapboxDiscretos,
  estiloMapbox,
} from "@/lib/mapbox-controles";

const CENTRO_HOSTS: [number, number] = [-98, 42];
const ZOOM_INICIAL = 2.6;

const VISTA_HUB = {
  padding: { top: 48, bottom: 48, left: 32, right: 32 },
  maxZoom: 4.5,
  duracion: 1200,
} as const;

const VISTA_HUB_RESTAURAR = {
  ...VISTA_HUB,
  duracion: 1500,
} as const;

const SOURCE_SEDES = "sedes-hub";
const LAYER_SEDES_HIT = "sedes-hub-hit";
const LAYER_SEDES_PULSO = "sedes-hub-pulso";
const LAYER_SEDES_NUCLEO = "sedes-hub-nucleo";

const CAPAS_SEDES = [LAYER_SEDES_HIT, LAYER_SEDES_NUCLEO, LAYER_SEDES_PULSO];

const PAISES_ANFITRIONES: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { nombre: "Estados Unidos" },
      geometry: { type: "Point", coordinates: [-98.5, 39.5] },
    },
    {
      type: "Feature",
      properties: { nombre: "México" },
      geometry: { type: "Point", coordinates: [-102.5, 23.5] },
    },
    {
      type: "Feature",
      properties: { nombre: "Canadá" },
      geometry: { type: "Point", coordinates: [-106.5, 56.0] },
    },
  ],
};

const PUNTOS_ANFITRIONES: [number, number][] = [
  [-98.5, 39.5],
  [-102.5, 23.5],
  [-106.5, 56.0],
];

type Props = {
  sedes: SedeLista[];
};

function pintarSedesActivas(mapa: mapboxgl.Map, slugActivo: string) {
  if (!mapa.getLayer(LAYER_SEDES_NUCLEO)) return;

  const esActivo = ["==", ["get", "slug"], slugActivo];

  mapa.setPaintProperty(LAYER_SEDES_PULSO, "circle-radius", [
    "case",
    esActivo,
    22,
    14,
  ]);
  mapa.setPaintProperty(LAYER_SEDES_PULSO, "circle-opacity", [
    "case",
    esActivo,
    0.22,
    0.1,
  ]);

  mapa.setPaintProperty(LAYER_SEDES_NUCLEO, "circle-radius", [
    "case",
    esActivo,
    9,
    7,
  ]);
  mapa.setPaintProperty(LAYER_SEDES_NUCLEO, "circle-color", [
    "case",
    esActivo,
    "#00D1FF",
    "#4DA3FF",
  ]);
  mapa.setPaintProperty(LAYER_SEDES_NUCLEO, "circle-stroke-width", [
    "case",
    esActivo,
    3,
    2,
  ]);
}

export default function MapaHubMundial({ sedes }: Props) {
  const t = useTranslations("Home.secciones.mapa");
  const tSedes = useTranslations("Sedes");
  const contenedorRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<mapboxgl.Map | null>(null);
  const sedesRef = useRef(sedes);
  const boundsInicialRef = useRef<mapboxgl.LngLatBounds | null>(null);
  const vistaInicialAplicadaRef = useRef(false);
  const sedeSeleccionadaPrevRef = useRef<SedeLista | null>(null);
  const [sedeSeleccionada, setSedeSeleccionada] = useState<SedeLista | null>(
    null,
  );
  const [mapaListo, setMapaListo] = useState(false);

  sedesRef.current = sedes;

  const etiquetasPanel = useMemo(
    () => ({
      cerrar: t("cerrar_panel"),
      verMas: t("ver_mas"),
      estadio: tSedes("tarjeta.estadio"),
      capacidad: tSedes("tarjeta.capacidad"),
      sedeFinal: tSedes("tarjeta.badge_final"),
      sedeInaugural: tSedes("tarjeta.badge_inaugural"),
    }),
    [t, tSedes],
  );

  const cerrarSeleccion = useCallback(() => {
    setSedeSeleccionada(null);
  }, []);

  const seleccionarSede = useCallback((s: SedeLista) => {
    setSedeSeleccionada(s);
    const mapa = mapaRef.current;
    if (!mapa || !s.latitud || !s.longitud) return;
    pintarSedesActivas(mapa, s.slug);
    mapa.flyTo({
      center: [Number(s.longitud), Number(s.latitud)],
      zoom: 6.2,
      pitch: 0,
      bearing: 0,
      duration: 900,
      essential: true,
    });
  }, []);

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!contenedorRef.current || !token) return;

    mapboxgl.accessToken = token;

    const mapa = new mapboxgl.Map({
      container: contenedorRef.current,
      style: estiloMapbox(),
      center: CENTRO_HOSTS,
      zoom: ZOOM_INICIAL,
      pitch: 0,
      bearing: 0,
      interactive: true,
      attributionControl: false,
      logoPosition: "bottom-left",
      antialias: true,
    });

    anadirControlesMapboxDiscretos(mapa);
    mapaRef.current = mapa;

    const abrirSedeDesdeCapa = (e: mapboxgl.MapLayerMouseEvent) => {
      const slug = e.features?.[0]?.properties?.slug as string | undefined;
      if (!slug) return;
      const sede = sedesRef.current.find((x) => x.slug === slug);
      if (sede) seleccionarSede(sede);
    };

    const cursorPin = () => {
      mapa.getCanvas().style.cursor = "pointer";
    };
    const cursorNormal = () => {
      mapa.getCanvas().style.cursor = "";
    };

    const onLoad = () => {
      if (mapa.getSource(SOURCE_SEDES)) return;

      mapa.addSource("anfitriones", {
        type: "geojson",
        data: PAISES_ANFITRIONES,
      });

      mapa.addLayer({
        id: "anfitriones-pulso",
        type: "circle",
        source: "anfitriones",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            2,
            20,
            5,
            36,
          ],
          "circle-color": "rgba(0, 209, 255, 0.1)",
          "circle-stroke-width": 2,
          "circle-stroke-color": "rgba(0, 209, 255, 0.5)",
        },
      });

      mapa.addLayer({
        id: "anfitriones-nucleo",
        type: "circle",
        source: "anfitriones",
        paint: {
          "circle-radius": 7,
          "circle-color": "#00D1FF",
          "circle-opacity": 0.95,
        },
      });

      mapa.addSource(SOURCE_SEDES, {
        type: "geojson",
        data: sedesAListadoGeoJSON(sedesRef.current),
      });

      mapa.addLayer({
        id: LAYER_SEDES_PULSO,
        type: "circle",
        source: SOURCE_SEDES,
        paint: {
          "circle-radius": 14,
          "circle-color": "rgba(77, 163, 255, 0.35)",
          "circle-opacity": 0.1,
          "circle-stroke-width": 0,
        },
      });

      mapa.addLayer({
        id: LAYER_SEDES_NUCLEO,
        type: "circle",
        source: SOURCE_SEDES,
        paint: {
          "circle-radius": 7,
          "circle-color": "#4DA3FF",
          "circle-opacity": 1,
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });

      mapa.addLayer({
        id: LAYER_SEDES_HIT,
        type: "circle",
        source: SOURCE_SEDES,
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            3,
            14,
            8,
            22,
            12,
            28,
          ],
          "circle-opacity": 0,
        },
      });

      for (const capa of CAPAS_SEDES) {
        mapa.on("click", capa, abrirSedeDesdeCapa);
        mapa.on("mouseenter", capa, cursorPin);
        mapa.on("mouseleave", capa, cursorNormal);
      }

      pintarSedesActivas(mapa, "");
      setMapaListo(true);
      queueMicrotask(() => mapa.resize());
      requestAnimationFrame(() => mapa.resize());
    };

    mapa.on("load", onLoad);
    if (mapa.isStyleLoaded()) onLoad();

    mapa.on("click", (e) => {
      const bajoPin = mapa.queryRenderedFeatures(e.point, {
        layers: CAPAS_SEDES,
      });
      if (bajoPin.length > 0) return;
      cerrarSeleccion();
    });

    const redimensionar = () => mapa.resize();
    const obs = new ResizeObserver(redimensionar);
    obs.observe(contenedorRef.current);
    window.addEventListener("resize", redimensionar);

    return () => {
      setMapaListo(false);
      vistaInicialAplicadaRef.current = false;
      obs.disconnect();
      window.removeEventListener("resize", redimensionar);
      mapa.remove();
      mapaRef.current = null;
    };
  }, [cerrarSeleccion, seleccionarSede]);

  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa || !mapaListo) return;

    const src = mapa.getSource(SOURCE_SEDES) as mapboxgl.GeoJSONSource | undefined;
    if (src) {
      src.setData(sedesAListadoGeoJSON(sedes));
    }

    pintarSedesActivas(mapa, sedeSeleccionada?.slug ?? "");

    if (!vistaInicialAplicadaRef.current) {
      const bounds = boundsDesdeSedes(sedes, PUNTOS_ANFITRIONES);
      if (bounds) {
        boundsInicialRef.current = bounds;
        vistaInicialAplicadaRef.current = true;
        if (!sedeSeleccionada) {
          aplicarVistaInicial(mapa, bounds, VISTA_HUB);
        }
      }
    }
  }, [sedes, mapaListo, sedeSeleccionada]);

  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa?.isStyleLoaded()) return;
    pintarSedesActivas(mapa, sedeSeleccionada?.slug ?? "");
  }, [sedeSeleccionada]);

  /** Al cerrar la card: zoom out suave a la vista de todas las sedes. */
  useEffect(() => {
    const mapa = mapaRef.current;
    const habiaSeleccion = sedeSeleccionadaPrevRef.current != null;
    const cerro = habiaSeleccion && sedeSeleccionada == null;

    if (mapa && mapaListo && cerro) {
      restaurarVistaInicial(
        mapa,
        boundsInicialRef.current,
        { center: CENTRO_HOSTS, zoom: ZOOM_INICIAL },
        VISTA_HUB_RESTAURAR,
      );
    }

    sedeSeleccionadaPrevRef.current = sedeSeleccionada;
  }, [sedeSeleccionada, mapaListo]);

  if (!process.env.NEXT_PUBLIC_MAPBOX_TOKEN) {
    return (
      <div
        className="flex h-full w-full items-center justify-center bg-home-fondo-2"
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 50% 40%, #11161d 0%, #05070a 70%)",
        }}
      >
        <p className="text-sm text-slate-500">Mapbox no configurado</p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full min-h-0">
      <div className="absolute inset-0 overflow-hidden rounded-b-[14px]">
        <div
          ref={contenedorRef}
          className="mundial-mapa-shell mapa-hub-mundial h-full w-full"
          role="application"
          aria-label="Mapa interactivo del Mundial 2026"
        />
      </div>

      <div className="mundial-mapa-capas-panel pointer-events-none absolute inset-0 z-40">
        <PanelSedeMapa
          sede={sedeSeleccionada}
          abierto={sedeSeleccionada != null}
          onCerrar={cerrarSeleccion}
          etiquetas={etiquetasPanel}
          variant="hub"
        />
      </div>
    </div>
  );
}

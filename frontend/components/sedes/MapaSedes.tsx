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
const ZOOM_HOSTS = 2.8;

const VISTA_SEDES = {
  padding: 60,
  maxZoom: 5,
  duracion: 800,
} as const;

const VISTA_SEDES_RESTAURAR = {
  ...VISTA_SEDES,
  duracion: 1400,
} as const;

const SOURCE_SEDES = "sedes-pagina";
const LAYER_SEDES_HIT = "sedes-pagina-hit";
const LAYER_SEDES_PULSO = "sedes-pagina-pulso";
const LAYER_SEDES_NUCLEO = "sedes-pagina-nucleo";
const CAPAS_SEDES = [LAYER_SEDES_HIT, LAYER_SEDES_NUCLEO, LAYER_SEDES_PULSO];

function noopSeleccionar(_slug: string | null) {
  /* en ficha de sede (RSC) no hay estado de selección; el mapa es solo visual */
}

type Props = {
  sedes: SedeLista[];
  seleccionado: string | null;
  /** Solo en páginas cliente (lista sedes). Omitir en Server Components. */
  onSeleccionar?: (slug: string | null) => void;
  mostrarPanel?: boolean;
};

function pintarSedesActivas(mapa: mapboxgl.Map, slugActivo: string) {
  if (!mapa.getLayer(LAYER_SEDES_NUCLEO)) return;
  const esActivo = ["==", ["get", "slug"], slugActivo];
  mapa.setPaintProperty(LAYER_SEDES_PULSO, "circle-radius", [
    "case",
    esActivo,
    20,
    12,
  ]);
  mapa.setPaintProperty(LAYER_SEDES_NUCLEO, "circle-radius", [
    "case",
    esActivo,
    9,
    6,
  ]);
  mapa.setPaintProperty(LAYER_SEDES_NUCLEO, "circle-color", [
    "case",
    esActivo,
    "#00D1FF",
    "#3b82f6",
  ]);
}

export default function MapaSedes({
  sedes,
  seleccionado,
  onSeleccionar = noopSeleccionar,
  mostrarPanel = true,
}: Props) {
  const t = useTranslations("Sedes");
  const contenedorRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<mapboxgl.Map | null>(null);
  const sedesRef = useRef(sedes);
  const boundsInicialRef = useRef<mapboxgl.LngLatBounds | null>(null);
  const vistaInicialAplicadaRef = useRef(false);
  const seleccionadoPrevRef = useRef<string | null>(null);
  const [mapaListo, setMapaListo] = useState(false);

  sedesRef.current = sedes;

  const sedeActiva = useMemo(
    () => sedes.find((s) => s.slug === seleccionado) ?? null,
    [sedes, seleccionado],
  );

  const etiquetasPanel = useMemo(
    () => ({
      cerrar: t("mapa.cerrar_panel"),
      verMas: t("mapa.ver_mas"),
      estadio: t("tarjeta.estadio"),
      capacidad: t("tarjeta.capacidad"),
      sedeFinal: t("tarjeta.badge_final"),
      sedeInaugural: t("tarjeta.badge_inaugural"),
    }),
    [t],
  );

  const seleccionarSlug = useCallback(
    (slug: string) => {
      onSeleccionar(slug);
      const mapa = mapaRef.current;
      const sede = sedesRef.current.find((s) => s.slug === slug);
      if (!mapa || !sede?.latitud || !sede?.longitud) return;
      pintarSedesActivas(mapa, slug);
      mapa.flyTo({
        center: [Number(sede.longitud), Number(sede.latitud)],
        zoom: 7,
        pitch: 0,
        bearing: 0,
        duration: 900,
        essential: true,
      });
    },
    [onSeleccionar],
  );

  const cerrarSeleccion = useCallback(() => {
    onSeleccionar(null);
  }, [onSeleccionar]);

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!contenedorRef.current || !token) return;

    mapboxgl.accessToken = token;
    const mapa = new mapboxgl.Map({
      container: contenedorRef.current,
      style: estiloMapbox(),
      center: CENTRO_HOSTS,
      zoom: ZOOM_HOSTS,
      pitch: 0,
      bearing: 0,
      attributionControl: false,
      logoPosition: "bottom-left",
    });
    anadirControlesMapboxDiscretos(mapa);
    mapaRef.current = mapa;

    const abrirDesdeCapa = (e: mapboxgl.MapLayerMouseEvent) => {
      const slug = e.features?.[0]?.properties?.slug as string | undefined;
      if (slug) seleccionarSlug(slug);
    };

    const onLoad = () => {
      if (mapa.getSource(SOURCE_SEDES)) return;

      mapa.addSource(SOURCE_SEDES, {
        type: "geojson",
        data: sedesAListadoGeoJSON(sedesRef.current),
      });

      mapa.addLayer({
        id: LAYER_SEDES_PULSO,
        type: "circle",
        source: SOURCE_SEDES,
        paint: {
          "circle-radius": 12,
          "circle-color": "rgba(59, 130, 246, 0.4)",
          "circle-opacity": 0.12,
        },
      });

      mapa.addLayer({
        id: LAYER_SEDES_NUCLEO,
        type: "circle",
        source: SOURCE_SEDES,
        paint: {
          "circle-radius": 6,
          "circle-color": "#3b82f6",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#fff",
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
        mapa.on("click", capa, abrirDesdeCapa);
        mapa.on("mouseenter", capa, () => {
          mapa.getCanvas().style.cursor = "pointer";
        });
        mapa.on("mouseleave", capa, () => {
          mapa.getCanvas().style.cursor = "";
        });
      }

      setMapaListo(true);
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

    return () => {
      setMapaListo(false);
      vistaInicialAplicadaRef.current = false;
      mapa.remove();
      mapaRef.current = null;
    };
  }, [cerrarSeleccion, seleccionarSlug]);

  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa || !mapaListo) return;

    const src = mapa.getSource(SOURCE_SEDES) as mapboxgl.GeoJSONSource | undefined;
    if (src) src.setData(sedesAListadoGeoJSON(sedes));

    pintarSedesActivas(mapa, seleccionado ?? "");

    if (!vistaInicialAplicadaRef.current) {
      const bounds = boundsDesdeSedes(sedes);
      if (bounds) {
        boundsInicialRef.current = bounds;
        vistaInicialAplicadaRef.current = true;
        if (!seleccionado) {
          aplicarVistaInicial(mapa, bounds, VISTA_SEDES);
        }
      }
    }
  }, [sedes, mapaListo, seleccionado]);

  useEffect(() => {
    const mapa = mapaRef.current;
    const habiaSeleccion = seleccionadoPrevRef.current != null;
    const cerro = habiaSeleccion && seleccionado == null;

    if (mapa && mapaListo && cerro) {
      restaurarVistaInicial(
        mapa,
        boundsInicialRef.current,
        { center: CENTRO_HOSTS, zoom: ZOOM_HOSTS },
        VISTA_SEDES_RESTAURAR,
      );
    }

    seleccionadoPrevRef.current = seleccionado;
  }, [seleccionado, mapaListo]);

  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa?.isStyleLoaded() || !seleccionado) return;
    const s = sedes.find((x) => x.slug === seleccionado);
    if (!s?.latitud || !s?.longitud) return;
    pintarSedesActivas(mapa, seleccionado);
    mapa.flyTo({
      center: [Number(s.longitud), Number(s.latitud)],
      zoom: 7,
      pitch: 0,
      bearing: 0,
      duration: 900,
      essential: true,
    });
  }, [seleccionado, sedes]);

  if (!process.env.NEXT_PUBLIC_MAPBOX_TOKEN) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center bg-mundial-fondo-sec text-sm text-slate-500">
        Mapbox no configurado
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[320px] w-full">
      <div
        ref={contenedorRef}
        className="mundial-mapa-shell absolute inset-0 h-full w-full"
      />
      {mostrarPanel ? (
        <div className="mundial-mapa-capas-panel pointer-events-none absolute inset-0 z-40">
          <PanelSedeMapa
            sede={sedeActiva}
            abierto={sedeActiva != null}
            onCerrar={cerrarSeleccion}
            etiquetas={etiquetasPanel}
          />
        </div>
      ) : null}
    </div>
  );
}

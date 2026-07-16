"use client";

import mapboxgl from "mapbox-gl";
import { useEffect, useRef } from "react";

import type { EstadioMapa } from "@/lib/api";

const PAISES_ANFITRIONES: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { nombre: "Estados Unidos", codigo: "US" },
      geometry: { type: "Point", coordinates: [-98.5, 39.5] },
    },
    {
      type: "Feature",
      properties: { nombre: "México", codigo: "MX" },
      geometry: { type: "Point", coordinates: [-102.5, 23.5] },
    },
    {
      type: "Feature",
      properties: { nombre: "Canadá", codigo: "CA" },
      geometry: { type: "Point", coordinates: [-106.5, 56.0] },
    },
  ],
};

type Props = {
  estadios?: EstadioMapa[];
  className?: string;
};

export default function MapaMundialFondo({
  estadios = [],
  className = "absolute inset-0 h-full w-full",
}: Props) {
  const contenedorRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<mapboxgl.Map | null>(null);

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!contenedorRef.current || !token) return;

    mapboxgl.accessToken = token;

    const mapa = new mapboxgl.Map({
      container: contenedorRef.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [-98, 42],
      zoom: 2.4,
      pitch: 24,
      bearing: -8,
      interactive: true,
      attributionControl: true,
    });

    mapaRef.current = mapa;

    mapa.on("load", () => {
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
            18,
            5,
            32,
          ],
          "circle-color": "rgba(0, 209, 255, 0.12)",
          "circle-stroke-width": 2,
          "circle-stroke-color": "rgba(0, 209, 255, 0.55)",
          "circle-opacity": 0.85,
        },
      });

      mapa.addLayer({
        id: "anfitriones-nucleo",
        type: "circle",
        source: "anfitriones",
        paint: {
          "circle-radius": 6,
          "circle-color": "#00D1FF",
          "circle-opacity": 0.9,
        },
      });
    });

    return () => {
      mapa.remove();
      mapaRef.current = null;
    };
  }, []);

  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa || !mapa.isStyleLoaded()) return;

    const idFuente = "estadios";
    const features: GeoJSON.Feature[] = estadios
      .filter((e) => e.latitud != null && e.longitud != null)
      .map((e) => ({
        type: "Feature" as const,
        properties: { nombre: e.nombre, slug: e.slug },
        geometry: {
          type: "Point" as const,
          coordinates: [Number(e.longitud), Number(e.latitud)],
        },
      }));

    const datos: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features,
    };

    if (mapa.getSource(idFuente)) {
      (mapa.getSource(idFuente) as mapboxgl.GeoJSONSource).setData(datos);
      return;
    }

    mapa.addSource(idFuente, { type: "geojson", data: datos });
    mapa.addLayer({
      id: "estadios-puntos",
      type: "circle",
      source: idFuente,
      paint: {
        "circle-radius": 8,
        "circle-color": "#4DA3FF",
        "circle-stroke-width": 2,
        "circle-stroke-color": "#ffffff",
      },
    });
  }, [estadios]);

  if (!process.env.NEXT_PUBLIC_MAPBOX_TOKEN) {
    return (
      <div
        className="absolute inset-0 bg-home-fondo-2"
        aria-hidden
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 50% 40%, #11161d 0%, #05070a 70%)",
        }}
      />
    );
  }

  return (
    <div ref={contenedorRef} className={className} aria-hidden />
  );
}

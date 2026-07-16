#!/usr/bin/env python3
"""
Localiza la tabla de 16 estadios en StadiumDB y comprueba cada enlace.

Uso:
  python verificar_tabla_estadios.py
"""

from __future__ import annotations

import json
import re
import time
from pathlib import Path

import requests
from bs4 import BeautifulSoup

from probe_stadiumdb import (
    BASE,
    HEADERS,
    INDEX_URL,
    PAIS_FLAG,
    fetch,
    parse_indice,
    parse_perfil_torneo,
)

SALIDA_DIR = Path(__file__).resolve().parent / "salida"

# Referencia manual (tabla que pegó el usuario)
ESPERADOS = [
    ("Dallas Stadium", "Arlington", 94000),
    ("Mexico City Stadium", "Mexico City", 83000),
    ("New York New Jersey Stadium", "East Rutherford", 82500),
    ("Atlanta Stadium", "Atlanta", 75000),
    ("Kansas City Stadium", "Kansas City", 73000),
    ("Houston Stadium", "Houston", 72000),
    ("San Francisco Bay Area Stadium", "Santa Clara", 71000),
    ("Los Angeles Stadium", "Inglewood", 70000),
    ("Seattle Stadium", "Seattle", 69000),
    ("Philadelphia Stadium", "Philadelphia", 69000),
    ("Miami Stadium", "Miami", 65000),
    ("Boston Stadium", "Foxborough", 65000),
    ("BC Place Vancouver", "Vancouver", 54000),
    ("Estadio Monterrey", "Guadalupe", 53500),
    ("Estadio Guadalajara", "Zapopan", 48000),
    ("Toronto Stadium", "Toronto", 45000),
]


def localizar_tabla_en_html(html: str) -> dict:
    """Devuelve metadatos de cómo está la tabla en el DOM."""
    soup = BeautifulSoup(html, "html.parser")
    for i, table in enumerate(soup.find_all("table")):
        headers = [th.get_text(strip=True) for th in table.find_all("th")]
        hlow = " ".join(headers).lower()
        if "tournament" in hlow and "capacity" in hlow:
            filas = table.find_all("tr")[1:]
            enlaces = []
            for tr in filas:
                a = tr.find("a", href=True)
                if a:
                    enlaces.append(
                        {
                            "texto_enlace": a.get_text(strip=True),
                            "href": a["href"],
                        }
                    )
            return {
                "indice_tabla_en_pagina": i,
                "cabeceras": headers,
                "num_filas": len(filas),
                "num_enlaces_col0": len(enlaces),
                "primeros_3_enlaces": enlaces[:3],
            }
    return {"error": "Tabla no encontrada"}


def main() -> None:
    session = requests.Session()
    print("=" * 60)
    print("1. DESCARGAR ÍNDICE")
    print("=" * 60)
    print(f"URL: {INDEX_URL}\n")
    html = fetch(INDEX_URL, session)

    print("2. LOCALIZAR TABLA EN HTML")
    print("-" * 60)
    loc = localizar_tabla_en_html(html)
    for k, v in loc.items():
        print(f"  {k}: {v}")

    print("\n3. PARSEAR TABLA (probe_stadiumdb.parse_indice)")
    print("-" * 60)
    estadios = parse_indice(html)
    print(f"  Filas extraídas: {len(estadios)}")

    print("\n4. COMPARAR CON LISTADO ESPERADO (16 filas)")
    print("-" * 60)
    ok = 0
    for i, (nom, ciudad, cap) in enumerate(ESPERADOS):
        e = estadios[i] if i < len(estadios) else None
        if not e:
            print(f"  ✗ FALTA fila {i + 1}: {nom}")
            continue
        match = (
            e["nombre_torneo"] == nom
            and e["ciudad"] == ciudad
            and e["capacidad_torneo"] == cap
        )
        sym = "✓" if match else "✗"
        if match:
            ok += 1
        else:
            print(
                f"  {sym} {nom}: esperado ({ciudad}, {cap}) "
                f"→ obtenido ({e['ciudad']}, {e['capacidad_torneo']})"
            )
    if ok == 16:
        print("  ✓ Las 16 filas coinciden exactamente con la tabla del usuario.")

    print("\n5. COMPROBAR ENLACES (página torneo 2026 por estadio)")
    print("-" * 60)
    informe = []
    for i, est in enumerate(estadios):
        url = est["url_torneo"]
        fila = {
            **est,
            "enlace_ok": False,
            "http_status": None,
            "url_perfil": None,
            "titulo_pagina": None,
        }
        try:
            r = session.get(url, headers=HEADERS, timeout=30)
            fila["http_status"] = r.status_code
            fila["enlace_ok"] = r.status_code == 200
            if r.ok:
                meta = parse_perfil_torneo(r.text)
                fila["url_perfil"] = meta.get("url_perfil")
                fila["meta_torneo"] = {
                    k: meta[k]
                    for k in ("country", "city", "tournament capacity")
                    if k in meta
                }
                soup = BeautifulSoup(r.text, "html.parser")
                h1 = soup.find("h1")
                if h1:
                    fila["titulo_pagina"] = h1.get_text(strip=True)
            sym = "✓" if fila["enlace_ok"] else "✗"
            perfil = fila["url_perfil"] or "(sin enlace /stadiums/)"
            print(f"  {sym} [{r.status_code}] {est['nombre_torneo']}")
            print(f"      → {url}")
            print(f"      → perfil: {perfil}")
            if fila.get("titulo_pagina"):
                print(f"      → h1: {fila['titulo_pagina']}")
        except Exception as exc:
            fila["error"] = str(exc)
            print(f"  ✗ {est['nombre_torneo']}: {exc}")
        informe.append(fila)
        time.sleep(1.0)

    enlaces_ok = sum(1 for f in informe if f.get("enlace_ok"))
    perfiles_ok = sum(1 for f in informe if f.get("url_perfil"))

    print("\n" + "=" * 60)
    print("RESUMEN")
    print("=" * 60)
    print(f"  Tabla localizada: {'sí' if 'error' not in loc else 'no'}")
    print(f"  Filas parseadas: {len(estadios)}/16")
    print(f"  Coincidencia datos: {ok}/16")
    print(f"  Enlaces torneo HTTP 200: {enlaces_ok}/16")
    print(f"  Enlace a perfil /stadiums/: {perfiles_ok}/16")

    out = SALIDA_DIR / "verificacion_tabla.json"
    SALIDA_DIR.mkdir(parents=True, exist_ok=True)
    with out.open("w", encoding="utf-8") as f:
        json.dump(
            {
                "fuente": INDEX_URL,
                "localizacion_tabla": loc,
                "resumen": {
                    "filas": len(estadios),
                    "coinciden_esperado": ok,
                    "enlaces_ok": enlaces_ok,
                    "perfiles_encontrados": perfiles_ok,
                },
                "estadios": informe,
            },
            f,
            ensure_ascii=False,
            indent=2,
        )
        f.write("\n")
    print(f"\n  Informe JSON: {out}")


if __name__ == "__main__":
    main()

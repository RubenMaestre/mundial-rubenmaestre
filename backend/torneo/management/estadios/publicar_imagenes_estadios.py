#!/usr/bin/env python3
"""
Copia la foto única de cada scrape a frontend/public/estadios/
(nombre sin número: sofi_stadium19.jpg → sofi_stadium.jpg)
y actualiza imagen_principal en estadios/*.json
"""

from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

DIR = Path(__file__).resolve().parent
DATOS_DIR = DIR / "datos"
ESTADIOS_JSON_DIR = DIR / "estadios"
PUBLIC_DIR = DIR.parent.parent.parent.parent / "frontend" / "public" / "estadios"

PATRON_NOMBRE = re.compile(r"^(.+?)(\d+)\.(jpe?g|png|webp)$", re.I)


def nombre_sin_numero(archivo: Path) -> str:
    m = PATRON_NOMBRE.match(archivo.name)
    if m:
        return f"{m.group(1)}.{m.group(3).lower()}"
    return archivo.name


def main() -> None:
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    por_fuente: dict[str, str] = {}

    for carpeta in sorted(DATOS_DIR.iterdir()):
        if not carpeta.is_dir() or carpeta.name.startswith("."):
            continue
        img_dir = carpeta / "imagenes"
        if not img_dir.is_dir():
            continue
        imagenes = [
            p
            for p in img_dir.iterdir()
            if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}
        ]
        if len(imagenes) != 1:
            print(f"  ⚠ {carpeta.name}: se esperaba 1 imagen, hay {len(imagenes)}")
            if not imagenes:
                continue
        origen = imagenes[0]
        destino_nombre = nombre_sin_numero(origen)
        destino = PUBLIC_DIR / destino_nombre
        shutil.copy2(origen, destino)
        url = f"/estadios/{destino_nombre}"
        por_fuente[carpeta.name] = url
        print(f"  {origen.name} → {destino_nombre}")

    actualizados = 0
    for path in sorted(ESTADIOS_JSON_DIR.glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        fuente = data.get("fuente_stadiumdb")
        if not fuente or fuente not in por_fuente:
            print(f"  ⚠ Sin imagen para JSON {path.name} (fuente={fuente})")
            continue
        data["imagen_principal"] = por_fuente[fuente]
        path.write_text(
            json.dumps(data, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        actualizados += 1

    print(f"\n{len(por_fuente)} imágenes en {PUBLIC_DIR}")
    print(f"{actualizados} JSON de estadio actualizados")


if __name__ == "__main__":
    main()

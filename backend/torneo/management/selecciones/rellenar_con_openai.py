#!/usr/bin/env python3
"""
Rellena mundial2026.json con OpenAI (búsqueda web), una selección por llamada.

Uso (desde backend/, con venv activo):
  pip install openai python-dotenv
  python torneo/management/selecciones/rellenar_con_openai.py --slug espana
  python torneo/management/selecciones/rellenar_con_openai.py
  python torneo/management/selecciones/rellenar_con_openai.py --solo-vacias
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
from copy import deepcopy
from datetime import date
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from openai import OpenAI

DIR = Path(__file__).resolve().parent
JSON_PATH = DIR / "mundial2026.json"
ENV_PATH = DIR.parent.parent.parent.parent / ".env"
PROGRESO_PATH = DIR / ".progreso_openai.json"

ANFITRIONES_ISO = frozenset({"ca", "mx", "us"})

CAMPOS_RELLENABLES = (
    "nombre_oficial",
    "posicion_ranking_fifa",
    "entrenador",
    "color_primario",
    "color_secundario",
    "descripcion",
    "historial_mundialista",
)

JSON_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "nombre_oficial": {"type": "string"},
        "posicion_ranking_fifa": {"type": ["integer", "null"]},
        "entrenador": {"type": "string"},
        "color_primario": {"type": "string"},
        "color_secundario": {"type": "string"},
        "descripcion": {"type": "string"},
        "historial_mundialista": {"type": "string"},
        "notas_verificacion": {
            "type": "string",
            "description": "Breve nota interna: qué fuentes o datos contrastaste",
        },
    },
    "required": [
        "nombre_oficial",
        "posicion_ranking_fifa",
        "entrenador",
        "color_primario",
        "color_secundario",
        "descripcion",
        "historial_mundialista",
        "notas_verificacion",
    ],
}

SYSTEM_PROMPT = """Eres un experto en fútbol internacional y en el Mundial FIFA 2026 (Estados Unidos, México y Canadá).

Tu tarea es completar datos editoriales y visuales de UNA selección nacional para una base de datos web en español.

REGLAS:
1. Usa búsqueda web cuando haga falta para datos actuales (entrenador, ranking FIFA, nombre oficial).
2. Ranking FIFA: devuelve la POSICIÓN (entero), no puntos ni coeficiente. Si no encuentras dato fiable reciente, usa null.
3. Colores: hex #RRGGBB de los colores identitarios habituales de la selección (camiseta/bandera federación), en mayúsculas o minúsculas consistentes con #.
4. descripcion: 2-4 frases en español, tono informativo para aficionados, sin marketing exagerado.
5. historial_mundialista: resumen en español (logros en Mundiales, finales, títulos; fechas y sedes si aplica).
6. entrenador: nombre completo del seleccionador vigente hacia la fecha indicada en el mensaje del usuario.
7. nombre_oficial: denominación oficial de la federación/selección en español cuando exista; si no, nombre oficial en inglés aceptable.
8. NO inventes el sorteo de grupos: no incluyas grupo_slug (no forma parte de tu respuesta).
9. bandera: no la rellenes (el sitio usa archivos locales /media/flags/{codigo_iso}.png).
10. Sé preciso con selecciones UK: Inglaterra (gb-eng) y Escocia (gb-sct) son equipos distintos de la FIFA.
11. pais_anfitrion solo aplica a Canadá, México y Estados Unidos en este torneo.

Responde ÚNICAMENTE con el JSON del esquema solicitado."""


def cargar_env() -> str:
    if ENV_PATH.is_file():
        load_dotenv(ENV_PATH)
    api_key = os.getenv("OPENAI_API_KEY") or os.getenv("OPENAI")
    if not api_key:
        sys.exit(
            "Falta clave OpenAI. Define OPENAI o OPENAI_API_KEY en "
            f"{ENV_PATH}"
        )
    return api_key


def cargar_datos() -> dict[str, Any]:
    with JSON_PATH.open(encoding="utf-8") as f:
        return json.load(f)


def guardar_datos(datos: dict[str, Any]) -> None:
    tmp = JSON_PATH.with_suffix(".json.tmp")
    with tmp.open("w", encoding="utf-8") as f:
        json.dump(datos, f, ensure_ascii=False, indent=2)
        f.write("\n")
    tmp.replace(JSON_PATH)


def esta_rellena(seleccion: dict[str, Any]) -> bool:
    return bool(
        seleccion.get("descripcion", "").strip()
        and seleccion.get("color_primario", "").strip()
        and seleccion.get("nombre_oficial", "").strip()
    )


def hex_valido(valor: str) -> bool:
    return bool(re.fullmatch(r"#[0-9A-Fa-f]{6}", valor.strip()))


def normalizar_hex(valor: str) -> str:
    v = valor.strip()
    if not v.startswith("#"):
        v = f"#{v}"
    return v.upper() if hex_valido(v) else ""


def construir_prompt_usuario(seleccion: dict[str, Any], hoy: str) -> str:
    base = {
        k: seleccion.get(k)
        for k in (
            "nombre",
            "slug",
            "codigo_iso",
            "codigo_fifa",
            "confederacion",
            "continente",
            "clasificada",
            "pais_anfitrion",
        )
    }
    return f"""Fecha de referencia para verificar datos: {hoy}.

Selección a completar (datos fijos — no cambies códigos ni slug):
{json.dumps(base, ensure_ascii=False, indent=2)}

Completa nombre_oficial, posicion_ranking_fifa, entrenador, color_primario, color_secundario, descripcion, historial_mundialista y notas_verificacion.

Prioriza fuentes: FIFA.com, federaciones oficiales, Reuters/AP deportes, medios deportivos reconocidos."""


def extraer_texto_respuesta(response: Any) -> str:
    if getattr(response, "output_text", None):
        return response.output_text
    partes: list[str] = []
    for item in getattr(response, "output", []) or []:
        if getattr(item, "type", None) != "message":
            continue
        for block in getattr(item, "content", []) or []:
            if getattr(block, "type", None) == "output_text":
                partes.append(block.text)
    if not partes:
        raise RuntimeError("La API no devolvió texto parseable")
    return "".join(partes)


def llamar_openai(
    client: OpenAI,
    *,
    model: str,
    seleccion: dict[str, Any],
    hoy: str,
) -> dict[str, Any]:
    response = client.responses.create(
        model=model,
        tools=[{"type": "web_search"}],
        input=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": construir_prompt_usuario(seleccion, hoy),
            },
        ],
        text={
            "format": {
                "type": "json_schema",
                "name": "datos_seleccion_mundial2026",
                "strict": True,
                "schema": JSON_SCHEMA,
            }
        },
    )
    texto = extraer_texto_respuesta(response)
    return json.loads(texto)


def fusionar(
    seleccion: dict[str, Any],
    generado: dict[str, Any],
) -> dict[str, Any]:
    out = deepcopy(seleccion)
    for campo in CAMPOS_RELLENABLES:
        valor = generado.get(campo)
        if campo in ("color_primario", "color_secundario") and isinstance(valor, str):
            valor = normalizar_hex(valor)
        if campo == "posicion_ranking_fifa" and valor is not None:
            try:
                valor = int(valor)
            except (TypeError, ValueError):
                valor = None
        if valor is not None:
            out[campo] = valor

    iso = (out.get("codigo_iso") or "").strip().lower()
    out["pais_anfitrion"] = iso in ANFITRIONES_ISO
    if iso:
        base = os.getenv(
            "NEXT_PUBLIC_SITE_URL",
            "https://mundial.rubenmaestre.com",
        ).rstrip("/")
        out["bandera"] = f"{base}/media/flags/{iso}.png"
    out["grupo_slug"] = out.get("grupo_slug")
    return out


def cargar_progreso() -> dict[str, Any]:
    if PROGRESO_PATH.is_file():
        with PROGRESO_PATH.open(encoding="utf-8") as f:
            return json.load(f)
    return {"completadas": [], "errores": []}


def guardar_progreso(progreso: dict[str, Any]) -> None:
    with PROGRESO_PATH.open("w", encoding="utf-8") as f:
        json.dump(progreso, f, ensure_ascii=False, indent=2)
        f.write("\n")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Rellena mundial2026.json con OpenAI (una selección por llamada)."
    )
    parser.add_argument(
        "--model",
        default=os.getenv("OPENAI_MODEL", "gpt-4o"),
        help="Modelo OpenAI (default: gpt-4o)",
    )
    parser.add_argument(
        "--slug",
        action="append",
        dest="slugs",
        help="Procesar solo estos slugs (repetible)",
    )
    parser.add_argument(
        "--solo-vacias",
        action="store_true",
        help="Omitir selecciones que ya tienen descripcion, color y nombre_oficial",
    )
    parser.add_argument(
        "--forzar",
        action="store_true",
        help="Rellenar aunque ya esté completa",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Listar qué selecciones se procesarían sin llamar a la API",
    )
    parser.add_argument(
        "--pausa",
        type=float,
        default=2.0,
        help="Segundos entre llamadas (default: 2)",
    )
    parser.add_argument(
        "--limite",
        type=int,
        default=0,
        help="Máximo de llamadas en esta ejecución (0 = sin límite)",
    )
    args = parser.parse_args()

    if not JSON_PATH.is_file():
        sys.exit(f"No existe {JSON_PATH}")

    datos = cargar_datos()
    selecciones: list[dict[str, Any]] = datos.get("selecciones", [])
    if not selecciones:
        sys.exit("El JSON no tiene selecciones")

    hoy = date.today().isoformat()
    slugs_filtro = set(args.slugs or [])
    progreso = cargar_progreso()
    pendientes: list[tuple[int, dict[str, Any]]] = []

    for i, sel in enumerate(selecciones):
        slug = sel.get("slug", "")
        if slugs_filtro and slug not in slugs_filtro:
            continue
        if args.solo_vacias and not args.forzar and esta_rellena(sel):
            continue
        pendientes.append((i, sel))

    if not pendientes:
        print("Nada que procesar.")
        return

    print(f"Pendientes: {len(pendientes)} selección(es)")
    for _, sel in pendientes:
        print(f"  - {sel['nombre']} ({sel['slug']})")

    if args.dry_run:
        return

    api_key = cargar_env()
    client = OpenAI(api_key=api_key)

    procesadas = 0
    for idx, (i, sel) in enumerate(pendientes):
        if args.limite and procesadas >= args.limite:
            break

        nombre = sel["nombre"]
        slug = sel["slug"]
        print(f"\n[{procesadas + 1}] {nombre} ({slug})…", flush=True)

        try:
            generado = llamar_openai(
                client,
                model=args.model,
                seleccion=sel,
                hoy=hoy,
            )
            selecciones[i] = fusionar(sel, generado)
            guardar_datos({**datos, "selecciones": selecciones})

            notas = generado.get("notas_verificacion", "")
            if slug not in progreso["completadas"]:
                progreso["completadas"].append(slug)
            guardar_progreso(progreso)

            print(f"    OK — entrenador: {selecciones[i].get('entrenador') or '—'}")
            if notas:
                print(f"    Verificación: {notas[:120]}…" if len(notas) > 120 else f"    Verificación: {notas}")
            procesadas += 1

        except Exception as exc:
            msg = str(exc)
            print(f"    ERROR: {msg}", file=sys.stderr)
            progreso.setdefault("errores", []).append(
                {"slug": slug, "fecha": hoy, "error": msg}
            )
            guardar_progreso(progreso)

        if idx < len(pendientes) - 1 and args.pausa > 0:
            time.sleep(args.pausa)

    print(f"\nHecho. {procesadas} selección(es) actualizada(s) en {JSON_PATH.name}")


if __name__ == "__main__":
    main()

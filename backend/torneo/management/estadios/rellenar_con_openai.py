#!/usr/bin/env python3
"""
Genera JSON de sede + estadio (1:1) con OpenAI a partir del scrape StadiumDB.

No envía calendario de partidos, imágenes ni noticias — solo contexto de sede/recinto.

Salida:
  sedes/{slug-sede}.json
  estadios/{slug-estadio}.json

Uso (desde backend/, venv + OPENAI en .env):
  pip install openai python-dotenv
  python torneo/management/estadios/rellenar_con_openai.py --dry-run
  python torneo/management/estadios/rellenar_con_openai.py --slug meadowlands_stadium
  python torneo/management/estadios/rellenar_con_openai.py --solo-vacias
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from openai import OpenAI

DIR = Path(__file__).resolve().parent
DATOS_DIR = DIR / "datos"
SEDES_DIR = DIR / "sedes"
ESTADIOS_DIR = DIR / "estadios"
ENV_PATH = DIR.parent.parent.parent.parent / ".env"
PROGRESO_PATH = DIR / ".progreso_openai_sedes.json"

FASES_VALIDAS = frozenset(
    {
        "grupos",
        "dieciseisavos",
        "octavos",
        "cuartos",
        "semifinal",
        "final",
    }
)

ISO_POR_STADIUMDB = {"us": "US", "mx": "MX", "ca": "CA"}

# Títulos de sección en inglés que no aportan a ficha (partidos / horarios TV)
_TITULOS_OMITIR = (
    "what matches will take place",
    "what hours will",
    "broadcast",
    "tickets",
)

SEDE_SCHEMA: dict[str, Any] = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "nombre": {"type": "string"},
        "slug": {"type": "string"},
        "ciudad_principal": {"type": "string"},
        "ciudad_estadio": {"type": "string"},
        "region_estado": {"type": "string"},
        "codigo_pais": {"type": "string", "description": "US, MX o CA"},
        "latitud": {"type": ["number", "null"]},
        "longitud": {"type": ["number", "null"]},
        "zona_horaria": {"type": "string", "description": "IANA, ej. America/New_York"},
        "descripcion": {"type": "string"},
        "contexto_mundialista": {"type": "string"},
        "clima_general": {"type": "string"},
        "activa": {"type": "boolean"},
    },
    "required": [
        "nombre",
        "slug",
        "ciudad_principal",
        "ciudad_estadio",
        "region_estado",
        "codigo_pais",
        "latitud",
        "longitud",
        "zona_horaria",
        "descripcion",
        "contexto_mundialista",
        "clima_general",
        "activa",
    ],
}

ESTADIO_SCHEMA: dict[str, Any] = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "nombre": {"type": "string"},
        "slug": {"type": "string"},
        "nombre_fifa": {"type": "string"},
        "sede_slug": {"type": "string"},
        "ciudad": {"type": "string"},
        "direccion": {"type": "string"},
        "capacidad": {"type": ["integer", "null"]},
        "latitud": {"type": ["number", "null"]},
        "longitud": {"type": ["number", "null"]},
        "anio_inauguracion": {"type": ["integer", "null"]},
        "superficie": {"type": "string"},
        "equipo_local": {"type": "string"},
        "descripcion": {"type": "string"},
        "curiosidades": {"type": "string"},
        "es_sede_inaugural": {"type": "boolean"},
        "es_sede_final": {"type": "boolean"},
        "fase_maxima": {
            "type": "string",
            "description": "grupos|dieciseisavos|octavos|cuartos|semifinal|final",
        },
        "activo": {"type": "boolean"},
    },
    "required": [
        "nombre",
        "slug",
        "nombre_fifa",
        "sede_slug",
        "ciudad",
        "direccion",
        "capacidad",
        "latitud",
        "longitud",
        "anio_inauguracion",
        "superficie",
        "equipo_local",
        "descripcion",
        "curiosidades",
        "es_sede_inaugural",
        "es_sede_final",
        "fase_maxima",
        "activo",
    ],
}

JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "sede": SEDE_SCHEMA,
        "estadio": ESTADIO_SCHEMA,
        "notas_verificacion": {"type": "string"},
    },
    "required": ["sede", "estadio", "notas_verificacion"],
}

SYSTEM_PROMPT = """Eres experto en sedes del Mundial FIFA 2026 (Estados Unidos, México y Canadá) y en redacción web en español.

Recibirás datos de referencia extraídos de StadiumDB (en inglés). Debes producir DOS bloques JSON: una SEDE (ciudad/región mundialista) y un ESTADIO (recinto), enlazados 1:1.

SEDE = contexto turístico y metropolitano (mapa, clima, visitante, por qué importa el Mundial).
ESTADIO = recinto deportivo (capacidad, inauguración, superficie, clubes, ficha del estadio).

REGLAS:
1. Todo el texto editorial (descripcion, contexto_mundialista, clima_general, curiosidades) en ESPAÑOL, tono informativo para aficionados.
2. Nombres propios de estadios/clubes pueden conservarse en inglés si es lo habitual (MetLife Stadium, SoFi Stadium).
3. La sede debe tener un nombre en español natural para aficionados hispanohablantes (ej. «Nueva York / Nueva Jersey», «Ciudad de México», «Área de la Bahía de San Francisco»).
4. sede_slug y estadio slug: minúsculas, guiones, sin acentos (slugify).
5. estadio.sede_slug DEBE coincidir exactamente con sede.slug.
6. codigo_pais: solo US, MX o CA (mayúsculas).
7. zona_horaria: identificador IANA correcto para la sede.
8. latitud/longitud de la SEDE: centro urbano / región para mapa; las del ESTADIO: coordenadas del recinto (pueden diferir).
9. fase_maxima: el valor más alto que albergue el estadio en 2026 (grupos < dieciseisavos < octavos < cuartos < semifinal < final).
10. Usa búsqueda web solo para completar coords, zona horaria, superficie o inauguración si el contexto no basta.
11. NO inventes un estadio distinto al del contexto. NO copies textos largos en inglés; resume y traduce.
12. Si hay pistas de fases del torneo en el contexto (sin listar partidos), úsalas para es_sede_final, es_sede_inaugural y fase_maxima.
13. imagen_principal no forma parte de tu respuesta (se deja vacío en archivos locales).

Responde ÚNICAMENTE con el JSON del esquema."""


def cargar_env() -> str:
    if ENV_PATH.is_file():
        load_dotenv(ENV_PATH)
    api_key = os.getenv("OPENAI_API_KEY") or os.getenv("OPENAI")
    if not api_key:
        sys.exit(f"Falta OPENAI o OPENAI_API_KEY en {ENV_PATH}")
    return api_key


def listar_scrapes() -> list[Path]:
    rutas = sorted(DATOS_DIR.glob("*/*.json"))
    return [p for p in rutas if p.name != "_manifest.json" and p.parent.name != ""]


def _omitir_seccion(titulo: str) -> bool:
    t = titulo.lower()
    return any(fragmento in t for fragmento in _TITULOS_OMITIR)


def _filtrar_secciones(secciones: list[dict]) -> list[dict]:
    out = []
    for s in secciones or []:
        titulo = s.get("titulo", "")
        parrafos = [p.strip() for p in s.get("parrafos", []) if p and p.strip()]
        if not parrafos or _omitir_seccion(titulo):
            continue
        out.append({"titulo": titulo, "parrafos": parrafos[:4]})
    return out


def _pistas_mundial(torneo: dict) -> dict[str, Any]:
    partidos = torneo.get("partidos_en_estadio") or []
    fases = sorted({p.get("fase", "") for p in partidos if p.get("fase")})
    alberga_final = any("final" in (f or "").lower() for f in fases)
    return {
        "numero_partidos_en_estadio": len(partidos),
        "fases_detectadas": fases,
        "alberga_final": alberga_final,
    }


def extraer_contexto(scrape: dict[str, Any]) -> dict[str, Any]:
    indice = scrape.get("indice") or {}
    torneo = scrape.get("torneo") or {}
    perfil = scrape.get("perfil") or {}
    iso = (indice.get("codigo_pais_iso") or "us").lower()
    return {
        "slug_stadiumdb": scrape.get("slug"),
        "codigo_pais_iso_hint": ISO_POR_STADIUMDB.get(iso, iso.upper()),
        "indice": {
            "nombre_torneo_fifa": indice.get("nombre_torneo"),
            "ciudad_tabla": indice.get("ciudad"),
            "capacidad_torneo": indice.get("capacidad_torneo"),
        },
        "torneo": {
            "nombre_fifa": torneo.get("nombre_fifa"),
            "resumen_tabla": torneo.get("resumen_tabla"),
            "secciones": _filtrar_secciones(torneo.get("secciones")),
            "pistas_mundial": _pistas_mundial(torneo),
        },
        "perfil_estadio": {
            "nombre": perfil.get("nombre"),
            "resumen_tabla": perfil.get("resumen_tabla"),
            "secciones": _filtrar_secciones(perfil.get("secciones"))[:12],
        },
    }


def construir_prompt_usuario(contexto: dict[str, Any], hoy: str) -> str:
    return f"""Fecha de referencia: {hoy}.

Contexto StadiumDB (filtrado — sin calendario ni imágenes):
{json.dumps(contexto, ensure_ascii=False, indent=2)}

Genera el par sede + estadio en español. La sede es la región mundialista; el estadio es el recinto indicado en el contexto.
estadio.sede_slug debe igualar sede.slug. codigo_pais según país anfitrión (US/MX/CA)."""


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
    contexto: dict[str, Any],
    hoy: str,
) -> dict[str, Any]:
    response = client.responses.create(
        model=model,
        tools=[{"type": "web_search"}],
        input=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": construir_prompt_usuario(contexto, hoy)},
        ],
        text={
            "format": {
                "type": "json_schema",
                "name": "par_sede_estadio_mundial2026",
                "strict": True,
                "schema": JSON_SCHEMA,
            }
        },
    )
    return json.loads(extraer_texto_respuesta(response))


def _slug_valido(slug: str) -> bool:
    return bool(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug))


def _arreglar_slug(slug: str) -> str:
    s = slug.strip().lower().replace("_", "-").replace(" ", "-")
    s = re.sub(r"[^a-z0-9-]", "", s)
    s = re.sub(r"-+", "-", s).strip("-")
    return s


def normalizar_sede(data: dict[str, Any]) -> dict[str, Any]:
    out = dict(data)
    out["codigo_pais"] = (out.get("codigo_pais") or "US").upper()[:3]
    if out["codigo_pais"] not in ("US", "MX", "CA"):
        out["codigo_pais"] = "US"
    out["activa"] = bool(out.get("activa", True))
    for coord in ("latitud", "longitud"):
        v = out.get(coord)
        if v is not None:
            out[coord] = round(float(v), 6)
    out["imagen_principal"] = ""
    slug = _arreglar_slug(out.get("slug") or "")
    if not _slug_valido(slug):
        raise ValueError(f"slug sede inválido: {slug!r}")
    out["slug"] = slug
    return out


def normalizar_estadio(data: dict[str, Any], sede_slug: str) -> dict[str, Any]:
    out = dict(data)
    out["sede_slug"] = sede_slug
    out["activo"] = bool(out.get("activo", True))
    cap = out.get("capacidad")
    if cap is not None:
        try:
            out["capacidad"] = int(cap)
        except (TypeError, ValueError):
            out["capacidad"] = None
    anio = out.get("anio_inauguracion")
    if anio is not None:
        try:
            out["anio_inauguracion"] = int(anio)
        except (TypeError, ValueError):
            out["anio_inauguracion"] = None
    fase = (out.get("fase_maxima") or "grupos").lower()
    out["fase_maxima"] = fase if fase in FASES_VALIDAS else "grupos"
    for coord in ("latitud", "longitud"):
        v = out.get(coord)
        if v is not None:
            out[coord] = round(float(v), 6)
    out["imagen_principal"] = ""
    slug = _arreglar_slug(out.get("slug") or "")
    if not _slug_valido(slug):
        raise ValueError(f"slug estadio inválido: {slug!r}")
    out["slug"] = slug
    return out


def guardar_par(
    *,
    fuente_stadiumdb: str,
    sede: dict[str, Any],
    estadio: dict[str, Any],
    notas: str,
) -> tuple[Path, Path]:
    SEDES_DIR.mkdir(parents=True, exist_ok=True)
    ESTADIOS_DIR.mkdir(parents=True, exist_ok=True)
    ts = datetime.now(timezone.utc).isoformat()

    payload_sede = {
        "version": 1,
        "modelo": "torneo.Sede",
        "generado_at": ts,
        "fuente_stadiumdb": fuente_stadiumdb,
        **sede,
    }
    payload_estadio = {
        "version": 1,
        "modelo": "torneo.Estadio",
        "generado_at": ts,
        "fuente_stadiumdb": fuente_stadiumdb,
        **estadio,
    }

    path_sede = SEDES_DIR / f"{sede['slug']}.json"
    path_estadio = ESTADIOS_DIR / f"{estadio['slug']}.json"

    for path, payload in ((path_sede, payload_sede), (path_estadio, payload_estadio)):
        tmp = path.with_suffix(".tmp")
        with tmp.open("w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
            f.write("\n")
        tmp.replace(path)

    meta_path = DIR / ".ultima_generacion.json"
    with meta_path.open("w", encoding="utf-8") as f:
        json.dump(
            {
                "fuente_stadiumdb": fuente_stadiumdb,
                "sede_slug": sede["slug"],
                "estadio_slug": estadio["slug"],
                "notas_verificacion": notas,
                "generado_at": ts,
            },
            f,
            ensure_ascii=False,
            indent=2,
        )
        f.write("\n")

    return path_sede, path_estadio


def ya_generado(fuente_stadiumdb: str) -> bool:
    """Comprueba si ya hay par sede+estadio para este slug StadiumDB."""
    sede_ok = estadio_ok = False
    for path in SEDES_DIR.glob("*.json"):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            continue
        if (
            data.get("fuente_stadiumdb") == fuente_stadiumdb
            and data.get("descripcion", "").strip()
        ):
            sede_ok = True
            break
    for path in ESTADIOS_DIR.glob("*.json"):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            continue
        if (
            data.get("fuente_stadiumdb") == fuente_stadiumdb
            and data.get("descripcion", "").strip()
        ):
            estadio_ok = True
            break
    return sede_ok and estadio_ok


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
        description="Genera sedes/*.json y estadios/*.json con OpenAI (1 pareja por scrape)."
    )
    parser.add_argument(
        "--slug",
        action="append",
        dest="slugs",
        help="Slug StadiumDB (carpeta en datos/), ej. meadowlands_stadium",
    )
    parser.add_argument(
        "--model",
        default=os.getenv("OPENAI_MODEL", "gpt-4o"),
    )
    parser.add_argument(
        "--solo-vacias",
        action="store_true",
        help="Omitir fuentes que ya tienen JSON con descripcion rellena",
    )
    parser.add_argument(
        "--forzar",
        action="store_true",
        help="Regenerar aunque exista",
    )
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--pausa", type=float, default=2.5)
    parser.add_argument("--limite", type=int, default=0)
    args = parser.parse_args()

    rutas = listar_scrapes()
    if not rutas:
        sys.exit(f"No hay JSON en {DATOS_DIR}/*/")

    slugs_filtro = {s.strip() for s in (args.slugs or [])}
    if slugs_filtro:
        rutas = [p for p in rutas if p.parent.name in slugs_filtro]

    pendientes: list[tuple[Path, dict[str, Any]]] = []
    for path in rutas:
        fuente = path.parent.name
        if args.solo_vacias and not args.forzar and ya_generado(fuente):
            continue
        with path.open(encoding="utf-8") as f:
            scrape = json.load(f)
        pendientes.append((path, scrape))

    if not pendientes:
        print("Nada que procesar.")
        return

    print(f"Pendientes: {len(pendientes)} pareja(s) sede+estadio")
    for path, scrape in pendientes:
        indice = scrape.get("indice") or {}
        print(
            f"  - {path.parent.name}: {indice.get('nombre_torneo', '?')} "
            f"({indice.get('ciudad', '?')})"
        )

    if args.dry_run:
        return

    api_key = cargar_env()
    client = OpenAI(api_key=api_key)
    hoy = date.today().isoformat()
    progreso = cargar_progreso()
    procesadas = 0

    for idx, (path, scrape) in enumerate(pendientes):
        if args.limite and procesadas >= args.limite:
            break

        fuente = path.parent.name
        contexto = extraer_contexto(scrape)
        print(f"\n[{procesadas + 1}] {fuente}…", flush=True)

        try:
            generado = llamar_openai(
                client,
                model=args.model,
                contexto=contexto,
                hoy=hoy,
            )
            sede = normalizar_sede(generado["sede"])
            estadio = normalizar_estadio(generado["estadio"], sede["slug"])

            if estadio["sede_slug"] != sede["slug"]:
                raise ValueError(
                    f"sede_slug incoherente: {estadio['sede_slug']} != {sede['slug']}"
                )

            path_sede, path_estadio = guardar_par(
                fuente_stadiumdb=fuente,
                sede=sede,
                estadio=estadio,
                notas=generado.get("notas_verificacion", ""),
            )

            if fuente not in progreso["completadas"]:
                progreso["completadas"].append(fuente)
            guardar_progreso(progreso)

            print(f"    Sede:    {path_sede.name} — {sede['nombre']}")
            print(f"    Estadio: {path_estadio.name} — {estadio['nombre']}")
            notas = generado.get("notas_verificacion", "")
            if notas:
                print(f"    Notas: {notas[:100]}…" if len(notas) > 100 else f"    Notas: {notas}")
            procesadas += 1

        except Exception as exc:
            msg = str(exc)
            print(f"    ERROR: {msg}", file=sys.stderr)
            progreso.setdefault("errores", []).append(
                {"fuente_stadiumdb": fuente, "fecha": hoy, "error": msg}
            )
            guardar_progreso(progreso)

        if idx < len(pendientes) - 1 and args.pausa > 0:
            time.sleep(args.pausa)

    print(f"\nHecho. {procesadas} pareja(s) en {SEDES_DIR.name}/ y {ESTADIOS_DIR.name}/")


if __name__ == "__main__":
    main()

"""
Datos estructurados de historial en Copas del Mundo + entrenador vía OpenAI.

El JSON se guarda en ``Seleccion.historial_mundial_stats``; el entrenador en
``Seleccion.entrenador``. Ver ``.cursor/DOCUMENTACION/prompt_historial_mundial_openai.md``.
"""

from __future__ import annotations

import json
import re
from typing import Any

from django.conf import settings

SYSTEM_PROMPT = """Eres un experto en historia de la Copa Mundial de la FIFA (varonil).
Debes responder SOLO con un objeto JSON válido (sin markdown, sin texto fuera del JSON).

Criterios:
- participaciones_mundial: número de Mundiales en los que la selección jugó al menos un partido
  en fase final (1930–2022). No cuentes la edición 2026 salvo que indiquemos lo contrario en el
  mensaje del usuario (2026 aún no disputada).
- titulos_mundial, subcampeonatos_mundial: títulos ganados y finales del Mundial perdidas, respectivamente.
- semifinales_mundial: veces que la selección alcanzó la ronda de semifinales del Mundial (solo Copa del Mundo).
- mejor_resultado: una frase corta en español (ej. «Campeón en 2010», «Subcampeón en 2014»,
  «Semifinales en 2022», «Mejor: octavos en 2006»).
- ultimo_resultado: la participación más reciente en un Mundial ya jugado (año + fase alcanzada
  o descripción breve), en español.
- entrenador: nombre completo del seleccionador actual (mayo 2026) **de esta selección concreta**
  (la del mensaje). No confundas federaciones: verifica que el nombre corresponde al banquillo
  de ESE país, no al de otro. Sin cargo ni club, solo nombre.
- Todos los números deben ser enteros >= 0. Si no aplica, usa 0.
"""


def _as_int(v: Any) -> int | None:
    if v is None:
        return None
    if isinstance(v, bool):
        return int(v)
    if isinstance(v, int):
        return v
    if isinstance(v, float):
        return int(v)
    s = str(v).strip()
    if not s:
        return None
    try:
        return int(float(s.replace(",", ".")))
    except ValueError:
        m = re.search(r"-?\d+", s)
        return int(m.group(0)) if m else None


def _as_str(v: Any) -> str:
    if v is None:
        return ""
    return str(v).strip()


def build_user_prompt(
    *,
    nombre: str,
    nombre_oficial: str,
    codigo_fifa: str,
    confederacion: str,
    entrenador_actual: str,
    historial_texto: str,
) -> str:
    parts = [
        f"Selección: {nombre}",
        f"Nombre oficial / FIFA: {nombre_oficial or '—'}",
        f"Código FIFA: {codigo_fifa or '—'}",
        f"Confederación: {confederacion or '—'}",
        f"Entrenador actual en nuestra base (puede estar desactualizado): {entrenador_actual or '—'}",
    ]
    if historial_texto.strip():
        parts.append("Texto de referencia interna (puede contener datos no estructurados):\n")
        parts.append(historial_texto.strip()[:4000])
    parts.append(
        "\nDevuelve exactamente un JSON con las claves: "
        "participaciones_mundial, titulos_mundial, subcampeonatos_mundial, "
        "semifinales_mundial, mejor_resultado, ultimo_resultado, entrenador"
    )
    return "\n".join(parts)


def parse_openai_json(content: str) -> dict[str, Any]:
    raw = (content or "").strip()
    if not raw:
        raise ValueError("Respuesta vacía")
    # Por si el modelo envolviera en ```json
    if raw.startswith("```"):
        raw = re.sub(r"^```(?:json)?\s*", "", raw, flags=re.IGNORECASE)
        raw = re.sub(r"\s*```$", "", raw)
    data = json.loads(raw)
    if not isinstance(data, dict):
        raise ValueError("JSON raíz debe ser un objeto")
    return data


def normalize_llm_payload(data: dict[str, Any]) -> tuple[dict[str, Any], str]:
    """
    Devuelve (historial_mundial_stats, entrenador).
    Incluye claves ``*_mundial`` y espejo en claves cortas para compatibilidad.
    """
    pm = _as_int(data.get("participaciones_mundial"))
    tm = _as_int(data.get("titulos_mundial"))
    sm = _as_int(data.get("subcampeonatos_mundial"))
    sfm = _as_int(data.get("semifinales_mundial"))
    mejor = _as_str(data.get("mejor_resultado"))
    ultimo = _as_str(data.get("ultimo_resultado"))
    coach = _as_str(data.get("entrenador"))

    pm = max(0, pm or 0)
    tm = max(0, tm or 0)
    sm = max(0, sm or 0)
    sfm = max(0, sfm or 0)

    stats: dict[str, Any] = {
        "participaciones_mundial": pm,
        "titulos_mundial": tm,
        "subcampeonatos_mundial": sm,
        "semifinales_mundial": sfm,
        "mejor_resultado": mejor,
        "ultimo_resultado": ultimo,
        # Compatibilidad con clientes que lean claves cortas
        "participaciones": pm,
        "titulos": tm,
        "subcampeonatos": sm,
        "semifinales": sfm,
        "ultima_participacion": ultimo,
    }
    return stats, coach[:120]


def fetch_historial_y_entrenador_openai(user_message: str) -> tuple[dict[str, Any], str]:
    key = (getattr(settings, "OPENAI_API_KEY", None) or "").strip()
    if not key:
        raise RuntimeError("Falta OPENAI_API_KEY u OPENAI en settings / .env")

    from openai import OpenAI

    client = OpenAI(api_key=key)
    model = getattr(settings, "OPENAI_HISTORIAL_MODEL", "gpt-4o-mini")
    completion = client.chat.completions.create(
        model=model,
        temperature=0.25,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_message},
        ],
    )
    msg = completion.choices[0].message
    content = (msg.content or "").strip()
    parsed = parse_openai_json(content)
    return normalize_llm_payload(parsed)

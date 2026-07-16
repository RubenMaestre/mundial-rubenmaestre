"""
Esquema de cruces dieciseisavos (R32) Mundial 2026 — partidos 73–88.

Códigos de hueco (no duplicar texto en admin a mano por partido):
- ``P1:L`` = 1º del grupo L (slug ``grupo-l``).
- ``P2:J`` = 2º del grupo J.
- ``T:ABCDF`` = hueco de **3º clasificado** cuyo grupo debe estar entre A,B,C,D,F
  según el calendario FIFA; la **asignación concreta** de cuál de los 8 mejores
  terceros va a cada hueco ``T:…`` depende de la **matriz oficial** (495
  combinaciones). Aquí solo filtramos **candidatos** elegibles por letras.

Fuente alineada con ``management/partidos/calendario_mundial2026.md`` (Round of 32).
"""

from __future__ import annotations

import re
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from torneo.models import ClasificacionGrupo, Seleccion

# (slot_local, slot_visitante, línea inglesa calendario)
DIECISEISAVOS_SLOTS: dict[int, tuple[str, str, str]] = {
    73: ("P2:A", "P2:B", "Group A Runners Up v Group B Runners Up"),
    74: ("P1:E", "T:ABCDF", "Group E Winners v Group A/B/C/D/F 3rd Place"),
    75: ("P1:F", "P2:C", "Group F Winners v Group C Runners Up"),
    76: ("P1:C", "P2:F", "Group C Winners v Group F Runners Up"),
    77: ("P1:I", "T:CDFGH", "Group I Winners v Group C/D/F/G/H 3rd Place"),
    78: ("P2:E", "P2:I", "Group E Runners Up v Group I Runners Up"),
    79: ("P1:A", "T:CEFHI", "Group A Winners v Group C/E/F/H/I 3rd Place"),
    80: ("P1:L", "T:EHIJK", "Group L Winners v Group E/H/I/J/K 3rd Place"),
    81: ("P1:D", "T:BEFIJ", "Group D Winners v Group B/E/F/I/J 3rd Place"),
    82: ("P1:G", "T:AEHIJ", "Group G Winners v Group A/E/H/I/J 3rd Place"),
    83: ("P2:K", "P2:L", "Group K Runners Up v Group L Runners Up"),
    84: ("P1:H", "P2:J", "Group H Winners v Group J Runners Up"),
    85: ("P1:B", "T:EFGIJ", "Group B Winners v Group E/F/G/I/J 3rd Place"),
    86: ("P1:J", "P2:H", "Group J Winners v Group H Runners Up"),
    87: ("P1:K", "T:DEIJL", "Group K Winners v Group D/E/I/J/L 3rd Place"),
    88: ("P2:D", "P2:G", "Group D Runners Up v Group G Runners Up"),
}

_RE_P = re.compile(r"^P([12]):([A-L])$")
_RE_T = re.compile(r"^T:([A-L]+)$")


def slug_grupo_desde_letra(letra: str) -> str:
    return f"grupo-{letra.strip().lower()}"


def letras_desde_slot_tercero(slot: str) -> frozenset[str] | None:
    m = _RE_T.match(slot.strip().upper())
    if not m:
        return None
    return frozenset(m.group(1))


def resolver_puesto_grupo(letra: str, puesto: int):
    """Devuelve la selección en ``puesto`` (1 o 2) del grupo ``letra``, o None."""
    from torneo.models import ClasificacionGrupo

    slug = slug_grupo_desde_letra(letra)
    try:
        fila = ClasificacionGrupo.objects.select_related("seleccion").get(
            grupo__slug=slug,
            posicion=puesto,
        )
    except ClasificacionGrupo.DoesNotExist:
        return None
    return fila.seleccion


def resolver_slot_p1_p2(slot: str):
    """Resuelve solo huecos ``P1:X`` / ``P2:X``."""
    s = slot.strip().upper()
    m = _RE_P.match(s)
    if not m:
        return None
    puesto = int(m.group(1))
    letra = m.group(2)
    return resolver_puesto_grupo(letra, puesto)


def terceros_candidatos_para_letras(letras: frozenset[str]) -> list["ClasificacionGrupo"]:
    """Terceros (pos. 3) de los grupos cuya letra está en ``letras``, orden FIFA inter-grupos."""
    from torneo.models import ClasificacionGrupo
    from torneo.ranking_terceros import ranking_mejores_terceros

    slugs = {slug_grupo_desde_letra(x) for x in letras}
    out: list[ClasificacionGrupo] = []
    for c in ranking_mejores_terceros():
        if c.grupo.slug in slugs:
            out.append(c)
    return out


def resumen_resolucion_partido(numero: int, slot_local: str, slot_visitante: str) -> dict:
    """
    Diccionario para API: resolución parcial + candidatos 3º donde aplique ``T:``.

    No asigna terceros a huecos ``T:`` (falta matriz FIFA).
    """
    loc = resolver_slot_p1_p2(slot_local)
    vis = resolver_slot_p1_p2(slot_visitante)
    data: dict = {
        "numero_partido": numero,
        "slot_local": slot_local,
        "slot_visitante": slot_visitante,
        "seleccion_local_slug": loc.slug if loc else None,
        "seleccion_visitante_slug": vis.slug if vis else None,
        "hueco_tercero_local": _RE_T.match(slot_local.strip().upper()) is not None,
        "hueco_tercero_visitante": _RE_T.match(slot_visitante.strip().upper()) is not None,
        "candidatos_tercero_local": [],
        "candidatos_tercero_visitante": [],
    }
    lt = letras_desde_slot_tercero(slot_local)
    if lt:
        data["candidatos_tercero_local"] = [
            {"grupo_slug": c.grupo.slug, "seleccion_slug": c.seleccion.slug, "puntos": c.puntos}
            for c in terceros_candidatos_para_letras(lt)
        ]
    vt = letras_desde_slot_tercero(slot_visitante)
    if vt:
        data["candidatos_tercero_visitante"] = [
            {"grupo_slug": c.grupo.slug, "seleccion_slug": c.seleccion.slug, "puntos": c.puntos}
            for c in terceros_candidatos_para_letras(vt)
        ]
    return data

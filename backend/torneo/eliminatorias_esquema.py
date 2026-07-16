"""
Esquema FIFA de eliminatorias **posterior a dieciseisavos** (M89–M104).

Códigos de hueco:
- ``W74`` = ganador del partido **74** (``numero_partido``).
- ``L101`` = perdedor del partido **101** (solo M103, tercer puesto).

Fuente: cuadro oficial FIFA (Mundial 2026), reflejado en
``management/partidos/calendario_mundial2026.md``.
"""

from __future__ import annotations

import re
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from torneo.models import Partido, Seleccion

# (slot_local, slot_visitante, línea inglesa calendario)
ELIMINATORIA_POST_R32_SLOTS: dict[int, tuple[str, str, str]] = {
    89: ("W73", "W75", "Match 73 Winner v Match 75 Winner"),
    90: ("W74", "W77", "Match 74 Winner v Match 77 Winner"),
    91: ("W76", "W78", "Match 76 Winner v Match 78 Winner"),
    92: ("W79", "W80", "Match 79 Winner v Match 80 Winner"),
    93: ("W83", "W84", "Match 83 Winner v Match 84 Winner"),
    94: ("W81", "W82", "Match 81 Winner v Match 82 Winner"),
    95: ("W86", "W88", "Match 86 Winner v Match 88 Winner"),
    96: ("W85", "W87", "Match 85 Winner v Match 87 Winner"),
    97: ("W89", "W90", "Match 89 Winner v Match 90 Winner"),
    98: ("W91", "W92", "Match 91 Winner v Match 92 Winner"),
    99: ("W93", "W94", "Match 93 Winner v Match 94 Winner"),
    100: ("W95", "W96", "Match 95 Winner v Match 96 Winner"),
    101: ("W97", "W99", "Match 97 Winner v Match 99 Winner"),
    102: ("W98", "W100", "Match 98 Winner v Match 100 Winner"),
    103: ("L101", "L102", "Match 101 Loser v Match 102 Loser"),
    104: ("W101", "W102", "Match 101 Winner v Match 102 Winner"),
}

_RE_W = re.compile(r"^W(\d+)$", re.I)
_RE_L = re.compile(r"^L(\d+)$", re.I)


def _partido_por_numero(numero: int) -> "Partido | None":
    from torneo.models import Partido

    return Partido.objects.filter(numero_partido=numero).select_related(
        "seleccion_local",
        "seleccion_visitante",
    ).first()


def ganador_partido_numero(numero: int) -> "Seleccion | None":
    """Selección ganadora si el partido está finalizado y hay marcador decidido."""
    p = _partido_por_numero(numero)
    if p is None:
        return None
    from torneo.models import Partido
    from torneo.resultado_partido import ganador_seleccion

    if p.estado != Partido.Estado.FINALIZADO:
        return None
    return ganador_seleccion(p)


def perdedor_partido_numero(numero: int) -> "Seleccion | None":
    p = _partido_por_numero(numero)
    if p is None:
        return None
    from torneo.models import Partido
    from torneo.resultado_partido import perdedor_seleccion

    if p.estado != Partido.Estado.FINALIZADO:
        return None
    return perdedor_seleccion(p)


def resolver_slot_w_l(slot: str) -> "Seleccion | None":
    s = slot.strip().upper()
    m_w = _RE_W.match(s)
    if m_w:
        return ganador_partido_numero(int(m_w.group(1)))
    m_l = _RE_L.match(s)
    if m_l:
        return perdedor_partido_numero(int(m_l.group(1)))
    return None


def _info_previo(slot: str) -> dict:
    """Metadatos del hueco Wn/Ln para la API (sin resolver selección)."""
    s = slot.strip().upper()
    m_w = _RE_W.match(s)
    if m_w:
        n = int(m_w.group(1))
        g = ganador_partido_numero(n)
        return {
            "tipo": "ganador_de",
            "partido_numero": n,
            "resuelto": g is not None,
            "seleccion_slug": g.slug if g else None,
        }
    m_l = _RE_L.match(s)
    if m_l:
        n = int(m_l.group(1))
        p = perdedor_partido_numero(n)
        return {
            "tipo": "perdedor_de",
            "partido_numero": n,
            "resuelto": p is not None,
            "seleccion_slug": p.slug if p else None,
        }
    return {"tipo": "desconocido", "partido_numero": None, "resuelto": False, "seleccion_slug": None}


def resumen_eliminatoria_partido(numero: int, slot_local: str, slot_visitante: str) -> dict:
    """Resolución de slots W/L para un partido M89–M104."""
    loc = resolver_slot_w_l(slot_local)
    vis = resolver_slot_w_l(slot_visitante)
    return {
        "numero_partido": numero,
        "slot_local": slot_local,
        "slot_visitante": slot_visitante,
        "seleccion_local_slug": loc.slug if loc else None,
        "seleccion_visitante_slug": vis.slug if vis else None,
        "previo_local": _info_previo(slot_local),
        "previo_visitante": _info_previo(slot_visitante),
    }

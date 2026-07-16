"""
Resolución de resultado: goles reglamentario/prórroga y desempate por penaltis.

Convención de visualización (UI):
  Equipo A (5) 0 – 0 (4) Equipo B
→ ``goles_*`` = marcador tras 90'+prórroga (sin penaltis);
  ``penaltis_*`` = tanda de penaltis (solo si hubo).
"""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from torneo.models import Partido, Seleccion


def ganador_seleccion(partido: "Partido") -> "Seleccion | None":
    """Ganador del partido: penaltis si están definidos; si no, goles."""
    if not partido.seleccion_local_id or not partido.seleccion_visitante_id:
        return None

    pl = partido.penaltis_local
    pv = partido.penaltis_visitante
    if pl is not None and pv is not None:
        if pl > pv:
            return partido.seleccion_local
        if pv > pl:
            return partido.seleccion_visitante
        return None

    gl = partido.goles_local
    gv = partido.goles_visitante
    if gl is None or gv is None:
        return None
    if gl > gv:
        return partido.seleccion_local
    if gv > gl:
        return partido.seleccion_visitante
    return None


def perdedor_seleccion(partido: "Partido") -> "Seleccion | None":
    g = ganador_seleccion(partido)
    if g is None:
        return None
    if g.pk == partido.seleccion_local_id:
        return partido.seleccion_visitante
    return partido.seleccion_local


def tiene_resultado_desempatado(partido: "Partido") -> bool:
    return ganador_seleccion(partido) is not None


def partido_finalizado_con_ganador(partido: "Partido") -> bool:
    from torneo.models import Partido

    if partido.estado != Partido.Estado.FINALIZADO:
        return False
    return tiene_resultado_desempatado(partido)

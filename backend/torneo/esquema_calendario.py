"""Fusionar equipos reales del modelo ``Partido`` en respuestas de esquema FIFA."""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from torneo.models import Partido

SLUG_CLASIFICADO_PENDIENTE = "clasificado-pendiente"


def fusionar_equipos_partido_en_resumen(res: dict, partido: Partido | None) -> None:
    """
    Si el partido tiene selecciones asignadas en BD (p. ej. tras ``progresar_dieciseisavos``),
    prevalecen sobre la resolución parcial del esquema (huecos ``T:`` sin matriz FIFA).
    """
    if partido is None:
        return
    res["partido_id"] = partido.pk
    res["calendario_seleccion_local_slug"] = partido.seleccion_local.slug
    res["calendario_seleccion_visitante_slug"] = partido.seleccion_visitante.slug
    if partido.seleccion_local.slug != SLUG_CLASIFICADO_PENDIENTE:
        res["seleccion_local_slug"] = partido.seleccion_local.slug
        res["hueco_tercero_local"] = False
    if partido.seleccion_visitante.slug != SLUG_CLASIFICADO_PENDIENTE:
        res["seleccion_visitante_slug"] = partido.seleccion_visitante.slug
        res["hueco_tercero_visitante"] = False

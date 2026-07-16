"""Asignación de jornada (1–3) en fase de grupos para el match ticker y filtros."""

from __future__ import annotations

from torneo.models import Grupo, Partido


def asignar_jornadas_fase_grupos() -> int:
    """
    Por cada grupo, ordena los partidos de fase grupos por fecha y asigna:
    parejas 0–1 → jornada 1, 2–3 → jornada 2, 4–5 → jornada 3 (6 partidos por grupo).
    Devuelve el número de filas actualizadas.
    """
    actualizados = 0
    for grupo in Grupo.objects.all():
        lista = list(
            Partido.objects.filter(
                grupo=grupo,
                fase=Partido.Fase.GRUPOS,
            ).order_by("fecha_hora_espana", "numero_partido")
        )
        if not lista:
            continue
        for i, p in enumerate(lista):
            jornada = min(3, i // 2 + 1)
            if p.jornada != jornada:
                Partido.objects.filter(pk=p.pk).update(jornada=jornada)
                actualizados += 1
    return actualizados

"""
Semilla de ClasificacionGrupo (12 grupos × 4 equipos = 48 filas, estadísticas en cero).

Idempotencia: solo crea filas que no existan (grupo + selección). Las estadísticas
y posiciones se recalculan con `torneo.clasificacion_grupo_fifa.recalcular_clasificacion_grupo`
(partidos finalizados) o `recalcular_todos_los_grupos` / comando `recalcular_clasificacion_grupos`.
"""

from __future__ import annotations

from typing import TypedDict

from django.db import transaction
from django.db.models import F

from torneo.models import ClasificacionGrupo, Grupo, Seleccion


class ResultadoClasificacionInicial(TypedDict):
    creadas: int
    existentes: int
    grupos_procesados: int


@transaction.atomic
def asegurar_clasificacion_grupos_inicial() -> ResultadoClasificacionInicial:
    """
    Garantiza una fila de clasificación por selección con grupo asignado (48 equipos).

    Orden inicial de posición 1–4: ranking FIFA ascendente (mejor ranking = posición
    más alta), desempate por nombre.
    """
    creadas = 0
    existentes = 0
    grupos_procesados = 0

    for grupo in Grupo.objects.order_by("orden", "slug"):
        selecciones = list(
            Seleccion.objects.filter(grupo=grupo, clasificada=True).order_by(
                F("posicion_ranking_fifa").asc(nulls_last=True),
                "nombre",
            )
        )
        if not selecciones:
            continue
        if len(selecciones) != 4:
            raise ValueError(
                f"El grupo «{grupo.nombre}» ({grupo.slug}) tiene "
                f"{len(selecciones)} selecciones clasificadas; se esperaban 4."
            )
        grupos_procesados += 1
        for posicion, seleccion in enumerate(selecciones, start=1):
            _, was_created = ClasificacionGrupo.objects.get_or_create(
                grupo=grupo,
                seleccion=seleccion,
                defaults={
                    "partidos_jugados": 0,
                    "ganados": 0,
                    "empatados": 0,
                    "perdidos": 0,
                    "goles_favor": 0,
                    "goles_contra": 0,
                    "diferencia_goles": 0,
                    "puntos": 0,
                    "posicion": posicion,
                },
            )
            if was_created:
                creadas += 1
            else:
                existentes += 1

    return {
        "creadas": creadas,
        "existentes": existentes,
        "grupos_procesados": grupos_procesados,
    }

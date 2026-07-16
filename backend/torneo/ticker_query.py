"""
Lógica del pool de partidos para el match ticker del header.

- Fase de grupos: solo jornada 1 hasta que queden ≤5 partidos no finalizados en J1;
  entonces J1+J2; cuando en J2 queden ≤5 no finalizados, J1+J2+J3.
- Cuando no queda ningún partido de grupos sin finalizar → eliminatorias (todas las
  fases no finalizadas).
- Los partidos finalizados no entran en el ticker (sí en directo y programados).
"""

from __future__ import annotations

from django.db.models import QuerySet

from torneo.models import Partido

UMBRAL_PROXIMA_JORNADA = 5


def _count_grupo_jornada_no_final(jornada: int) -> int:
    return (
        Partido.objects.filter(
            fase=Partido.Fase.GRUPOS,
            jornada=jornada,
        )
        .exclude(estado=Partido.Estado.FINALIZADO)
        .count()
    )


def pool_partidos_ticker_queryset() -> QuerySet[Partido]:
    hay_grupo_sin_finalizar = (
        Partido.objects.filter(fase=Partido.Fase.GRUPOS)
        .exclude(estado=Partido.Estado.FINALIZADO)
        .exists()
    )
    if not hay_grupo_sin_finalizar:
        return Partido.objects.exclude(fase=Partido.Fase.GRUPOS).exclude(
            estado=Partido.Estado.FINALIZADO,
        )

    base_grupos = Partido.objects.filter(fase=Partido.Fase.GRUPOS).exclude(
        estado=Partido.Estado.FINALIZADO,
    )

    n1 = _count_grupo_jornada_no_final(1)
    n2 = _count_grupo_jornada_no_final(2)
    if n1 > UMBRAL_PROXIMA_JORNADA:
        jornadas = [1]
    elif n2 > UMBRAL_PROXIMA_JORNADA:
        jornadas = [1, 2]
    else:
        jornadas = [1, 2, 3]

    qs = base_grupos.filter(jornada__in=jornadas)
    if not qs.exists():
        return base_grupos
    return qs

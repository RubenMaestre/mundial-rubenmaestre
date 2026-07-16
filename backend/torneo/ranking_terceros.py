"""
Ranking de los mejores terceros entre grupos (Mundial 2026).

No aplica head-to-head entre selecciones de grupos distintos.
Orden: puntos → diferencia de goles → goles a favor → Fair Play (menor mejor)
→ ranking FIFA (menor número mejor).
"""

from __future__ import annotations

from torneo.models import ClasificacionGrupo


def ranking_mejores_terceros() -> list[ClasificacionGrupo]:
    """
    Devuelve las filas `ClasificacionGrupo` con `posicion == 3`, ordenadas
    de mejor tercero a peor según criterios FIFA (sin H2H inter-grupos).
    """
    filas = list(
        ClasificacionGrupo.objects.filter(posicion=3)
        .select_related("grupo", "seleccion")
        .order_by("grupo__orden", "seleccion__nombre")
    )

    def clave(c: ClasificacionGrupo) -> tuple:
        fifa = c.seleccion.posicion_ranking_fifa
        fifa_val = fifa if fifa is not None else 999_999
        dg = c.goles_favor - c.goles_contra
        return (
            -c.puntos,
            -dg,
            -c.goles_favor,
            c.fair_play_acumulado,
            fifa_val,
        )

    return sorted(filas, key=clave)

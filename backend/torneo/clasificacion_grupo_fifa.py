"""
Recálculo de la tabla de clasificación por grupo según FIFA Mundial 2026.

Criterios (resumen): entre equipos empatados a puntos en el grupo → mini-liga
head-to-head (puntos, DG, GF entre ellos), recursivo; si persiste → DG/GF del
grupo completo → Fair Play (`fair_play_acumulado`, menor = mejor) → ranking FIFA.

Solo cuenta `Partido` con fase de grupos, `grupo` definido, `estado=finalizado`
y ambos goles informados.
"""

from __future__ import annotations

from dataclasses import dataclass
from itertools import groupby
from typing import Iterable

from django.db import transaction

from torneo.models import ClasificacionGrupo, Grupo, Partido, Seleccion


@dataclass
class StatsAcumulado:
    partidos_jugados: int = 0
    ganados: int = 0
    empatados: int = 0
    perdidos: int = 0
    goles_favor: int = 0
    goles_contra: int = 0
    puntos: int = 0

    @property
    def diferencia_goles(self) -> int:
        return self.goles_favor - self.goles_contra


def _partidos_grupo_validos(grupo: Grupo) -> list[Partido]:
    qs = (
        Partido.objects.filter(
            grupo=grupo,
            fase=Partido.Fase.GRUPOS,
            estado=Partido.Estado.FINALIZADO,
        )
        .select_related("seleccion_local", "seleccion_visitante")
        .order_by("fecha_hora_espana", "numero_partido")
    )
    return [
        p
        for p in qs
        if p.goles_local is not None and p.goles_visitante is not None
    ]


def _stats_globales(
    seleccion_ids: Iterable[int], partidos: list[Partido]
) -> dict[int, StatsAcumulado]:
    ids = set(seleccion_ids)
    stats = {sid: StatsAcumulado() for sid in ids}
    for p in partidos:
        lid, vid = p.seleccion_local_id, p.seleccion_visitante_id
        if lid not in ids or vid not in ids:
            continue
        gl, gv = int(p.goles_local), int(p.goles_visitante)
        for sid, gf, gc, triunfo, empate, derrota in (
            (lid, gl, gv, gl > gv, gl == gv, gl < gv),
            (vid, gv, gl, gv > gl, gv == gl, gv < gl),
        ):
            s = stats[sid]
            s.partidos_jugados += 1
            s.goles_favor += gf
            s.goles_contra += gc
            if triunfo:
                s.ganados += 1
                s.puntos += 3
            elif empate:
                s.empatados += 1
                s.puntos += 1
            else:
                s.perdidos += 1
    return stats


def _stats_head_to_head(
    seleccion_ids: Iterable[int], partidos: list[Partido]
) -> dict[int, StatsAcumulado]:
    ids = set(seleccion_ids)
    stats = {sid: StatsAcumulado() for sid in ids}
    for p in partidos:
        lid, vid = p.seleccion_local_id, p.seleccion_visitante_id
        if lid not in ids or vid not in ids:
            continue
        gl, gv = int(p.goles_local), int(p.goles_visitante)
        for sid, gf, gc, triunfo, empate, derrota in (
            (lid, gl, gv, gl > gv, gl == gv, gl < gv),
            (vid, gv, gl, gv > gl, gv == gl, gv < gl),
        ):
            s = stats[sid]
            s.partidos_jugados += 1
            s.goles_favor += gf
            s.goles_contra += gc
            if triunfo:
                s.ganados += 1
                s.puntos += 3
            elif empate:
                s.empatados += 1
                s.puntos += 1
            else:
                s.perdidos += 1
    return stats


def _tupla_h2h(stats: dict[int, StatsAcumulado], sid: int) -> tuple[int, int, int]:
    s = stats[sid]
    return (s.puntos, s.diferencia_goles, s.goles_favor)


def _orden_por_grupo_general(
    team_ids: list[int],
    global_stats: dict[int, StatsAcumulado],
    fair_play: dict[int, int],
    ranking_fifa: dict[int, int],
) -> list[int]:
    """Paso FIFA tras empate total en H2H: DG/GF del grupo, Fair Play, FIFA."""

    def clave(tid: int) -> tuple:
        g = global_stats[tid]
        return (
            -g.diferencia_goles,
            -g.goles_favor,
            fair_play.get(tid, 0),
            ranking_fifa.get(tid, 999_999),
        )

    return sorted(team_ids, key=clave)


def _rank_head_to_head_recursivo(
    team_ids: list[int],
    partidos: list[Partido],
    global_stats: dict[int, StatsAcumulado],
    fair_play: dict[int, int],
    ranking_fifa: dict[int, int],
) -> list[int]:
    if len(team_ids) <= 1:
        return list(team_ids)

    h2h = _stats_head_to_head(team_ids, partidos)
    tuplas = {_tupla_h2h(h2h, t) for t in team_ids}

    if len(tuplas) == 1:
        return _orden_por_grupo_general(
            list(team_ids), global_stats, fair_play, ranking_fifa
        )

    ordenados = sorted(team_ids, key=lambda t: _tupla_h2h(h2h, t), reverse=True)
    resultado: list[int] = []
    for _clave, grupo in groupby(ordenados, key=lambda t: _tupla_h2h(h2h, t)):
        bloque = list(grupo)
        if len(bloque) == 1:
            resultado.extend(bloque)
        else:
            resultado.extend(
                _rank_head_to_head_recursivo(
                    bloque, partidos, global_stats, fair_play, ranking_fifa
                )
            )
    return resultado


def _clasificar_equipos_grupo(
    seleccion_ids: list[int],
    partidos: list[Partido],
    global_stats: dict[int, StatsAcumulado],
    fair_play: dict[int, int],
    ranking_fifa: dict[int, int],
) -> list[int]:
    """Orden de mejor a peor (1ª posición → última)."""
    if not seleccion_ids:
        return []
    if len(seleccion_ids) == 1:
        return seleccion_ids

    # Cubetas por puntos totales en el grupo (descendente)
    por_puntos = sorted(seleccion_ids, key=lambda t: global_stats[t].puntos, reverse=True)
    orden_final: list[int] = []
    for _pts, cubeta in groupby(por_puntos, key=lambda t: global_stats[t].puntos):
        equipos = list(cubeta)
        if len(equipos) == 1:
            orden_final.extend(equipos)
        else:
            orden_final.extend(
                _rank_head_to_head_recursivo(
                    equipos, partidos, global_stats, fair_play, ranking_fifa
                )
            )
    return orden_final


@transaction.atomic
def recalcular_clasificacion_grupo(grupo: Grupo) -> bool:
    """
    Recalcula PJ/PG/PE/PP/GF/GC/puntos/diferencia/posición para las filas
    `ClasificacionGrupo` del grupo. Conserva `fair_play_acumulado` existente.

    Returns:
        True si se actualizó algo; False si no hay 4 selecciones clasificadas en el grupo.
    """
    selecciones = list(
        Seleccion.objects.filter(grupo=grupo, clasificada=True).order_by("nombre")
    )
    if len(selecciones) != 4:
        return False

    partidos = _partidos_grupo_validos(grupo)
    ids = [s.id for s in selecciones]
    global_stats = _stats_globales(ids, partidos)

    filas = {
        c.seleccion_id: c
        for c in ClasificacionGrupo.objects.filter(grupo=grupo).select_related(
            "seleccion"
        )
    }
    fair_play = {sid: filas[sid].fair_play_acumulado for sid in ids if sid in filas}
    for sid in ids:
        fair_play.setdefault(sid, 0)

    ranking_fifa = {
        s.id: (s.posicion_ranking_fifa if s.posicion_ranking_fifa is not None else 999_999)
        for s in selecciones
    }

    orden = _clasificar_equipos_grupo(ids, partidos, global_stats, fair_play, ranking_fifa)

    a_guardar: list[ClasificacionGrupo] = []
    for pos, sid in enumerate(orden, start=1):
        row = filas.get(sid)
        if row is None:
            continue
        st = global_stats[sid]
        row.posicion = pos
        row.partidos_jugados = st.partidos_jugados
        row.ganados = st.ganados
        row.empatados = st.empatados
        row.perdidos = st.perdidos
        row.goles_favor = st.goles_favor
        row.goles_contra = st.goles_contra
        row.puntos = st.puntos
        row.diferencia_goles = st.diferencia_goles
        a_guardar.append(row)

    if a_guardar:
        ClasificacionGrupo.objects.bulk_update(
            a_guardar,
            fields=[
                "posicion",
                "partidos_jugados",
                "ganados",
                "empatados",
                "perdidos",
                "goles_favor",
                "goles_contra",
                "puntos",
                "diferencia_goles",
            ],
        )
    return True


def recalcular_todos_los_grupos() -> int:
    """Recalcula todos los grupos con 4 selecciones clasificadas. Devuelve cuántos grupos procesó."""
    n = 0
    for grupo in Grupo.objects.order_by("orden", "slug"):
        if recalcular_clasificacion_grupo(grupo):
            n += 1
    return n

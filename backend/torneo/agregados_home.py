"""Métricas agregadas para la home (Data Room en columna)."""

from __future__ import annotations

from collections import defaultdict
from typing import Any

from .models import Grupo, Partido, PartidoSnapshotApiFootball


def partidos_jugados_count() -> int:
    return Partido.objects.filter(estado=Partido.Estado.FINALIZADO).count()


def goles_por_grupo_fase_grupos() -> dict[int, int]:
    """Suma de goles (local + visitante) por partido, solo fase de grupos con marcador."""
    acum: dict[int, int] = defaultdict(int)
    qs = Partido.objects.filter(
        fase=Partido.Fase.GRUPOS,
        grupo_id__isnull=False,
    ).values("grupo_id", "goles_local", "goles_visitante")
    for row in qs:
        gl, gv = row["goles_local"], row["goles_visitante"]
        if gl is None or gv is None:
            continue
        gid = row["grupo_id"]
        if gid is None:
            continue
        acum[int(gid)] += int(gl) + int(gv)
    return dict(acum)


def _parse_stat_int(valor: Any) -> int:
    if valor is None or valor == "":
        return 0
    if isinstance(valor, bool):
        return 0
    if isinstance(valor, int):
        return max(0, valor)
    s = str(valor).strip().rstrip("%")
    try:
        return max(0, int(float(s)))
    except (TypeError, ValueError):
        return 0


def tarjetas_partido_desde_estadisticas(payload: dict[str, Any] | None) -> int:
    """Amarillas + rojas del partido según ``fixtures/statistics``."""
    if not payload or not isinstance(payload, dict):
        return 0
    resp = payload.get("response")
    if not isinstance(resp, list):
        return 0
    total = 0
    for bloque in resp:
        if not isinstance(bloque, dict):
            continue
        stats = bloque.get("statistics") or []
        if not isinstance(stats, list):
            continue
        for item in stats:
            if not isinstance(item, dict):
                continue
            tipo = item.get("type")
            if tipo == "Yellow Cards":
                total += _parse_stat_int(item.get("value"))
            elif tipo == "Red Cards":
                total += _parse_stat_int(item.get("value"))
    return total


def tarjetas_por_grupo_fase_grupos() -> dict[int, int]:
    """Suma de tarjetas (stats API) por grupo, solo partidos de fase de grupos con snapshot."""
    acum: dict[int, int] = defaultdict(int)
    qs = Partido.objects.filter(
        fase=Partido.Fase.GRUPOS,
        grupo_id__isnull=False,
    ).select_related("grupo", "snapshot_api_football")
    for p in qs.iterator(chunk_size=50):
        gid = p.grupo_id
        if gid is None:
            continue
        try:
            snap = p.snapshot_api_football
        except PartidoSnapshotApiFootball.DoesNotExist:
            continue
        t = tarjetas_partido_desde_estadisticas(snap.payload_estadisticas)
        if t:
            acum[int(gid)] += t
    return dict(acum)


def _grupo_destacado(
    por_grupo: dict[int, int],
    *,
    grupos_por_id: dict[int, Grupo],
) -> dict[str, Any] | None:
    """Grupo con mayor valor; empate → menor ``orden``."""
    if not grupos_por_id:
        return None
    if not por_grupo:
        g0 = min(grupos_por_id.values(), key=lambda g: (g.orden, g.slug))
        return {"slug": g0.slug, "nombre": g0.nombre, "valor": 0}
    max_v = max(por_grupo.values())
    candidatos = [gid for gid, v in por_grupo.items() if v == max_v and gid in grupos_por_id]
    if not candidatos:
        g0 = min(grupos_por_id.values(), key=lambda g: (g.orden, g.slug))
        return {"slug": g0.slug, "nombre": g0.nombre, "valor": 0}
    best_id = min(candidatos, key=lambda gid: (grupos_por_id[gid].orden, grupos_por_id[gid].slug))
    g = grupos_por_id[best_id]
    return {"slug": g.slug, "nombre": g.nombre, "valor": max_v}


def resumen_grupos_home() -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
    """``(grupo_max_goles, grupo_max_tarjetas)`` para JSON de resumen."""
    grupos = list(Grupo.objects.all().order_by("orden", "nombre"))
    if not grupos:
        return None, None
    grupos_por_id = {g.id: g for g in grupos}

    goles_pg = goles_por_grupo_fase_grupos()
    tarj_pg = tarjetas_por_grupo_fase_grupos()

    for g in grupos:
        goles_pg.setdefault(g.id, 0)
        tarj_pg.setdefault(g.id, 0)

    return _grupo_destacado(goles_pg, grupos_por_id=grupos_por_id), _grupo_destacado(
        tarj_pg,
        grupos_por_id=grupos_por_id,
    )

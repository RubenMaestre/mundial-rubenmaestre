"""
Insights del Data Room restringidos a la fase eliminatoria (dieciseisavos → final).
"""

from __future__ import annotations

from collections import defaultdict
from typing import Any

from .agregados_home import _parse_stat_int, tarjetas_partido_desde_estadisticas
from .data_room_insights import (
    _fila_jugador_insight,
    _fila_seleccion,
    _int_seguro,
    _seleccion_id_por_team_api,
)
from .models import Jugador, Partido, PartidoSnapshotApiFootball, Seleccion
from .stats_desde_snapshots import _valor_stat_lista, acumulado_torneo_global_por_jugador

FASES_ELIMINATORIAS: tuple[str, ...] = (
    Partido.Fase.DIECISEISAVOS,
    Partido.Fase.OCTAVOS,
    Partido.Fase.CUARTOS,
    Partido.Fase.SEMIFINAL,
    Partido.Fase.TERCER_PUESTO,
    Partido.Fase.FINAL,
)


def _qs_eliminatorias():
    return Partido.objects.filter(fase__in=FASES_ELIMINATORIAS)


def construir_insights_eliminatorias() -> dict[str, Any]:
    agg = acumulado_torneo_global_por_jugador(fases=FASES_ELIMINATORIAS)
    api_ids = [k for k, v in agg.items() if int(v.get("minutos", 0) or 0) >= 1]
    jugadores_qs = Jugador.objects.filter(api_football_id__in=api_ids or [0]).select_related("seleccion")
    j_map: dict[int, Jugador] = {}
    for j in jugadores_qs:
        if j.api_football_id is not None:
            j_map[int(j.api_football_id)] = j

    mas_min = mas_gol = None
    best_mins = -1
    best_goals = -1

    for api_id in api_ids:
        rec = agg[api_id]
        m = int(rec.get("minutos", 0) or 0)
        g = int(rec.get("goles", 0) or 0)
        j = j_map.get(api_id)

        if m > best_mins or (m == best_mins and (j and j.nombre or "") < (mas_min or {}).get("nombre", "")):
            best_mins = m
            mas_min = _fila_jugador_insight(api_id, rec, j_map)
            mas_min["valor"] = m

        if g > best_goals or (g == best_goals and m > (mas_gol or {}).get("valor", -1)):
            best_goals = g
            mas_gol = _fila_jugador_insight(api_id, rec, j_map)
            mas_gol["valor"] = g

    gf: dict[int, int] = defaultdict(int)
    gc: dict[int, int] = defaultdict(int)
    pj: dict[int, int] = defaultdict(int)
    nombres: dict[int, tuple[str, str]] = {}
    goles_totales = 0
    partidos_finalizados = 0
    partidos_con_prorroga = 0
    partidos_decididos_penaltis = 0

    for p in (
        _qs_eliminatorias()
        .filter(estado=Partido.Estado.FINALIZADO)
        .filter(goles_local__isnull=False, goles_visitante__isnull=False)
        .select_related("seleccion_local", "seleccion_visitante")
    ):
        gl, gv = int(p.goles_local or 0), int(p.goles_visitante or 0)
        goles_totales += gl + gv
        partidos_finalizados += 1
        if p.hubo_prorroga:
            partidos_con_prorroga += 1
        if p.penaltis_local is not None and p.penaltis_visitante is not None:
            partidos_decididos_penaltis += 1

        li, vi = p.seleccion_local_id, p.seleccion_visitante_id
        gf[li] += gl
        gc[li] += gv
        pj[li] += 1
        gf[vi] += gv
        gc[vi] += gl
        pj[vi] += 1
        nombres[li] = (p.seleccion_local.slug, p.seleccion_local.nombre)
        nombres[vi] = (p.seleccion_visitante.slug, p.seleccion_visitante.nombre)

    def rank_teams(key_fn, *, reverse: bool) -> dict[str, Any] | None:
        candidatos = [(sid, key_fn(sid)) for sid in pj if pj[sid] >= 1]
        if not candidatos:
            return None
        candidatos.sort(key=lambda x: (x[1], nombres.get(x[0], ("", ""))[1]), reverse=reverse)
        sid, val = candidatos[0]
        slug, nombre = nombres.get(sid, ("", ""))
        return _fila_seleccion(slug, nombre, val, {"partidos": pj[sid]})

    mas_gf = rank_teams(lambda s: gf[s], reverse=True)
    menos_gf = rank_teams(lambda s: gf[s], reverse=False)

    bucket: dict[int, dict[str, float]] = defaultdict(
        lambda: {"pos_sum": 0.0, "pos_n": 0.0},
    )
    for snap in (
        PartidoSnapshotApiFootball.objects.exclude(payload_estadisticas__isnull=True)
        .filter(partido__fase__in=FASES_ELIMINATORIAS)
        .select_related("partido", "partido__seleccion_local", "partido__seleccion_visitante")
        .iterator(chunk_size=60)
    ):
        payload = snap.payload_estadisticas
        if not payload or not isinstance(payload, dict):
            continue
        resp = payload.get("response")
        if not isinstance(resp, list):
            continue
        partido = snap.partido
        for bloque in resp:
            if not isinstance(bloque, dict):
                continue
            team = bloque.get("team") or {}
            tid_api = _int_seguro(team.get("id"))
            if tid_api == 0:
                continue
            sid = _seleccion_id_por_team_api(partido, tid_api)
            if sid is None:
                continue
            b = bucket[sid]
            stats = bloque.get("statistics") or []
            if not isinstance(stats, list):
                continue
            pos_v = _valor_stat_lista(stats, "Ball Possession")
            if pos_v is not None:
                s = str(pos_v).strip().rstrip("%")
                try:
                    pv = float(s)
                    if pv > 0:
                        b["pos_sum"] += pv
                        b["pos_n"] += 1
                except ValueError:
                    pass

    def rank_posesion(reverse: bool) -> dict[str, Any] | None:
        rows: list[tuple[int, float]] = []
        for sid, b in bucket.items():
            if b["pos_n"] <= 0:
                continue
            v = b["pos_sum"] / b["pos_n"]
            if sid not in nombres:
                sel = Seleccion.objects.filter(id=sid).only("slug", "nombre").first()
                if sel:
                    nombres[sid] = (sel.slug, sel.nombre)
                else:
                    continue
            rows.append((sid, v))
        if not rows:
            return None
        rows.sort(key=lambda x: (x[1], nombres[x[0]][1]), reverse=reverse)
        sid, val = rows[0]
        slug, nombre = nombres[sid]
        return _fila_seleccion(
            slug,
            nombre,
            round(val, 1),
            {"partidos": pj.get(sid, 0), "muestras_posesion": int(bucket[sid]["pos_n"])},
        )

    mas_pos = rank_posesion(reverse=True)

    partido_mas_goles = partido_mas_tarjetas = ultimo_penaltis = None
    max_gol_p = -1
    max_tar_p = -1

    for p in (
        _qs_eliminatorias()
        .filter(estado=Partido.Estado.FINALIZADO)
        .select_related("seleccion_local", "seleccion_visitante")
        .order_by("-numero_partido")
    ):
        if p.goles_local is not None and p.goles_visitante is not None:
            tg = int(p.goles_local) + int(p.goles_visitante)
            if tg > max_gol_p:
                max_gol_p = tg
                partido_mas_goles = {
                    "numero_partido": p.numero_partido,
                    "local": p.seleccion_local.nombre,
                    "visitante": p.seleccion_visitante.nombre,
                    "goles_local": int(p.goles_local),
                    "goles_visitante": int(p.goles_visitante),
                }
        try:
            snap = p.snapshot_api_football
            tt = tarjetas_partido_desde_estadisticas(snap.payload_estadisticas)
        except PartidoSnapshotApiFootball.DoesNotExist:
            tt = 0
        if tt > max_tar_p:
            max_tar_p = tt
            partido_mas_tarjetas = {
                "numero_partido": p.numero_partido,
                "local": p.seleccion_local.nombre,
                "visitante": p.seleccion_visitante.nombre,
                "tarjetas": tt,
            }
        if (
            ultimo_penaltis is None
            and p.penaltis_local is not None
            and p.penaltis_visitante is not None
        ):
            ultimo_penaltis = {
                "numero_partido": p.numero_partido,
                "local": p.seleccion_local.nombre,
                "visitante": p.seleccion_visitante.nombre,
                "penaltis_local": int(p.penaltis_local),
                "penaltis_visitante": int(p.penaltis_visitante),
            }

    partidos_programados = _qs_eliminatorias().count()
    media_goles = (
        round(goles_totales / partidos_finalizados, 2) if partidos_finalizados > 0 else None
    )

    return {
        "resumen": {
            "partidos_programados": partidos_programados,
            "partidos_finalizados": partidos_finalizados,
            "goles_totales": goles_totales,
            "media_goles_por_partido": media_goles,
            "partidos_con_prorroga": partidos_con_prorroga,
            "partidos_decididos_penaltis": partidos_decididos_penaltis,
            "jugadores_con_minuto": len(api_ids),
            "selecciones_con_partido": len(pj),
        },
        "jugador": {
            "mas_goles": mas_gol,
            "mas_minutos": mas_min,
        },
        "seleccion": {
            "mas_goles_favor": mas_gf,
            "menos_goles_favor": menos_gf,
            "mas_posesion_media_pct": mas_pos,
        },
        "partido": {
            "mas_goles": partido_mas_goles,
            "mas_tarjetas_estadisticas": partido_mas_tarjetas,
            "ultimo_decidido_penaltis": ultimo_penaltis,
        },
    }

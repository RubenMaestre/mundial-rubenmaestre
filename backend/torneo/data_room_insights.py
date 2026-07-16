"""
Insights agregados para la página Data Room (torneo completo).

Fuentes:
- ``payload_jugadores`` / ``acumulado_torneo_global_por_jugador`` (minutos, goles, tarjetas…).
- Partidos finalizados (marcador oficial: goles a favor / en contra).
- ``payload_estadisticas`` (posesión, córners, tiros… por equipo y partido).
- Grupos: goles totales en fase de grupos (mismo criterio que ``agregados_home``).
"""

from __future__ import annotations

from collections import defaultdict
from typing import Any

from .agregados_home import _parse_stat_int, goles_por_grupo_fase_grupos, tarjetas_partido_desde_estadisticas
from .models import Grupo, Jugador, Partido, PartidoSnapshotApiFootball, Seleccion
from .stats_desde_snapshots import (
    _valor_stat_lista,
    acumulado_torneo_global_por_jugador,
)


def _int_seguro(v: Any) -> int:
    if v is None or v == "":
        return 0
    try:
        return int(v)
    except (TypeError, ValueError):
        return 0


def _seleccion_id_por_team_api(partido: Partido, team_api_id: int) -> int | None:
    tid = int(team_api_id)
    for sel in (partido.seleccion_local, partido.seleccion_visitante):
        if sel.api_football_team_id is not None and int(sel.api_football_team_id) == tid:
            return int(sel.id)
    return None


def _fila_jugador_insight(
    api_id: int,
    rec: dict[str, Any],
    j_map: dict[int, Jugador],
) -> dict[str, Any]:
    j = j_map.get(api_id)
    nombre = (j.nombre if j else "") or f"Jugador #{api_id}"
    slug_sel = (j.seleccion.slug if j and j.seleccion else "") or ""
    nom_sel = (j.seleccion.nombre if j and j.seleccion else "") or ""
    return {
        "jugador_id": j.id if j else None,
        "api_football_id": api_id,
        "nombre": nombre,
        "seleccion_slug": slug_sel,
        "seleccion_nombre": nom_sel,
        "valor": int(rec.get("minutos", 0) or 0),
        "goles": int(rec.get("goles", 0) or 0),
        "edad": int(j.edad) if j and j.edad is not None else None,
        "foto_url": (j.foto_url if j else "") or "",
    }


def _fila_seleccion(slug: str, nombre: str, valor: float | int, extra: dict[str, Any] | None = None) -> dict[str, Any]:
    out: dict[str, Any] = {"slug": slug, "nombre": nombre, "valor": valor}
    if extra:
        out.update(extra)
    return out


def construir_data_room_insights() -> dict[str, Any]:
    agg = acumulado_torneo_global_por_jugador()
    api_ids = [k for k, v in agg.items() if int(v.get("minutos", 0) or 0) >= 1]
    jugadores_qs = Jugador.objects.filter(api_football_id__in=api_ids or [0]).select_related("seleccion")
    j_map: dict[int, Jugador] = {}
    for j in jugadores_qs:
        if j.api_football_id is not None:
            j_map[int(j.api_football_id)] = j

    # —— Jugadores (minutos, edad, goles) ——
    mas_min = menos_min = None
    mas_gol = None
    mas_vet = mas_jov = None
    best_mins = -1
    worst_mins = 10**9
    best_goals = -1
    best_age = -1
    worst_age = 10**9

    for api_id in api_ids:
        rec = agg[api_id]
        m = int(rec.get("minutos", 0) or 0)
        g = int(rec.get("goles", 0) or 0)
        j = j_map.get(api_id)

        if m > best_mins or (m == best_mins and (j and j.nombre or "") < (mas_min or {}).get("nombre", "")):
            best_mins = m
            mas_min = _fila_jugador_insight(api_id, rec, j_map)
            mas_min["valor"] = m

        if m < worst_mins or (m == worst_mins and (j and j.nombre or "") < (menos_min or {}).get("nombre", "")):
            worst_mins = m
            menos_min = _fila_jugador_insight(api_id, rec, j_map)
            menos_min["valor"] = m

        if g > best_goals or (g == best_goals and m > (mas_gol or {}).get("valor", -1)):
            best_goals = g
            mas_gol = _fila_jugador_insight(api_id, rec, j_map)
            mas_gol["valor"] = g

        edad = j.edad if j and j.edad is not None else None
        if edad is not None:
            if edad > best_age or (edad == best_age and (j.nombre or "") < (mas_vet or {}).get("nombre", "")):
                best_age = edad
                mas_vet = _fila_jugador_insight(api_id, rec, j_map)
                mas_vet["valor"] = edad
            if edad < worst_age or (edad == worst_age and (j.nombre or "") < (mas_jov or {}).get("nombre", "")):
                worst_age = edad
                mas_jov = _fila_jugador_insight(api_id, rec, j_map)
                mas_jov["valor"] = edad

    # —— Marcador por selección ——
    gf: dict[int, int] = defaultdict(int)
    gc: dict[int, int] = defaultdict(int)
    pj: dict[int, int] = defaultdict(int)
    nombres: dict[int, tuple[str, str]] = {}
    for p in (
        Partido.objects.filter(estado=Partido.Estado.FINALIZADO)
        .filter(goles_local__isnull=False, goles_visitante__isnull=False)
        .select_related("seleccion_local", "seleccion_visitante")
    ):
        gl, gv = int(p.goles_local or 0), int(p.goles_visitante or 0)
        li, vi = p.seleccion_local_id, p.seleccion_visitante_id
        gf[li] += gl
        gc[li] += gv
        pj[li] += 1
        gf[vi] += gv
        gc[vi] += gl
        pj[vi] += 1
        nombres[li] = (p.seleccion_local.slug, p.seleccion_local.nombre)
        nombres[vi] = (p.seleccion_visitante.slug, p.seleccion_visitante.nombre)

    def rank_teams(
        key_fn,
        *,
        reverse: bool,
        min_partidos: int = 1,
    ) -> dict[str, Any] | None:
        candidatos = [(sid, key_fn(sid)) for sid in pj if pj[sid] >= min_partidos]
        if not candidatos:
            return None
        candidatos.sort(key=lambda x: (x[1], nombres.get(x[0], ("", ""))[1]), reverse=reverse)
        sid, val = candidatos[0]
        slug, nombre = nombres.get(sid, ("", ""))
        return _fila_seleccion(slug, nombre, val, {"partidos": pj[sid]})

    mas_gf = rank_teams(lambda s: gf[s], reverse=True)
    menos_gf = rank_teams(lambda s: gf[s], reverse=False)
    mas_gc = rank_teams(lambda s: gc[s], reverse=True)
    menos_gc = rank_teams(lambda s: gc[s], reverse=False)

    # Tarjetas por selección (sumando jugadores del torneo en snapshots)
    tarj_sel: dict[int, int] = defaultdict(int)
    for api_id, rec in agg.items():
        m = int(rec.get("minutos", 0) or 0)
        if m < 1:
            continue
        j = j_map.get(api_id)
        if not j or not j.seleccion_id:
            continue
        sid = int(j.seleccion_id)
        tarj_sel[sid] += int(rec.get("amarillas", 0) or 0) + int(rec.get("rojas", 0) or 0)
        if sid not in nombres and j.seleccion:
            nombres[sid] = (j.seleccion.slug, j.seleccion.nombre)

    def rank_tarjetas(reverse: bool) -> dict[str, Any] | None:
        # Solo selecciones que han jugado al menos un partido oficial
        ids = [sid for sid in pj if pj[sid] >= 1]
        if not ids:
            return None
        vals = [(sid, tarj_sel.get(sid, 0)) for sid in ids]
        vals.sort(key=lambda x: (x[1], nombres.get(x[0], ("", ""))[1]), reverse=reverse)
        sid, val = vals[0]
        slug, nombre = nombres.get(sid, ("", ""))
        return _fila_seleccion(slug, nombre, val, {"partidos": pj[sid]})

    mas_tar = rank_tarjetas(reverse=True)
    menos_tar = rank_tarjetas(reverse=False)

    # —— Estadísticas de equipo desde snapshots (acumulado por partido) ——
    bucket: dict[int, dict[str, float]] = defaultdict(
        lambda: {
            "pos_sum": 0.0,
            "pos_n": 0.0,
            "corners": 0.0,
            "shots_on": 0.0,
            "shots_total": 0.0,
            "fouls": 0.0,
            "offsides": 0.0,
            "attacks": 0.0,
            "dangerous": 0.0,
        },
    )

    for snap in (
        PartidoSnapshotApiFootball.objects.exclude(payload_estadisticas__isnull=True)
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
            b["corners"] += float(_parse_stat_int(_valor_stat_lista(stats, "Corner Kicks")))
            b["shots_on"] += float(_parse_stat_int(_valor_stat_lista(stats, "Shots on Goal")))
            b["shots_total"] += float(_parse_stat_int(_valor_stat_lista(stats, "Total Shots")))
            b["fouls"] += float(_parse_stat_int(_valor_stat_lista(stats, "Fouls")))
            b["offsides"] += float(_parse_stat_int(_valor_stat_lista(stats, "Offsides")))
            b["attacks"] += float(_parse_stat_int(_valor_stat_lista(stats, "attacks")))
            b["dangerous"] += float(_parse_stat_int(_valor_stat_lista(stats, "dangerous_attacks")))

    def rank_bucket(field: str, *, reverse: bool, need_pos: bool = False) -> dict[str, Any] | None:
        rows: list[tuple[int, float]] = []
        for sid, b in bucket.items():
            if need_pos and b["pos_n"] <= 0:
                continue
            if field == "posesion_media":
                v = b["pos_sum"] / b["pos_n"] if b["pos_n"] > 0 else -1.0
                if v < 0:
                    continue
            else:
                v = float(b.get(field, 0) or 0)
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
        extra: dict[str, Any] = {"partidos": pj.get(sid, 0)}
        if field == "posesion_media":
            extra["muestras_posesion"] = int(bucket[sid]["pos_n"])
        return _fila_seleccion(slug, nombre, round(val, 1) if field == "posesion_media" else int(val), extra)

    mas_pos = rank_bucket("posesion_media", reverse=True, need_pos=True)
    menos_pos = rank_bucket("posesion_media", reverse=False, need_pos=True)
    mas_corners = rank_bucket("corners", reverse=True)
    mas_tiros_puerta = rank_bucket("shots_on", reverse=True)
    mas_tiros = rank_bucket("shots_total", reverse=True)
    mas_faltas = rank_bucket("fouls", reverse=True)
    mas_fueras = rank_bucket("offsides", reverse=True)
    mas_ataques = rank_bucket("attacks", reverse=True)
    mas_ataques_pel = rank_bucket("dangerous", reverse=True)

    # Partido más goleador / más tarjetas (acta)
    partido_mas_goles = partido_mas_tarjetas = None
    max_gol_p = -1
    max_tar_p = -1
    for p in Partido.objects.filter(estado=Partido.Estado.FINALIZADO).select_related(
        "seleccion_local",
        "seleccion_visitante",
    ):
        if p.goles_local is None or p.goles_visitante is None:
            continue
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

    # Grupo más goleador (fase de grupos)
    grupos = {g.id: g for g in Grupo.objects.all()}
    goles_pg = goles_por_grupo_fase_grupos()
    grupo_mas_goles = None
    if grupos:
        for gid in grupos:
            goles_pg.setdefault(gid, 0)
        max_g = max(goles_pg.values()) if goles_pg else 0
        best_ids = [gid for gid, v in goles_pg.items() if v == max_g and gid in grupos]
        if best_ids:
            gid = min(best_ids, key=lambda x: (grupos[x].orden, grupos[x].slug))
            g = grupos[gid]
            grupo_mas_goles = {"slug": g.slug, "nombre": g.nombre, "goles": max_g}

    from .data_room_insights_eliminatorias import construir_insights_eliminatorias

    return {
        "jugadores_con_minuto": len(api_ids),
        "selecciones_con_partido": len(pj),
        "jugador": {
            "mas_minutos": mas_min,
            "menos_minutos": menos_min,
            "mas_goles": mas_gol,
            "mas_veterano": mas_vet,
            "mas_joven": mas_jov,
        },
        "seleccion": {
            "mas_goles_favor": mas_gf,
            "menos_goles_favor": menos_gf,
            "mas_goles_contra": mas_gc,
            "menos_goles_contra": menos_gc,
            "mas_tarjetas": mas_tar,
            "menos_tarjetas": menos_tar,
            "mas_posesion_media_pct": mas_pos,
            "menos_posesion_media_pct": menos_pos,
            "mas_corners_acumulado": mas_corners,
            "mas_tiros_a_puerta_acumulado": mas_tiros_puerta,
            "mas_tiros_totales_acumulado": mas_tiros,
            "mas_faltas_acumulado": mas_faltas,
            "mas_fueras_de_juego_acumulado": mas_fueras,
            "mas_ataques_acumulado": mas_ataques,
            "mas_ataques_peligrosos_acumulado": mas_ataques_pel,
        },
        "partido": {
            "mas_goles": partido_mas_goles,
            "mas_tarjetas_estadisticas": partido_mas_tarjetas,
        },
        "grupo": {
            "mas_goles_fase_grupos": grupo_mas_goles,
        },
        "eliminatorias": construir_insights_eliminatorias(),
    }

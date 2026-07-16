"""
Rankings de jugadores por grupo (fase de grupos) desde ``payload_jugadores`` de snapshots.

Misma fuente que ``stats_desde_snapshots.ranking_goleadores_torneo``, filtrada por
``partido.grupo`` y ``partido.fase = grupos``.
"""

from __future__ import annotations

from typing import Any

from .models import Grupo, Jugador, Partido, PartidoSnapshotApiFootball


def _int_seguro(v: Any) -> int:
    if v is None or v == "":
        return 0
    try:
        return int(v)
    except (TypeError, ValueError):
        return 0


def _slug_nombre_seleccion_por_team_api(partido: Partido, team_api_id: int) -> tuple[str, str]:
    tid = int(team_api_id)
    loc = partido.seleccion_local
    vis = partido.seleccion_visitante
    if loc.api_football_team_id is not None and int(loc.api_football_team_id) == tid:
        return loc.slug, loc.nombre
    if vis.api_football_team_id is not None and int(vis.api_football_team_id) == tid:
        return vis.slug, vis.nombre
    return "", ""


def hub_rankings_grupo(grupo_slug: str, *, limite: int = 10) -> dict[str, list[dict[str, Any]]]:
    """
    Devuelve ``goleadores``, ``asistentes`` y ``disciplina`` (amarillas / rojas) para el hub
    de clasificación del grupo.
    """
    if not Grupo.objects.filter(slug=grupo_slug).exists():
        return {"goleadores": [], "asistentes": [], "disciplina": []}
    limite = max(1, min(int(limite), 30))

    agg: dict[int, dict[str, Any]] = {}

    qs = (
        PartidoSnapshotApiFootball.objects.filter(
            partido__grupo__slug=grupo_slug,
            partido__fase=Partido.Fase.GRUPOS,
        )
        .exclude(payload_jugadores__isnull=True)
        .select_related(
            "partido",
            "partido__seleccion_local",
            "partido__seleccion_visitante",
        )
    )

    for snap in qs.iterator(chunk_size=40):
        payload = snap.payload_jugadores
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
            slug_sel, nombre_sel = _slug_nombre_seleccion_por_team_api(partido, tid_api)

            for row in bloque.get("players") or []:
                if not isinstance(row, dict):
                    continue
                pl = row.get("player") or {}
                pid = pl.get("id")
                if pid is None:
                    continue
                try:
                    api_id = int(pid)
                except (TypeError, ValueError):
                    continue

                stats_list = row.get("statistics") or []
                st0 = stats_list[0] if isinstance(stats_list, list) and stats_list else {}
                if not isinstance(st0, dict):
                    st0 = {}
                games = st0.get("games") or {}
                goals = st0.get("goals") or {}
                cards = st0.get("cards") or {}
                if not isinstance(games, dict):
                    games = {}
                if not isinstance(goals, dict):
                    goals = {}
                if not isinstance(cards, dict):
                    cards = {}

                mins = _int_seguro(games.get("minutes"))
                if mins <= 0:
                    continue

                gols = _int_seguro(goals.get("total"))
                ast = _int_seguro(goals.get("assists"))
                yel = _int_seguro(cards.get("yellow"))
                red = _int_seguro(cards.get("red"))
                nombre_api = (pl.get("name") or "").strip()

                rec = agg.setdefault(
                    api_id,
                    {
                        "goles": 0,
                        "asistencias": 0,
                        "amarillas": 0,
                        "rojas": 0,
                        "partidos": 0,
                        "minutos": 0,
                        "seleccion_slug": "",
                        "seleccion_nombre": "",
                        "nombre_api": "",
                    },
                )
                rec["goles"] += gols
                rec["asistencias"] += ast
                rec["amarillas"] += yel
                rec["rojas"] += red
                rec["partidos"] += 1
                rec["minutos"] += mins
                if nombre_api:
                    rec["nombre_api"] = nombre_api
                if slug_sel and not rec["seleccion_slug"]:
                    rec["seleccion_slug"] = slug_sel
                    rec["seleccion_nombre"] = nombre_sel

    if not agg:
        return {"goleadores": [], "asistentes": [], "disciplina": []}

    jugadores = {
        j.api_football_id: j
        for j in Jugador.objects.filter(api_football_id__in=list(agg.keys())).select_related("seleccion")
    }

    def _base_fila(api_id: int, r: dict[str, Any]) -> dict[str, Any]:
        j = jugadores.get(api_id)
        nombre = (j.nombre if j else "") or r.get("nombre_api") or f"Jugador #{api_id}"
        slug_out = (j.seleccion.slug if j and j.seleccion else None) or r.get("seleccion_slug") or ""
        nom_sel_out = (j.seleccion.nombre if j and j.seleccion else None) or r.get("seleccion_nombre") or ""
        return {
            "jugador_id": j.id if j else None,
            "api_football_id": api_id,
            "nombre": nombre,
            "seleccion_slug": slug_out,
            "seleccion_nombre": nom_sel_out,
            "partidos": int(r["partidos"]),
            "minutos": int(r["minutos"]),
            "foto_url": (j.foto_url if j else "") or "",
            "dorsal": j.dorsal if j else None,
            "goles": int(r["goles"]),
            "asistencias": int(r["asistencias"]),
            "amarillas": int(r["amarillas"]),
            "rojas": int(r["rojas"]),
        }

    todas = [_base_fila(aid, r) for aid, r in agg.items()]

    goleadores = [x for x in todas if x["goles"] > 0]
    goleadores.sort(
        key=lambda x: (-x["goles"], -x["partidos"], -x["minutos"], x["nombre"].lower()),
    )
    goleadores = [{k: v for k, v in row.items() if k not in ("asistencias", "amarillas", "rojas")} for row in goleadores[:limite]]

    asistentes = [x for x in todas if x["asistencias"] > 0]
    asistentes.sort(
        key=lambda x: (-x["asistencias"], -x["partidos"], -x["minutos"], x["nombre"].lower()),
    )
    asistentes = [
        {k: v for k, v in row.items() if k not in ("goles", "amarillas", "rojas")}
        for row in asistentes[:limite]
    ]

    disciplina = [x for x in todas if x["amarillas"] > 0 or x["rojas"] > 0]
    disciplina.sort(
        key=lambda x: (
            -(x["amarillas"] + x["rojas"] * 3),
            -x["amarillas"],
            -x["partidos"],
            x["nombre"].lower(),
        ),
    )
    disciplina = [
        {k: v for k, v in row.items() if k not in ("goles", "asistencias")}
        for row in disciplina[:limite]
    ]

    return {
        "goleadores": goleadores,
        "asistentes": asistentes,
        "disciplina": disciplina,
    }

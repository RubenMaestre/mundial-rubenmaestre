"""
Agrega estadísticas de jugadores a partir de snapshots JSON (fixtures/players).

No requiere modelos normalizados por partido: lee ``PartidoSnapshotApiFootball.payload_jugadores``.
"""

from __future__ import annotations

from typing import Any

from django.db.models import Q

from .agregados_home import _parse_stat_int
from .models import Jugador, Partido, PartidoSnapshotApiFootball, Seleccion


def _int_seguro(v: Any) -> int:
    if v is None or v == "":
        return 0
    try:
        return int(v)
    except (TypeError, ValueError):
        return 0


def _float_seguro(v: Any) -> float:
    if v is None or v == "":
        return 0.0
    try:
        return float(str(v).replace(",", "."))
    except (TypeError, ValueError):
        return 0.0


def _nuevo_bucket_jugador_torneo() -> dict[str, Any]:
    return {
        "partidos": 0,
        "goles": 0,
        "amarillas": 0,
        "rojas": 0,
        "minutos": 0,
        "titular": 0,
        "suplente": 0,
        "asistencias": 0,
        "tiros": 0,
        "tiros_a_puerta": 0,
        "penaltis_marcados": 0,
        "pases": 0,
        "pases_clave": 0,
        "pases_precision_aciertos": 0,
        "pases_precision_intentos": 0,
        "entradas": 0,
        "interceptaciones": 0,
        "despejes": 0,
        "duelos_totales": 0,
        "duelos_ganados": 0,
        "regates_intentos": 0,
        "regates_exitos": 0,
        "faltas_cometidas": 0,
        "faltas_recibidas": 0,
        "paradas": 0,
        "goles_encajados": 0,
        "porterias_cero": 0,
        "penaltis_detenidos": 0,
        "rating_suma": 0.0,
        "rating_cuenta": 0,
    }


def _merge_st0_en_bucket(rec: dict[str, Any], st0: dict) -> None:
    games = st0.get("games") if isinstance(st0.get("games"), dict) else {}
    goals = st0.get("goals") if isinstance(st0.get("goals"), dict) else {}
    cards = st0.get("cards") if isinstance(st0.get("cards"), dict) else {}
    shots = st0.get("shots") if isinstance(st0.get("shots"), dict) else {}
    passes = st0.get("passes") if isinstance(st0.get("passes"), dict) else {}
    tackles = st0.get("tackles") if isinstance(st0.get("tackles"), dict) else {}
    duels = st0.get("duels") if isinstance(st0.get("duels"), dict) else {}
    dribbles = st0.get("dribbles") if isinstance(st0.get("dribbles"), dict) else {}
    fouls = st0.get("fouls") if isinstance(st0.get("fouls"), dict) else {}
    penalty = st0.get("penalty") if isinstance(st0.get("penalty"), dict) else {}

    rec["asistencias"] += _int_seguro(goals.get("assists"))
    rec["tiros"] += _int_seguro(shots.get("total"))
    rec["tiros_a_puerta"] += _int_seguro(shots.get("on"))
    rec["penaltis_marcados"] += _int_seguro(penalty.get("scored"))
    rec["penaltis_detenidos"] += _int_seguro(penalty.get("saved"))
    rec["pases"] += _int_seguro(passes.get("total"))
    rec["pases_clave"] += _int_seguro(passes.get("key"))
    acc = passes.get("accuracy")
    pt = _int_seguro(passes.get("total"))
    if acc is not None and pt > 0:
        try:
            ai = int(float(str(acc).strip().rstrip("%").replace(",", ".")))
            rec["pases_precision_aciertos"] += min(ai, pt)
            rec["pases_precision_intentos"] += pt
        except (TypeError, ValueError):
            pass
    rec["entradas"] += _int_seguro(tackles.get("total"))
    rec["interceptaciones"] += _int_seguro(tackles.get("interceptions"))
    rec["despejes"] += _int_seguro(tackles.get("blocks"))
    rec["duelos_totales"] += _int_seguro(duels.get("total"))
    rec["duelos_ganados"] += _int_seguro(duels.get("won"))
    rec["regates_intentos"] += _int_seguro(dribbles.get("attempts"))
    rec["regates_exitos"] += _int_seguro(dribbles.get("success"))
    rec["faltas_cometidas"] += _int_seguro(fouls.get("committed"))
    rec["faltas_recibidas"] += _int_seguro(fouls.get("drawn"))
    rec["paradas"] += _int_seguro(goals.get("saves"))
    rec["goles_encajados"] += _int_seguro(goals.get("conceded"))

    pos = str(games.get("position") or "").strip().upper()
    mins = _int_seguro(games.get("minutes"))
    if pos == "G" and _int_seguro(goals.get("conceded")) == 0 and mins >= 60:
        rec["porterias_cero"] += 1

    rv = games.get("rating")
    if rv is not None and str(rv).strip():
        fv = _float_seguro(rv)
        if fv > 0:
            rec["rating_suma"] += fv
            rec["rating_cuenta"] += 1


def acumulado_torneo_por_api_football_id(seleccion: Seleccion) -> dict[int, dict[str, Any]]:
    """
    Mapa ``api_football_id`` → totales en partidos de esta selección con snapshot
    ``fixtures/players`` para el ``api_football_team_id`` de la selección.
    """
    tid = seleccion.api_football_team_id
    if tid is None:
        return {}

    out: dict[int, dict[str, Any]] = {}
    partidos = (
        Partido.objects.filter(
            Q(seleccion_local_id=seleccion.id) | Q(seleccion_visitante_id=seleccion.id)
        )
        .select_related(
            "seleccion_local",
            "seleccion_visitante",
            "snapshot_api_football",
        )
        .order_by("fecha_hora_espana", "numero_partido")
    )

    for partido in partidos:
        try:
            snap = partido.snapshot_api_football
        except PartidoSnapshotApiFootball.DoesNotExist:
            continue
        payload = snap.payload_jugadores
        if not payload or not isinstance(payload, dict):
            continue
        resp = payload.get("response")
        if not isinstance(resp, list):
            continue

        for bloque in resp:
            if not isinstance(bloque, dict):
                continue
            team = bloque.get("team") or {}
            if _int_seguro(team.get("id")) != int(tid):
                continue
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
                games = st0.get("games") if isinstance(st0.get("games"), dict) else {}
                goals = st0.get("goals") if isinstance(st0.get("goals"), dict) else {}
                cards = st0.get("cards") if isinstance(st0.get("cards"), dict) else {}

                mins = _int_seguro(games.get("minutes"))
                subt = games.get("substitute")
                es_suplente = subt is True
                if mins <= 0:
                    continue

                rec = out.setdefault(api_id, _nuevo_bucket_jugador_torneo())
                rec["partidos"] += 1
                rec["minutos"] += mins
                rec["goles"] += _int_seguro(goals.get("total"))
                rec["amarillas"] += _int_seguro(cards.get("yellow"))
                rec["rojas"] += _int_seguro(cards.get("red"))
                if es_suplente:
                    rec["suplente"] += 1
                else:
                    rec["titular"] += 1
                _merge_st0_en_bucket(rec, st0)

    return out


def acumulado_torneo_global_por_jugador(
    *,
    fases: tuple[str, ...] | None = None,
) -> dict[int, dict[str, Any]]:
    """
    Jugadores (api_football_id) acumulados en snapshots del torneo.

    Si ``fases`` se indica, solo cuenta partidos cuya ``Partido.fase`` está en la tupla
    (p. ej. eliminatorias).
    """
    out: dict[int, dict[str, Any]] = {}
    qs = PartidoSnapshotApiFootball.objects.exclude(payload_jugadores__isnull=True).select_related(
        "partido",
        "partido__seleccion_local",
        "partido__seleccion_visitante",
    )
    for snap in qs.iterator(chunk_size=80):
        payload = snap.payload_jugadores
        if not payload or not isinstance(payload, dict):
            continue
        resp = payload.get("response")
        if not isinstance(resp, list):
            continue
        partido = snap.partido
        if fases is not None and partido.fase not in fases:
            continue

        for bloque in resp:
            if not isinstance(bloque, dict):
                continue
            team = bloque.get("team") or {}
            tid_api = _int_seguro(team.get("id"))
            if tid_api == 0:
                continue
            slug_sel, nombre_sel = _slug_nombre_seleccion_por_team_api(partido, tid_api)
            if not slug_sel:
                continue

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
                games = st0.get("games") if isinstance(st0.get("games"), dict) else {}
                goals = st0.get("goals") if isinstance(st0.get("goals"), dict) else {}
                cards = st0.get("cards") if isinstance(st0.get("cards"), dict) else {}

                mins = _int_seguro(games.get("minutes"))
                es_suplente = games.get("substitute") is True
                if mins <= 0:
                    continue

                rec = out.setdefault(api_id, _nuevo_bucket_jugador_torneo())
                rec["partidos"] += 1
                rec["minutos"] += mins
                rec["goles"] += _int_seguro(goals.get("total"))
                rec["amarillas"] += _int_seguro(cards.get("yellow"))
                rec["rojas"] += _int_seguro(cards.get("red"))
                if es_suplente:
                    rec["suplente"] += 1
                else:
                    rec["titular"] += 1
                _merge_st0_en_bucket(rec, st0)

    return out


def rankings_mundial_jugador_por_agg(
    agg: dict[int, dict[str, Any]],
    api_id: int | None,
) -> dict[str, Any]:
    """Posiciones (#1 = mejor) por métrica; solo si el jugador tiene minutos en el torneo."""
    if not api_id or api_id not in agg:
        return {}
    mine = agg[api_id]
    if int(mine.get("partidos", 0)) <= 0:
        return {}

    def rank_desc(key: str) -> int | None:
        v0 = int(mine.get(key, 0) or 0)
        better = sum(1 for v in agg.values() if int(v.get(key, 0) or 0) > v0)
        return better + 1

    def rank_rating() -> int | None:
        rc = int(mine.get("rating_cuenta", 0) or 0)
        if rc <= 0:
            return None
        my_avg = float(mine.get("rating_suma", 0) or 0) / rc
        better = 0
        for v in agg.values():
            rc2 = int(v.get("rating_cuenta", 0) or 0)
            if rc2 <= 0:
                continue
            av = float(v.get("rating_suma", 0) or 0) / rc2
            if av > my_avg + 1e-9:
                better += 1
        return better + 1

    out: dict[str, Any] = {}
    if int(mine.get("goles", 0) or 0) > 0:
        out["goleador"] = rank_desc("goles")
    if int(mine.get("asistencias", 0) or 0) > 0:
        out["asistencias"] = rank_desc("asistencias")
    out["minutos"] = rank_desc("minutos")
    rr = rank_rating()
    if rr is not None:
        out["valoracion_media"] = rr
    return out


def torneo_stats_publicas(rec: dict[str, Any]) -> dict[str, Any]:
    """Copia para API: media de valoración y % de pase aproximado."""
    if not rec:
        return {}
    rc = int(rec.get("rating_cuenta", 0) or 0)
    rating_medio = round(float(rec.get("rating_suma", 0) or 0) / rc, 2) if rc > 0 else None
    pa, pi = int(rec.get("pases_precision_aciertos", 0)), int(rec.get("pases_precision_intentos", 0))
    precision_pct = round(100.0 * pa / pi, 1) if pi > 0 else None
    d = {
        k: v
        for k, v in rec.items()
        if k
        not in (
            "rating_suma",
            "rating_cuenta",
            "pases_precision_aciertos",
            "pases_precision_intentos",
        )
    }
    d["rating_medio"] = rating_medio
    d["pase_precision_pct"] = precision_pct
    return d


def apariciones_jugador_en_torneo(jugador: Jugador, limite: int = 15) -> list[dict[str, Any]]:
    """Lista cronológica inversa (más reciente primero) de partidos con dato en snapshot."""
    sel = jugador.seleccion
    tid = sel.api_football_team_id
    api_id = jugador.api_football_id
    if tid is None or api_id is None:
        return []

    salida: list[dict[str, Any]] = []
    partidos = (
        Partido.objects.filter(Q(seleccion_local_id=sel.id) | Q(seleccion_visitante_id=sel.id))
        .select_related("seleccion_local", "seleccion_visitante", "snapshot_api_football")
        .order_by("-fecha_hora_espana", "-numero_partido")
    )

    for partido in partidos:
        if len(salida) >= limite:
            break
        try:
            snap = partido.snapshot_api_football
        except PartidoSnapshotApiFootball.DoesNotExist:
            continue
        payload = snap.payload_jugadores
        if not payload or not isinstance(payload, dict):
            continue
        resp = payload.get("response")
        if not isinstance(resp, list):
            continue
        encontrado = False
        for bloque in resp:
            if encontrado:
                break
            if not isinstance(bloque, dict):
                continue
            team = bloque.get("team") or {}
            if _int_seguro(team.get("id")) != int(tid):
                continue
            for row in bloque.get("players") or []:
                if not isinstance(row, dict):
                    continue
                pl = row.get("player") or {}
                if _int_seguro(pl.get("id")) != int(api_id):
                    continue
                st0 = (row.get("statistics") or [{}])[0] if row.get("statistics") else {}
                if not isinstance(st0, dict):
                    st0 = {}
                games = st0.get("games") or {}
                goals = st0.get("goals") or {}
                if not isinstance(games, dict):
                    games = {}
                if not isinstance(goals, dict):
                    goals = {}
                mins = _int_seguro(games.get("minutes"))
                if mins <= 0:
                    encontrado = True
                    break
                es_local = partido.seleccion_local_id == sel.id
                rival = (
                    partido.seleccion_visitante.nombre
                    if es_local
                    else partido.seleccion_local.nombre
                )
                rating_raw = games.get("rating")
                rating_str = (
                    str(rating_raw).strip() if rating_raw is not None and str(rating_raw).strip() else ""
                )
                destaca_valoracion = _float_seguro(rating_raw) >= 8.25
                loc = partido.seleccion_local
                vis = partido.seleccion_visitante
                gl, gv = partido.goles_local, partido.goles_visitante
                marcador_linea = ""
                if gl is not None and gv is not None:
                    marcador_linea = f"{loc.nombre} {int(gl)}–{int(gv)} {vis.nombre}"
                asistencias = _int_seguro(goals.get("assists"))
                salida.append(
                    {
                        "numero_partido": partido.numero_partido,
                        "rival_nombre": rival,
                        "fecha_hora_espana": partido.fecha_hora_espana.isoformat()
                        if partido.fecha_hora_espana
                        else None,
                        "minutos": mins,
                        "goles": _int_seguro(goals.get("total")),
                        "asistencias": asistencias,
                        "titular": not (games.get("substitute") is True),
                        "rating": rating_str,
                        "marcador_linea": marcador_linea,
                        "destaca_valoracion": destaca_valoracion,
                    }
                )
                encontrado = True
                break
    return salida


def _slug_nombre_seleccion_por_team_api(partido: Partido, team_api_id: int) -> tuple[str, str]:
    tid = int(team_api_id)
    loc = partido.seleccion_local
    vis = partido.seleccion_visitante
    if loc.api_football_team_id is not None and int(loc.api_football_team_id) == tid:
        return loc.slug, loc.nombre
    if vis.api_football_team_id is not None and int(vis.api_football_team_id) == tid:
        return vis.slug, vis.nombre
    return "", ""


def ranking_goleadores_torneo(*, limite: int = 50) -> list[dict[str, Any]]:
    """
    Ranking global de goleadores a partir de ``payload_jugadores`` en snapshots.
    Coste: recorre snapshots con JSON de jugadores (adecuado para torneo de ~104 partidos).
    """
    limite = max(1, min(int(limite), 200))
    agg: dict[int, dict[str, Any]] = {}

    qs = PartidoSnapshotApiFootball.objects.exclude(payload_jugadores__isnull=True).select_related(
        "partido",
        "partido__seleccion_local",
        "partido__seleccion_visitante",
    )

    for snap in qs.iterator(chunk_size=80):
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
                if not isinstance(games, dict):
                    games = {}
                if not isinstance(goals, dict):
                    goals = {}

                mins = _int_seguro(games.get("minutes"))
                if mins <= 0:
                    continue

                nombre_api = (pl.get("name") or "").strip()
                rec = agg.setdefault(
                    api_id,
                    {
                        "goles": 0,
                        "partidos": 0,
                        "minutos": 0,
                        "seleccion_slug": "",
                        "seleccion_nombre": "",
                        "nombre_api": "",
                    },
                )
                rec["partidos"] += 1
                rec["minutos"] += mins
                rec["goles"] += _int_seguro(goals.get("total"))
                if nombre_api:
                    rec["nombre_api"] = nombre_api
                if slug_sel and not rec["seleccion_slug"]:
                    rec["seleccion_slug"] = slug_sel
                    rec["seleccion_nombre"] = nombre_sel

    if not agg:
        return []

    jugadores = {
        j.api_football_id: j
        for j in Jugador.objects.filter(api_football_id__in=list(agg.keys())).select_related("seleccion")
    }

    filas: list[dict[str, Any]] = []
    for api_id, r in agg.items():
        j = jugadores.get(api_id)
        nombre = (j.nombre if j else "") or r["nombre_api"] or f"Jugador #{api_id}"
        slug_out = (j.seleccion.slug if j and j.seleccion else None) or r["seleccion_slug"] or ""
        nom_sel_out = (j.seleccion.nombre if j and j.seleccion else None) or r["seleccion_nombre"] or ""
        filas.append(
            {
                "jugador_id": j.id if j else None,
                "api_football_id": api_id,
                "nombre": nombre,
                "seleccion_slug": slug_out,
                "seleccion_nombre": nom_sel_out,
                "goles": int(r["goles"]),
                "partidos": int(r["partidos"]),
                "minutos": int(r["minutos"]),
                "foto_url": (j.foto_url if j else "") or "",
                "dorsal": j.dorsal if j else None,
            }
        )

    filas.sort(key=lambda x: (-x["goles"], -x["partidos"], -x["minutos"], x["nombre"].lower()))
    return filas[:limite]


def ranking_data_room_jugadores_torneo() -> dict[str, list[dict[str, Any]]]:
    """
    Tres rankings globales para el Data Room: solo jugadores con goles > 0,
    asistencias > 0, o al menos una tarjeta (amarilla o roja). Sin límite artificial
    por columna (el torneo acota el volumen).
    """
    agg: dict[int, dict[str, Any]] = {}

    qs = PartidoSnapshotApiFootball.objects.exclude(payload_jugadores__isnull=True).select_related(
        "partido",
        "partido__seleccion_local",
        "partido__seleccion_visitante",
    )

    for snap in qs.iterator(chunk_size=80):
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

                nombre_api = (pl.get("name") or "").strip()
                gols = _int_seguro(goals.get("total"))
                ast = _int_seguro(goals.get("assists"))
                yel = _int_seguro(cards.get("yellow"))
                red = _int_seguro(cards.get("red"))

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
                rec["partidos"] += 1
                rec["minutos"] += mins
                rec["goles"] += gols
                rec["asistencias"] += ast
                rec["amarillas"] += yel
                rec["rojas"] += red
                if nombre_api:
                    rec["nombre_api"] = nombre_api
                if slug_sel and not rec["seleccion_slug"]:
                    rec["seleccion_slug"] = slug_sel
                    rec["seleccion_nombre"] = nombre_sel

    if not agg:
        return {"goles": [], "asistencias": [], "tarjetas": []}

    jugadores = {
        j.api_football_id: j
        for j in Jugador.objects.filter(api_football_id__in=list(agg.keys())).select_related("seleccion")
    }

    def _fila_completa(api_id: int, r: dict[str, Any]) -> dict[str, Any]:
        j = jugadores.get(api_id)
        nombre = (j.nombre if j else "") or r["nombre_api"] or f"Jugador #{api_id}"
        slug_out = (j.seleccion.slug if j and j.seleccion else None) or r["seleccion_slug"] or ""
        nom_sel_out = (j.seleccion.nombre if j and j.seleccion else None) or r["seleccion_nombre"] or ""
        base = {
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
        return base

    todas = [_fila_completa(aid, r) for aid, r in agg.items()]

    goles_rows = [x for x in todas if x["goles"] > 0]
    goles_rows.sort(
        key=lambda x: (-x["goles"], -x["partidos"], -x["minutos"], x["nombre"].lower()),
    )
    out_goles = [
        {
            "jugador_id": x["jugador_id"],
            "api_football_id": x["api_football_id"],
            "nombre": x["nombre"],
            "seleccion_slug": x["seleccion_slug"],
            "seleccion_nombre": x["seleccion_nombre"],
            "goles": x["goles"],
            "partidos": x["partidos"],
            "minutos": x["minutos"],
            "foto_url": x["foto_url"],
            "dorsal": x["dorsal"],
        }
        for x in goles_rows
    ]

    ast_rows = [x for x in todas if x["asistencias"] > 0]
    ast_rows.sort(
        key=lambda x: (-x["asistencias"], -x["partidos"], -x["minutos"], x["nombre"].lower()),
    )
    out_ast = [
        {
            "jugador_id": x["jugador_id"],
            "api_football_id": x["api_football_id"],
            "nombre": x["nombre"],
            "seleccion_slug": x["seleccion_slug"],
            "seleccion_nombre": x["seleccion_nombre"],
            "asistencias": x["asistencias"],
            "partidos": x["partidos"],
            "minutos": x["minutos"],
            "foto_url": x["foto_url"],
            "dorsal": x["dorsal"],
        }
        for x in ast_rows
    ]

    tarj_rows = [x for x in todas if x["amarillas"] > 0 or x["rojas"] > 0]
    tarj_rows.sort(
        key=lambda x: (
            -(x["amarillas"] + x["rojas"] * 3),
            -x["amarillas"],
            -x["partidos"],
            x["nombre"].lower(),
        ),
    )
    out_tarj = [
        {
            "jugador_id": x["jugador_id"],
            "api_football_id": x["api_football_id"],
            "nombre": x["nombre"],
            "seleccion_slug": x["seleccion_slug"],
            "seleccion_nombre": x["seleccion_nombre"],
            "amarillas": x["amarillas"],
            "rojas": x["rojas"],
            "partidos": x["partidos"],
            "minutos": x["minutos"],
            "foto_url": x["foto_url"],
            "dorsal": x["dorsal"],
        }
        for x in tarj_rows
    ]

    return {"goles": out_goles, "asistencias": out_ast, "tarjetas": out_tarj}


def listado_goleadores_seleccion_torneo(seleccion: Seleccion, *, limite: int = 40) -> list[dict[str, Any]]:
    """Goleadores de la selección ordenados por goles (desde snapshots del torneo)."""
    limite = max(1, min(int(limite), 200))
    stats_map = acumulado_torneo_por_api_football_id(seleccion)
    if not stats_map:
        return []

    filas: list[dict[str, Any]] = []
    jug_qs = (
        Jugador.objects.filter(seleccion=seleccion, activo=True)
        .exclude(api_football_id__isnull=True)
        .order_by("dorsal", "nombre")
    )
    for j in jug_qs:
        if j.api_football_id is None:
            continue
        st = stats_map.get(int(j.api_football_id))
        if not st or st["partidos"] <= 0:
            continue
        filas.append(
            {
                "jugador_id": j.id,
                "api_football_id": int(j.api_football_id),
                "nombre": j.nombre,
                "seleccion_slug": seleccion.slug,
                "seleccion_nombre": seleccion.nombre,
                "goles": int(st["goles"]),
                "partidos": int(st["partidos"]),
                "minutos": int(st["minutos"]),
                "foto_url": j.foto_url or "",
                "dorsal": j.dorsal,
            }
        )
    filas.sort(key=lambda x: (-x["goles"], -x["minutos"], x["nombre"].lower()))
    return filas[:limite]


def listado_disciplina_seleccion_torneo(seleccion: Seleccion, *, limite: int = 40) -> list[dict[str, Any]]:
    """Jugadores de la selección con más amarillas y rojas en el torneo (desde snapshots)."""
    limite = max(1, min(int(limite), 200))
    stats_map = acumulado_torneo_por_api_football_id(seleccion)
    if not stats_map:
        return []

    filas: list[dict[str, Any]] = []
    jug_qs = (
        Jugador.objects.filter(seleccion=seleccion, activo=True)
        .exclude(api_football_id__isnull=True)
        .order_by("dorsal", "nombre")
    )
    for j in jug_qs:
        if j.api_football_id is None:
            continue
        st = stats_map.get(int(j.api_football_id))
        if not st or st["partidos"] <= 0:
            continue
        amarillas = int(st["amarillas"])
        rojas = int(st["rojas"])
        if amarillas + rojas <= 0:
            continue
        filas.append(
            {
                "jugador_id": j.id,
                "api_football_id": int(j.api_football_id),
                "nombre": j.nombre,
                "seleccion_slug": seleccion.slug,
                "seleccion_nombre": seleccion.nombre,
                "amarillas": amarillas,
                "rojas": rojas,
                "partidos": int(st["partidos"]),
                "foto_url": j.foto_url or "",
                "dorsal": j.dorsal,
            }
        )

    filas.sort(
        key=lambda x: (
            -(x["amarillas"] + x["rojas"]),
            -x["amarillas"],
            -x["rojas"],
            x["nombre"].lower(),
        )
    )
    return filas[:limite]


def _valor_stat_lista(stats: list[Any], tipo: str) -> Any:
    if not isinstance(stats, list):
        return None
    for item in stats:
        if not isinstance(item, dict):
            continue
        if item.get("type") == tipo:
            return item.get("value")
    return None


def estadisticas_torneo_seleccion(seleccion: Seleccion) -> dict[str, Any]:
    """
    Agregados del torneo para la ficha de selección: marcador oficial + snapshots
    (asistencias, posesión y tiros medios cuando existan estadísticas API por partido).
    """
    sid = seleccion.id
    tid = seleccion.api_football_team_id

    goles_favor = 0
    goles_contra = 0
    partidos_finalizados = 0
    qs_partidos = (
        Partido.objects.filter(
            Q(seleccion_local_id=sid) | Q(seleccion_visitante_id=sid),
            estado=Partido.Estado.FINALIZADO,
        )
        .filter(goles_local__isnull=False, goles_visitante__isnull=False)
    )
    for p in qs_partidos:
        partidos_finalizados += 1
        if p.seleccion_local_id == sid:
            goles_favor += int(p.goles_local or 0)
            goles_contra += int(p.goles_visitante or 0)
        else:
            goles_favor += int(p.goles_visitante or 0)
            goles_contra += int(p.goles_local or 0)

    asistencias = 0
    amarillas = 0
    rojas = 0
    if tid is not None:
        tid_int = int(tid)
        partidos_snap = (
            Partido.objects.filter(Q(seleccion_local_id=sid) | Q(seleccion_visitante_id=sid))
            .select_related("snapshot_api_football")
            .order_by("fecha_hora_espana", "numero_partido")
        )
        for partido in partidos_snap:
            try:
                snap = partido.snapshot_api_football
            except PartidoSnapshotApiFootball.DoesNotExist:
                continue
            payload = snap.payload_jugadores
            if not payload or not isinstance(payload, dict):
                continue
            resp = payload.get("response")
            if not isinstance(resp, list):
                continue
            for bloque in resp:
                if not isinstance(bloque, dict):
                    continue
                team = bloque.get("team") or {}
                if _int_seguro(team.get("id")) != tid_int:
                    continue
                for row in bloque.get("players") or []:
                    if not isinstance(row, dict):
                        continue
                    st_list = row.get("statistics") or []
                    st0 = st_list[0] if isinstance(st_list, list) and st_list else {}
                    if not isinstance(st0, dict):
                        st0 = {}
                    goals = st0.get("goals") or {}
                    cards = st0.get("cards") or {}
                    if not isinstance(goals, dict):
                        goals = {}
                    if not isinstance(cards, dict):
                        cards = {}
                    games = st0.get("games") or {}
                    if not isinstance(games, dict):
                        games = {}
                    if _int_seguro(games.get("minutes")) <= 0:
                        continue
                    asistencias += _int_seguro(goals.get("assists"))
                    amarillas += _int_seguro(cards.get("yellow"))
                    rojas += _int_seguro(cards.get("red"))

    suma_pos = 0.0
    cnt_pos = 0
    tiros_total = 0
    if tid is not None:
        tid_int = int(tid)
        for partido in (
            Partido.objects.filter(Q(seleccion_local_id=sid) | Q(seleccion_visitante_id=sid))
            .select_related("snapshot_api_football")
            .order_by("fecha_hora_espana", "numero_partido")
        ):
            try:
                snap = partido.snapshot_api_football
            except PartidoSnapshotApiFootball.DoesNotExist:
                continue
            payload = snap.payload_estadisticas
            if not payload or not isinstance(payload, dict):
                continue
            resp = payload.get("response")
            if not isinstance(resp, list):
                continue
            for bloque in resp:
                if not isinstance(bloque, dict):
                    continue
                team = bloque.get("team") or {}
                if _int_seguro(team.get("id")) != tid_int:
                    continue
                stats = bloque.get("statistics") or []
                if not isinstance(stats, list):
                    continue
                pos_v = _valor_stat_lista(stats, "Ball Possession")
                if pos_v is not None:
                    s = str(pos_v).strip().rstrip("%")
                    try:
                        pv = float(s)
                        if pv > 0:
                            suma_pos += pv
                            cnt_pos += 1
                    except ValueError:
                        pass
                ts = _valor_stat_lista(stats, "Total Shots")
                if ts is not None:
                    tiros_total += _parse_stat_int(ts)

    posesion_media: float | None
    if cnt_pos > 0:
        posesion_media = round(suma_pos / cnt_pos, 1)
    else:
        posesion_media = None

    return {
        "partidos_jugados": partidos_finalizados,
        "goles": goles_favor,
        "goles_contra": goles_contra,
        "asistencias": asistencias,
        "amarillas": amarillas,
        "rojas": rojas,
        "tarjetas_total": amarillas + rojas,
        "posesion_media_pct": posesion_media,
        "tiros_total": tiros_total,
    }

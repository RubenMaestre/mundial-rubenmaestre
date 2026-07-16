"""Extraer goles (goleador + minuto) desde ``fixtures/events`` de API-Football."""

from __future__ import annotations

from typing import Any


def _int(v: Any) -> int | None:
    if v is None or v == "":
        return None
    try:
        return int(v)
    except (TypeError, ValueError):
        return None


def _minuto_texto(ev: dict[str, Any]) -> str:
    tm = ev.get("time") or {}
    if not isinstance(tm, dict):
        return ""
    elapsed = _int(tm.get("elapsed"))
    extra = _int(tm.get("extra"))
    if elapsed is None:
        return ""
    if extra is not None and extra > 0:
        return f"{elapsed}+{extra}"
    return str(elapsed)


def goles_tarjeta_desde_eventos(
    payload: dict[str, Any] | None,
    *,
    local_team_id: int | None,
    visit_team_id: int | None,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """
    Devuelve (goles_local, goles_visitante) con claves ``jugador`` y ``minuto``
    (minuto como ``42`` o ``45+3`` para añadir apóstrofo en UI).
    """
    loc: list[dict[str, Any]] = []
    vis: list[dict[str, Any]] = []
    if not payload or not isinstance(payload, dict):
        return loc, vis
    resp = payload.get("response")
    if not isinstance(resp, list):
        return loc, vis

    for ev in resp:
        if not isinstance(ev, dict):
            continue
        if str(ev.get("type", "")).strip() != "Goal":
            continue
        detail = str(ev.get("detail") or "").lower()
        if "missed penalty" in detail:
            continue

        team = ev.get("team") or {}
        tid = _int(team.get("id")) if isinstance(team, dict) else None
        player = ev.get("player") or {}
        nombre = str(player.get("name") or "").strip() or "—"
        api_jug = _int(player.get("id")) if isinstance(player, dict) else None
        minuto = _minuto_texto(ev)
        if not minuto:
            continue

        row: dict[str, Any] = {"jugador": nombre, "minuto": minuto}
        if api_jug is not None:
            row["api_football_jugador_id"] = api_jug
        if local_team_id is not None and tid == local_team_id:
            loc.append(row)
        elif visit_team_id is not None and tid == visit_team_id:
            vis.append(row)

    return loc, vis

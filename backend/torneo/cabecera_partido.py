"""Interpretar payload ``fixtures`` (cabecera) y alinear modelo ``Partido``."""

from __future__ import annotations

from typing import Any
from zoneinfo import ZoneInfo

from django.utils import timezone as dj_tz

from .models import Partido

ZONA_MADRID = ZoneInfo("Europe/Madrid")
UTC = ZoneInfo("UTC")

_CODIGOS_FINALIZADO = frozenset({"FT", "AET", "PEN", "AWD", "WO"})
_CODIGOS_EN_JUEGO = frozenset({"1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"})
_CODIGOS_APLAZADO = frozenset({"PST", "CANC", "ABD", "SUSP"})


def _int(v: Any) -> int | None:
    if v is None or v == "":
        return None
    try:
        return int(v)
    except (TypeError, ValueError):
        return None


def fecha_partido_para_api_football(partido: Partido) -> str | None:
    """Fecha calendario en España ``YYYY-MM-DD`` (p. ej. scripts que asuman calendario península)."""
    fh = partido.fecha_hora_espana
    if fh is None:
        return None
    if dj_tz.is_naive(fh):
        fh = dj_tz.make_aware(fh, ZONA_MADRID)
    else:
        fh = fh.astimezone(ZONA_MADRID)
    return fh.date().isoformat()


def fechas_iso_candidatas_fixtures_api(partido: Partido) -> list[str]:
    """
    Fechas ``YYYY-MM-DD`` a consultar con ``GET /fixtures?date=`` al enlazar con API-Football.

    El proveedor suele agrupar por **día UTC**; ``fecha_hora_espana`` en BD puede venir en UTC
    u otra zona. Partidos hacia medianoche en península caen en **días distintos** en Madrid
    vs UTC; si solo se prueba un día, el fixture no aparece en la respuesta y el enlace falla
    (partido queda «sin comenzar» sin snapshot).
    """
    fh = partido.fecha_hora_espana
    if fh is None:
        return []
    if dj_tz.is_naive(fh):
        fh = dj_tz.make_aware(fh, ZONA_MADRID)
    fh_utc = fh.astimezone(UTC)
    fh_madrid = fh.astimezone(ZONA_MADRID)
    d_utc = fh_utc.date().isoformat()
    d_madrid = fh_madrid.date().isoformat()
    out: list[str] = []
    seen: set[str] = set()
    # UTC primero (habitual en índices del proveedor), luego calendario España.
    for d in (d_utc, d_madrid):
        if d not in seen:
            seen.add(d)
            out.append(d)
    return out


def extraer_marcador_desde_cabecera(
    payload: dict[str, Any] | None,
    *,
    local_team_id: int | None,
    visit_team_id: int | None,
) -> tuple[int | None, int | None]:
    """Devuelve (goles_local, goles_visitante) según ids API de equipos."""
    if not payload or not isinstance(payload, dict):
        return None, None
    resp = payload.get("response")
    if not isinstance(resp, list) or not resp:
        return None, None
    row = resp[0]
    teams = row.get("teams") or {}
    goals = row.get("goals") or {}
    home = teams.get("home") or {}
    away = teams.get("away") or {}
    hid = _int(home.get("id"))
    aid = _int(away.get("id"))
    gh = _int(goals.get("home"))
    ga = _int(goals.get("away"))
    if gh is None and ga is None:
        return None, None

    if (
        local_team_id is not None
        and visit_team_id is not None
        and hid is not None
        and aid is not None
    ):
        if hid == local_team_id and aid == visit_team_id:
            return gh, ga
        if hid == visit_team_id and aid == local_team_id:
            return ga, gh
    return gh, ga


def estado_short_desde_payload(payload: dict[str, Any] | None) -> str | None:
    """Código corto de estado API (p. ej. ``FT``, ``1H``) desde cabecera ``fixtures``."""
    if not payload or not isinstance(payload, dict):
        return None
    resp = payload.get("response")
    if not isinstance(resp, list) or not resp:
        return None
    try:
        st = resp[0].get("fixture", {}).get("status", {}).get("short")
        s = str(st).strip().upper() if st else ""
        return s or None
    except (AttributeError, IndexError, TypeError):
        return None


def cronometro_desde_cabecera(
    payload: dict[str, Any] | None,
) -> tuple[int | None, int | None]:
    """Minuto y descuento (``elapsed``, ``extra``) desde ``fixture.status``."""
    if not payload or not isinstance(payload, dict):
        return None, None
    resp = payload.get("response")
    if not isinstance(resp, list) or not resp:
        return None, None
    try:
        status = resp[0].get("fixture", {}).get("status") or {}
        if not isinstance(status, dict):
            return None, None
        elapsed = _int(status.get("elapsed"))
        extra = _int(status.get("extra"))
        return elapsed, extra
    except (AttributeError, IndexError, TypeError):
        return None, None


def texto_cronometro_desde_cabecera(payload: dict[str, Any] | None) -> str | None:
    """Cadena ``23`` o ``45+2`` para mostrar minuto en vivo."""
    elapsed, extra = cronometro_desde_cabecera(payload)
    if elapsed is None:
        return None
    if extra is not None and extra > 0:
        return f"{elapsed}+{extra}"
    return str(elapsed)


def mapear_estado_partido_desde_api(short: str | None) -> str | None:
    """Devuelve ``Partido.Estado`` value o None si no conviene tocar."""
    if not short:
        return None
    s = str(short).strip().upper()
    if s in _CODIGOS_FINALIZADO:
        return Partido.Estado.FINALIZADO
    if s in _CODIGOS_EN_JUEGO:
        return Partido.Estado.EN_DIRECTO
    if s in _CODIGOS_APLAZADO:
        return Partido.Estado.APLAZADO
    if s in ("NS", "TBD"):
        return Partido.Estado.PROGRAMADO
    return None


def extraer_penaltis_desde_cabecera(
    payload: dict[str, Any] | None,
    *,
    local_team_id: int | None,
    visit_team_id: int | None,
) -> tuple[int | None, int | None]:
    """Penaltis (``score.penalty``) mapeados a local/visitante del ``Partido``."""
    if not payload or not isinstance(payload, dict):
        return None, None
    resp = payload.get("response")
    if not isinstance(resp, list) or not resp:
        return None, None
    row = resp[0]
    score = row.get("score") or {}
    penalty = score.get("penalty") or {}
    ph = _int(penalty.get("home"))
    pa = _int(penalty.get("away"))
    if ph is None and pa is None:
        return None, None

    teams = row.get("teams") or {}
    home = teams.get("home") or {}
    away = teams.get("away") or {}
    hid = _int(home.get("id"))
    aid = _int(away.get("id"))

    if (
        local_team_id is not None
        and visit_team_id is not None
        and hid is not None
        and aid is not None
    ):
        if hid == local_team_id and aid == visit_team_id:
            return ph, pa
        if hid == visit_team_id and aid == local_team_id:
            return pa, ph
    return ph, pa


def hubo_prorroga_desde_cabecera(payload: dict[str, Any] | None, short: str | None) -> bool:
    if short and str(short).strip().upper() in ("AET", "PEN"):
        return True
    if not payload or not isinstance(payload, dict):
        return False
    resp = payload.get("response")
    if not isinstance(resp, list) or not resp:
        return False
    score = resp[0].get("score") or {}
    extratime = score.get("extratime") or {}
    eh = extratime.get("home")
    ea = extratime.get("away")
    return eh is not None or ea is not None


def aplicar_payload_cabecera_a_partido(partido: Partido, payload: dict[str, Any] | None) -> list[str]:
    """
    Actualiza ``estado``, goles, prórroga y penaltis desde la cabecera.

    Devuelve lista de nombres de campos modificados (para ``update_fields``).
    """
    if not payload or not isinstance(payload, dict):
        return []

    local_tid = partido.seleccion_local.api_football_team_id
    visit_tid = partido.seleccion_visitante.api_football_team_id
    gl, gv = extraer_marcador_desde_cabecera(
        payload,
        local_team_id=local_tid,
        visit_team_id=visit_tid,
    )
    pl, pv = extraer_penaltis_desde_cabecera(
        payload,
        local_team_id=local_tid,
        visit_team_id=visit_tid,
    )

    short = estado_short_desde_payload(payload)
    nuevo_estado = mapear_estado_partido_desde_api(short)
    prorroga = hubo_prorroga_desde_cabecera(payload, short)
    cambios: list[str] = []

    if nuevo_estado is not None and partido.estado != nuevo_estado:
        partido.estado = nuevo_estado
        cambios.append("estado")

    if gl is not None and partido.goles_local != gl:
        partido.goles_local = gl
        cambios.append("goles_local")

    if gv is not None and partido.goles_visitante != gv:
        partido.goles_visitante = gv
        cambios.append("goles_visitante")

    if partido.hubo_prorroga != prorroga:
        partido.hubo_prorroga = prorroga
        cambios.append("hubo_prorroga")

    if pl is not None and partido.penaltis_local != pl:
        partido.penaltis_local = pl
        cambios.append("penaltis_local")

    if pv is not None and partido.penaltis_visitante != pv:
        partido.penaltis_visitante = pv
        cambios.append("penaltis_visitante")

    return cambios

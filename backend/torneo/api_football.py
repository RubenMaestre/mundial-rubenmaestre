"""Cliente mínimo para API-Football v3 (api-sports.io directo)."""

from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


@dataclass(frozen=True)
class JugadorSquadsDTO:
    api_football_id: int
    nombre: str
    edad: int | None
    dorsal: int | None
    posicion: str
    foto_url: str


def obtener_plantilla_squads(
    *,
    team_id: int,
    api_key: str,
    base_url: str = "https://v3.football.api-sports.io",
    timeout_s: int = 30,
) -> list[JugadorSquadsDTO]:
    """
    GET /players/squads?team={team_id}

    Documentación: endpoint «Players — Squads» en API-Football v3.
    """
    if not api_key or not api_key.strip():
        raise ValueError("Falta la clave API (settings.APIFOOTBALL_KEY / variable APIFOOTBALL).")

    base = base_url.rstrip("/")
    url = f"{base}/players/squads?{urlencode({'team': team_id})}"
    solicitud = Request(
        url,
        headers={
            "x-apisports-key": api_key.strip(),
            "Accept": "application/json",
        },
        method="GET",
    )
    try:
        with urlopen(solicitud, timeout=timeout_s) as resp:
            cuerpo = resp.read().decode("utf-8")
    except HTTPError as e:
        raise RuntimeError(f"API-Football HTTP {e.code}: {e.reason}") from e
    except URLError as e:
        raise RuntimeError(f"Error de red API-Football: {e.reason}") from e

    datos: dict[str, Any] = json.loads(cuerpo)
    errores = datos.get("errors") or []
    if errores:
        raise RuntimeError(f"API-Football errors: {errores}")

    response = datos.get("response") or []
    if not response:
        return []

    bloque = response[0]
    jugadores_raw = bloque.get("players") or []
    salida: list[JugadorSquadsDTO] = []
    for p in jugadores_raw:
        pid = p.get("id")
        if pid is None:
            continue
        try:
            api_id = int(pid)
        except (TypeError, ValueError):
            continue
        nombre = (p.get("name") or "").strip() or f"Jugador #{api_id}"
        edad = p.get("age")
        edad_int: int | None
        try:
            edad_int = int(edad) if edad is not None and str(edad).strip() != "" else None
        except (TypeError, ValueError):
            edad_int = None

        num = p.get("number")
        dorsal: int | None
        try:
            if num is None or str(num).strip() == "":
                dorsal = None
            else:
                dorsal = int(num)
        except (TypeError, ValueError):
            dorsal = None

        pos = (p.get("position") or "").strip()
        foto = (p.get("photo") or "").strip()

        salida.append(
            JugadorSquadsDTO(
                api_football_id=api_id,
                nombre=nombre,
                edad=edad_int,
                dorsal=dorsal,
                posicion=pos,
                foto_url=foto,
            )
        )
    return salida


def _get_json_api_football(
    *,
    ruta: str,
    parametros: dict[str, Any],
    api_key: str,
    base_url: str,
    timeout_s: int = 30,
) -> dict[str, Any]:
    base = base_url.rstrip("/")
    q = urlencode({k: v for k, v in parametros.items() if v is not None})
    url = f"{base}/{ruta.lstrip('/')}?{q}"
    solicitud = Request(
        url,
        headers={
            "x-apisports-key": api_key.strip(),
            "Accept": "application/json",
        },
        method="GET",
    )
    try:
        with urlopen(solicitud, timeout=timeout_s) as resp:
            cuerpo = resp.read().decode("utf-8")
    except HTTPError as e:
        raise RuntimeError(f"API-Football HTTP {e.code}: {e.reason}") from e
    except URLError as e:
        raise RuntimeError(f"Error de red API-Football: {e.reason}") from e
    return json.loads(cuerpo)


def _filtrar_selecciones_absolutas(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Equipos `national` de mayores (excluye femenino y categorías inferiores)."""
    salida: list[dict[str, Any]] = []
    for item in items:
        t = item.get("team") or {}
        if not t.get("national"):
            continue
        nombre = (t.get("name") or "").strip()
        if nombre.endswith(" W"):
            continue
        if any(x in nombre for x in (" U17", " U19", " U20", " U21", " U23")):
            continue
        salida.append(t)
    return salida


def _elegir_team_id_por_codigo_o_unico(
    candidatos: list[dict[str, Any]],
    codigo_fifa: str | None,
) -> int | None:
    if not candidatos:
        return None
    cf = (codigo_fifa or "").strip().upper()
    if cf:
        for t in candidatos:
            code = (t.get("code") or "").strip().upper()
            if code and code == cf:
                return int(t["id"])
    if len(candidatos) == 1:
        return int(candidatos[0]["id"])
    # Desempates conocidos (API usa código distinto al FIFA en algunos casos).
    for t in candidatos:
        nombre = (t.get("name") or "")
        if "Congo DR" in nombre or nombre == "Congo DR":
            return int(t["id"])
    return int(candidatos[0]["id"])


def _fixture_parametros(fixture_id: int, *, clave_fixture: bool) -> dict[str, Any]:
    """Cabecera usa ``id``; sub-recursos suelen usar ``fixture``."""
    fid = int(fixture_id)
    return {"fixture": fid} if clave_fixture else {"id": fid}


def obtener_fixture_cabecera(
    *,
    fixture_id: int,
    api_key: str,
    base_url: str = "https://v3.football.api-sports.io",
    timeout_s: int = 30,
) -> dict[str, Any]:
    """GET /fixtures?id={fixture_id}."""
    if not api_key or not api_key.strip():
        raise ValueError("Falta la clave API (settings.APIFOOTBALL_KEY / variable APIFOOTBALL).")
    datos = _get_json_api_football(
        ruta="fixtures",
        parametros=_fixture_parametros(fixture_id, clave_fixture=False),
        api_key=api_key,
        base_url=base_url,
        timeout_s=timeout_s,
    )
    errores = datos.get("errors") or []
    if errores:
        raise RuntimeError(f"API-Football errors: {errores}")
    return datos


def obtener_fixtures_por_fecha(
    *,
    fecha_iso: str,
    api_key: str,
    base_url: str = "https://v3.football.api-sports.io",
    timeout_s: int = 30,
) -> dict[str, Any]:
    """GET /fixtures?date=YYYY-MM-DD (zona de la fecha según documentación API)."""
    if not api_key or not api_key.strip():
        raise ValueError("Falta la clave API (settings.APIFOOTBALL_KEY / variable APIFOOTBALL).")
    datos = _get_json_api_football(
        ruta="fixtures",
        parametros={"date": fecha_iso.strip()},
        api_key=api_key,
        base_url=base_url,
        timeout_s=timeout_s,
    )
    errores = datos.get("errors") or []
    if errores:
        raise RuntimeError(f"API-Football errors: {errores}")
    return datos


def fixture_id_por_equipos_en_respuesta(
    datos: dict[str, Any],
    *,
    team_id_local: int,
    team_id_visitante: int,
) -> int | None:
    """
    Busca ``fixture.id`` en ``datos`` (respuesta de ``/fixtures``) donde los dos
    ``teams.*.id`` coinciden con el par local/visitante (en cualquier orden).
    """
    req = {int(team_id_local), int(team_id_visitante)}
    response = datos.get("response") or []
    if not isinstance(response, list):
        return None
    candidatos: list[int] = []
    for row in response:
        if not isinstance(row, dict):
            continue
        teams = row.get("teams") or {}
        home = teams.get("home") or {}
        away = teams.get("away") or {}
        try:
            hid = int(home.get("id"))
            aid = int(away.get("id"))
        except (TypeError, ValueError):
            continue
        if {hid, aid} != req:
            continue
        fx = row.get("fixture") or {}
        try:
            fid = int(fx.get("id"))
        except (TypeError, ValueError):
            continue
        if fid:
            candidatos.append(fid)
    if not candidatos:
        return None
    return candidatos[0]


def obtener_fixture_eventos(
    *,
    fixture_id: int,
    api_key: str,
    base_url: str = "https://v3.football.api-sports.io",
    timeout_s: int = 30,
) -> dict[str, Any]:
    """GET /fixtures/events?fixture={fixture_id}."""
    if not api_key or not api_key.strip():
        raise ValueError("Falta la clave API (settings.APIFOOTBALL_KEY / variable APIFOOTBALL).")
    datos = _get_json_api_football(
        ruta="fixtures/events",
        parametros=_fixture_parametros(fixture_id, clave_fixture=True),
        api_key=api_key,
        base_url=base_url,
        timeout_s=timeout_s,
    )
    errores = datos.get("errors") or []
    if errores:
        raise RuntimeError(f"API-Football errors: {errores}")
    return datos


def obtener_fixture_alineaciones(
    *,
    fixture_id: int,
    api_key: str,
    base_url: str = "https://v3.football.api-sports.io",
    timeout_s: int = 30,
) -> dict[str, Any]:
    """GET /fixtures/lineups?fixture={fixture_id}."""
    if not api_key or not api_key.strip():
        raise ValueError("Falta la clave API (settings.APIFOOTBALL_KEY / variable APIFOOTBALL).")
    datos = _get_json_api_football(
        ruta="fixtures/lineups",
        parametros=_fixture_parametros(fixture_id, clave_fixture=True),
        api_key=api_key,
        base_url=base_url,
        timeout_s=timeout_s,
    )
    errores = datos.get("errors") or []
    if errores:
        raise RuntimeError(f"API-Football errors: {errores}")
    return datos


def obtener_fixture_estadisticas(
    *,
    fixture_id: int,
    api_key: str,
    base_url: str = "https://v3.football.api-sports.io",
    timeout_s: int = 30,
) -> dict[str, Any]:
    """GET /fixtures/statistics?fixture={fixture_id}."""
    if not api_key or not api_key.strip():
        raise ValueError("Falta la clave API (settings.APIFOOTBALL_KEY / variable APIFOOTBALL).")
    datos = _get_json_api_football(
        ruta="fixtures/statistics",
        parametros=_fixture_parametros(fixture_id, clave_fixture=True),
        api_key=api_key,
        base_url=base_url,
        timeout_s=timeout_s,
    )
    errores = datos.get("errors") or []
    if errores:
        raise RuntimeError(f"API-Football errors: {errores}")
    return datos


def obtener_fixture_jugadores(
    *,
    fixture_id: int,
    api_key: str,
    base_url: str = "https://v3.football.api-sports.io",
    timeout_s: int = 30,
) -> dict[str, Any]:
    """GET /fixtures/players?fixture={fixture_id}."""
    if not api_key or not api_key.strip():
        raise ValueError("Falta la clave API (settings.APIFOOTBALL_KEY / variable APIFOOTBALL).")
    datos = _get_json_api_football(
        ruta="fixtures/players",
        parametros=_fixture_parametros(fixture_id, clave_fixture=True),
        api_key=api_key,
        base_url=base_url,
        timeout_s=timeout_s,
    )
    errores = datos.get("errors") or []
    if errores:
        raise RuntimeError(f"API-Football errors: {errores}")
    return datos


def id_equipo_nacional_por_nombre_api(
    *,
    nombre_equipo: str,
    codigo_fifa: str | None,
    api_key: str,
    base_url: str,
) -> int | None:
    """GET /teams?name={nombre_equipo} → id del equipo nacional de mayores."""
    datos = _get_json_api_football(
        ruta="teams",
        parametros={"name": nombre_equipo},
        api_key=api_key,
        base_url=base_url,
    )
    errores = datos.get("errors") or []
    if errores:
        raise RuntimeError(f"API-Football errors: {errores}")
    items = datos.get("response") or []
    candidatos = _filtrar_selecciones_absolutas(items)
    return _elegir_team_id_por_codigo_o_unico(candidatos, codigo_fifa)


def id_equipo_nacional_por_busqueda(
    *,
    texto: str,
    codigo_fifa: str | None,
    api_key: str,
    base_url: str,
) -> int | None:
    """GET /teams?search={texto} (mín. 3 caracteres)."""
    datos = _get_json_api_football(
        ruta="teams",
        parametros={"search": texto[:64]},
        api_key=api_key,
        base_url=base_url,
    )
    errores = datos.get("errors") or []
    if errores:
        raise RuntimeError(f"API-Football errors: {errores}")
    items = datos.get("response") or []
    candidatos = _filtrar_selecciones_absolutas(items)
    return _elegir_team_id_por_codigo_o_unico(candidatos, codigo_fifa)


def obtener_ultimos_fixtures_equipo(
    *,
    team_id: int,
    last: int = 5,
    api_key: str,
    base_url: str = "https://v3.football.api-sports.io",
    timeout_s: int = 25,
) -> dict[str, Any]:
    """GET /fixtures?team={team_id}&last={last} (últimos partidos del equipo en API-Football)."""
    if not api_key or not api_key.strip():
        raise ValueError("Falta la clave API (settings.APIFOOTBALL_KEY / variable APIFOOTBALL).")
    last = max(1, min(int(last), 40))
    datos = _get_json_api_football(
        ruta="fixtures",
        parametros={"team": int(team_id), "last": last},
        api_key=api_key,
        base_url=base_url,
        timeout_s=timeout_s,
    )
    errores = datos.get("errors") or []
    if errores:
        raise RuntimeError(f"API-Football errors: {errores}")
    return datos


ESTADOS_FIXTURE_NO_FINAL = frozenset(
    {
        "NS",
        "TBD",
        "PST",
        "CANC",
        "SUSP",
        "INT",
        "1H",
        "HT",
        "2H",
        "ET",
        "BT",
        "P",
        "LIVE",
    }
)


def _int_seg(v: object) -> int:
    if v is None or v == "":
        return 0
    try:
        return int(v)
    except (TypeError, ValueError):
        return 0


def normalizar_ultimos_fixtures_respuesta(
    datos: dict[str, Any],
    team_id: int,
    *,
    max_items: int = 5,
) -> list[dict[str, Any]]:
    """
    Convierte la ``response`` de ``GET /fixtures?team=&last=`` en filas estables.

    Solo incluye partidos **finalizados** con marcador; conviene pedir ``last``
    alto en la API y filtrar aquí hasta ``max_items``.
    """
    tid = int(team_id)
    max_items = max(1, min(int(max_items), 40))
    out: list[dict[str, Any]] = []

    for it in datos.get("response") or []:
        if len(out) >= max_items:
            break
        if not isinstance(it, dict):
            continue
        teams = it.get("teams") or {}
        goals = it.get("goals") or {}
        fixture = it.get("fixture") or {}
        league = it.get("league") or {}
        if not isinstance(teams, dict) or not isinstance(goals, dict):
            continue
        if not isinstance(fixture, dict):
            fixture = {}
        if not isinstance(league, dict):
            league = {}

        status = fixture.get("status") or {}
        short = str((status.get("short") if isinstance(status, dict) else "") or "").strip()
        if short in ESTADOS_FIXTURE_NO_FINAL:
            continue

        home = teams.get("home") or {}
        away = teams.get("away") or {}
        if not isinstance(home, dict) or not isinstance(away, dict):
            continue
        hid = _int_seg(home.get("id"))
        aid = _int_seg(away.get("id"))
        gh, ga = goals.get("home"), goals.get("away")
        if gh is None or ga is None:
            continue
        try:
            gli = int(gh)
            gai = int(ga)
        except (TypeError, ValueError):
            continue

        fecha_hora_iso = str(fixture.get("date") or "").strip()
        fecha_corta = fecha_hora_iso[:10] if len(fecha_hora_iso) >= 10 else ""

        liga_nombre = str(league.get("name") or "").strip()
        liga_tipo = str(league.get("type") or "").strip()
        liga_ronda = str(league.get("round") or "").strip()

        nombre_lower = liga_nombre.lower()
        tipo_lower = liga_tipo.lower()
        es_amistoso = tipo_lower == "friendly" or "friend" in nombre_lower

        fixture_id = _int_seg(fixture.get("id"))

        if hid == tid:
            rival = str((away.get("name") or "")).strip()
            gl, gv = gli, gai
            es_local = True
        elif aid == tid:
            rival = str((home.get("name") or "")).strip()
            gl, gv = gai, gli
            es_local = False
        else:
            continue

        out.append(
            {
                "fixture_id": fixture_id,
                "fecha_hora_iso": fecha_hora_iso,
                "fecha": fecha_corta,
                "rival_nombre": rival,
                "goles_a_favor": gl,
                "goles_contra": gv,
                "competicion": liga_nombre,
                "liga_nombre": liga_nombre,
                "liga_tipo": liga_tipo,
                "liga_ronda": liga_ronda,
                "es_amistoso": es_amistoso,
                "es_local": es_local,
            }
        )
    return out


def obtener_jugador_api_por_id_season(
    *,
    player_id: int,
    season: int,
    api_key: str,
    base_url: str = "https://v3.football.api-sports.io",
    timeout_s: int = 35,
) -> dict[str, Any]:
    """GET /players?id={player_id}&season={season} (perfil + estadísticas de club/temporada)."""
    if not api_key or not api_key.strip():
        raise ValueError("Falta la clave API (settings.APIFOOTBALL_KEY / variable APIFOOTBALL).")
    return _get_json_api_football(
        ruta="players",
        parametros={"id": int(player_id), "season": int(season)},
        api_key=api_key,
        base_url=base_url,
        timeout_s=timeout_s,
    )


def normalizar_perfil_jugador_api(datos_api: dict[str, Any]) -> dict[str, Any]:
    """
    Convierte la respuesta de ``/players`` en un JSON compacto para ``Jugador.perfil_ficha_json``.
    """
    resp = datos_api.get("response") or []
    if not resp or not isinstance(resp[0], dict):
        return {}
    block = resp[0]
    player = block.get("player") or {}
    if not isinstance(player, dict):
        player = {}
    stats_list = block.get("statistics") or []
    st0 = stats_list[0] if stats_list and isinstance(stats_list[0], dict) else {}
    team = st0.get("team") or {}
    league = st0.get("league") or {}
    games = st0.get("games") or {}
    if not isinstance(team, dict):
        team = {}
    if not isinstance(league, dict):
        league = {}
    if not isinstance(games, dict):
        games = {}
    birth = player.get("birth") or {}
    if not isinstance(birth, dict):
        birth = {}
    return {
        "club_nombre": str(team.get("name") or "").strip(),
        "club_logo": str(team.get("logo") or "").strip(),
        "liga_nombre": str(league.get("name") or "").strip(),
        "liga_pais": str(league.get("country") or "").strip(),
        "nacionalidad": str(player.get("nationality") or "").strip(),
        "altura": str(player.get("height") or "").strip(),
        "peso": str(player.get("weight") or "").strip(),
        "nacimiento_fecha": str(birth.get("date") or "").strip(),
        "nacimiento_lugar": str(birth.get("place") or "").strip(),
        "temporada_stats": int(league.get("season") or 0) or None,
        "posicion_club": str(games.get("position") or "").strip(),
    }

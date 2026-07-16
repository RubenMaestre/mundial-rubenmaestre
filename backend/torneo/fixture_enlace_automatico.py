"""
Asignación automática de ``Partido.api_football_fixture_id`` vía GET /fixtures?date=.

Misma lógica que ``enlazar_fixtures_api_football`` pero pensada para invocarse desde el cron
de ``sincronizar_partidos_api_football``: reintenta con cadencia hasta que la API publique el
fixture (probando **día UTC y día España** en ``/fixtures?date=`` por desfases hacia medianoche).
"""

from __future__ import annotations

import time
from typing import Any

from django.conf import settings
from django.db.models import Q, QuerySet

from .api_football import fixture_id_por_equipos_en_respuesta, obtener_fixtures_por_fecha
from .cabecera_partido import fechas_iso_candidatas_fixtures_api
from .models import Partido


def buscar_fixture_id_por_fechas(
    partido: Partido,
    *,
    api_key: str,
    base_url: str,
    cache_por_fecha: dict[str, dict[str, Any]],
    sleep_después_fetch: float = 0.35,
) -> int | None:
    """
    Busca ``fixture.id`` en ``/fixtures?date=`` probando día UTC y día España (deduplicado).
    """
    loc = partido.seleccion_local
    vis = partido.seleccion_visitante
    lid = int(loc.api_football_team_id or 0)
    vid = int(vis.api_football_team_id or 0)
    if not lid or not vid:
        return None

    for fecha_iso in fechas_iso_candidatas_fixtures_api(partido):
        if fecha_iso not in cache_por_fecha:
            cache_por_fecha[fecha_iso] = obtener_fixtures_por_fecha(
                fecha_iso=fecha_iso,
                api_key=api_key,
                base_url=base_url,
            )
            if sleep_después_fetch > 0:
                time.sleep(sleep_después_fetch)
        datos = cache_por_fecha[fecha_iso]
        fid = fixture_id_por_equipos_en_respuesta(
            datos,
            team_id_local=lid,
            team_id_visitante=vid,
        )
        if fid is not None:
            return int(fid)
    return None


def minutos_entre_intentos_enlace_automatico() -> int:
    v = getattr(settings, "APIFOOTBALL_ENLACE_INTENTO_MINUTOS", 60)
    try:
        n = int(v)
    except (TypeError, ValueError):
        return 60
    return max(5, min(n, 24 * 60))  # entre 5 min y 24 h


def debe_intentar_enlace_sin_fixture(partido: Partido, ahora) -> bool:
    """True si conviene llamar a la API para buscar fixture (sin spamear peticiones)."""
    if partido.api_football_fixture_id:
        return False
    if not partido.fecha_hora_espana:
        return False
    loc = getattr(partido, "seleccion_local", None)
    vis = getattr(partido, "seleccion_visitante", None)
    if not loc or not vis:
        return False
    if not loc.api_football_team_id or not vis.api_football_team_id:
        return False
    u = partido.api_football_ultima_sync
    if u is None:
        return True
    delta = ahora - u
    return delta.total_seconds() >= minutos_entre_intentos_enlace_automatico() * 60


def intentar_enlazar_fixture_desde_api(
    partido: Partido,
    *,
    api_key: str,
    base_url: str,
    cache_por_fecha: dict[str, dict[str, Any]],
    sleep_después_fetch: float = 0.35,
) -> bool:
    """
    Si la API ya publica el fixture para alguna fecha candidata (UTC / España), asigna ``api_football_fixture_id``.

    Returns
    -------
    bool
        ``True`` si se guardó un ``fixture_id``.
    """
    fid = buscar_fixture_id_por_fechas(
        partido,
        api_key=api_key,
        base_url=base_url,
        cache_por_fecha=cache_por_fecha,
        sleep_después_fetch=sleep_después_fetch,
    )
    if fid is None:
        return False
    Partido.objects.filter(pk=partido.pk).update(api_football_fixture_id=fid)
    partido.api_football_fixture_id = fid
    return True


def queryset_partidos_sincronizacion_api() -> QuerySet[Partido]:
    """
    Partidos candidatos al job de API: con sync activa, fecha, y (fixture ya enlazado
    o bien ambos equipos con ``api_football_team_id`` para poder enlazar en caliente).
    """
    return (
        Partido.objects.filter(
            api_football_sync_activa=True,
            fecha_hora_espana__isnull=False,
        )
        .filter(
            Q(api_football_fixture_id__isnull=False)
            | (
                Q(api_football_fixture_id__isnull=True)
                & Q(seleccion_local__api_football_team_id__isnull=False)
                & Q(seleccion_visitante__api_football_team_id__isnull=False)
            )
        )
        .select_related(
            "seleccion_local",
            "seleccion_visitante",
            "snapshot_api_football",
        )
        .order_by("fecha_hora_espana", "numero_partido")
    )

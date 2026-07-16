"""
Enlace y sync API-Football tras propagar el cuadro eliminatorio (Fase 2).

Se invoca desde ``propagar_cuadro_tras_cambio_eliminatoria`` (señales Django) para no
esperar al cron de 2 min cuando un dieciseisavo/octavo cierra y el siguiente cruce
ya tiene dos equipos reales.
"""

from __future__ import annotations

import logging
from typing import Any

from django.conf import settings
from django.core.management import call_command
from django.db import transaction

from torneo.fixture_enlace_automatico import intentar_enlazar_fixture_desde_api
from torneo.models import Partido
from torneo.progresar_eliminatorias import ResultadoAsignacion
from torneo.resultado_partido import partido_finalizado_con_ganador

logger = logging.getLogger(__name__)

PENDIENTE_SLUG = "clasificado-pendiente"


def post_propagacion_api_activa() -> bool:
    v = getattr(settings, "APIFOOTBALL_POST_PROPAGACION", True)
    return bool(v)


def _config_api() -> tuple[str, str] | None:
    api_key = getattr(settings, "APIFOOTBALL_KEY", "") or ""
    if not api_key.strip():
        return None
    base_url = getattr(settings, "APIFOOTBALL_BASE_URL", "https://v3.football.api-sports.io")
    return api_key.strip(), base_url


def partido_con_equipos_reales(partido: Partido) -> bool:
    if not partido.seleccion_local_id or not partido.seleccion_visitante_id:
        return False
    loc = partido.seleccion_local
    vis = partido.seleccion_visitante
    return loc.slug != PENDIENTE_SLUG and vis.slug != PENDIENTE_SLUG


def numeros_candidatos_enlace(
    *,
    resultados: list[ResultadoAsignacion],
    numero_disparador: int | None,
) -> list[int]:
    """Partidos recién actualizados (o disparador) con rivales reales y sin fixture."""
    candidatos: set[int] = set()
    for r in resultados:
        if not r.actualizado:
            continue
        if r.local_slug == PENDIENTE_SLUG or r.visitante_slug == PENDIENTE_SLUG:
            continue
        candidatos.add(r.numero_partido)
    if numero_disparador is not None:
        candidatos.add(numero_disparador)

    out: list[int] = []
    for n in sorted(candidatos):
        try:
            p = Partido.objects.select_related("seleccion_local", "seleccion_visitante").get(
                numero_partido=n
            )
        except Partido.DoesNotExist:
            continue
        if not partido_con_equipos_reales(p):
            continue
        if p.api_football_fixture_id:
            continue
        if not p.fecha_hora_espana:
            continue
        if not p.seleccion_local.api_football_team_id or not p.seleccion_visitante.api_football_team_id:
            continue
        out.append(n)
    return out


def numeros_candidatos_sync(
    *,
    numeros_enlazados: list[int],
    numero_disparador: int | None,
) -> list[int]:
    """Partido que acaba de cerrar y/o recién enlazados con fixture."""
    candidatos: set[int] = set(numeros_enlazados)

    if numero_disparador is not None:
        try:
            p = Partido.objects.get(numero_partido=numero_disparador)
        except Partido.DoesNotExist:
            p = None
        if (
            p is not None
            and p.api_football_sync_activa
            and p.api_football_fixture_id
            and partido_finalizado_con_ganador(p)
        ):
            candidatos.add(numero_disparador)

    return sorted(candidatos)


def enlazar_partidos_por_numero(
    numeros: list[int],
    *,
    api_key: str,
    base_url: str,
) -> list[int]:
    """Intenta enlace inmediato (sin throttle del cron). Devuelve números enlazados."""
    cache: dict[str, dict[str, Any]] = {}
    enlazados: list[int] = []
    for n in numeros:
        p = Partido.objects.select_related("seleccion_local", "seleccion_visitante").get(
            numero_partido=n
        )
        if p.api_football_fixture_id:
            continue
        ok = intentar_enlazar_fixture_desde_api(
            p,
            api_key=api_key,
            base_url=base_url,
            cache_por_fecha=cache,
            sleep_después_fetch=0.35,
        )
        if ok:
            enlazados.append(n)
            logger.info("API-Football: enlazado M%d tras propagación cuadro", n)
    return enlazados


def sincronizar_partidos_por_numero(numeros: list[int]) -> None:
    for n in numeros:
        try:
            call_command(
                "sincronizar_partidos_api_football",
                numero=n,
                forzar=True,
                verbosity=0,
            )
            logger.info("API-Football: sync forzado M%d tras propagación cuadro", n)
        except Exception:  # noqa: BLE001
            logger.exception("API-Football: fallo sync M%d tras propagación", n)


def procesar_api_tras_propagacion(
    *,
    resultados: list[ResultadoAsignacion],
    numero_disparador: int | None = None,
) -> None:
    """Enlace + sync inmediatos (best-effort; no lanza si falta API key)."""
    if not post_propagacion_api_activa():
        return
    cfg = _config_api()
    if cfg is None:
        return
    api_key, base_url = cfg

    para_enlace = numeros_candidatos_enlace(
        resultados=resultados,
        numero_disparador=numero_disparador,
    )
    enlazados = enlazar_partidos_por_numero(para_enlace, api_key=api_key, base_url=base_url)
    para_sync = numeros_candidatos_sync(
        numeros_enlazados=enlazados,
        numero_disparador=numero_disparador,
    )
    if para_sync:
        sincronizar_partidos_por_numero(para_sync)


def programar_api_tras_propagacion(
    *,
    resultados: list[ResultadoAsignacion],
    numero_disparador: int | None = None,
) -> None:
    """Ejecuta el hook tras commit de la transacción (evita leer BD inconsistente)."""

    def _run() -> None:
        try:
            procesar_api_tras_propagacion(
                resultados=resultados,
                numero_disparador=numero_disparador,
            )
        except Exception:  # noqa: BLE001
            logger.exception("API-Football: error en hook post-propagación")

    transaction.on_commit(_run)

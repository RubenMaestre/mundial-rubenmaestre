"""
Sincroniza snapshots JSON de partidos desde API-Football (ventanas temporales).

Ventanas (respecto a ``fecha_hora_espana`` y ``momento_fin_detectado`` del snapshot):
- Pre: desde 90 min antes hasta el inicio → cada 10 min (5 endpoints).
- En juego: desde el inicio hasta fin detectado (FT, etc.) o tope 3 h → cada 2 min.
- Post: 2 h tras el fin detectado → cada 10 min.
- Tras 6 h desde el fin: una última sincronización y ``api_football_sync_activa=False``.

Si ``api_football_fixture_id`` está vacío pero ambas selecciones tienen ``api_football_team_id``,
el comando intenta enlazar con GET ``/fixtures?date=`` (fecha España del partido), con caché
por fecha en la misma ejecución y reintentos espaciados (ver ``APIFOOTBALL_ENLACE_INTENTO_MINUTOS``).

Cron típico: cada 1–2 minutos en torneo en vivo; el comando no llama a la API si no toca según la ventana y ``api_football_ultima_sync``.

Requiere ``APIFOOTBALL`` en ``.env``. Los ``fixture_id`` se asignan solos cuando la API publica el calendario del día.
"""

from __future__ import annotations

import traceback
from datetime import timedelta
from typing import Any

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from torneo.api_football import (
    obtener_fixture_alineaciones,
    obtener_fixture_cabecera,
    obtener_fixture_estadisticas,
    obtener_fixture_eventos,
    obtener_fixture_jugadores,
)
from torneo.cabecera_partido import aplicar_payload_cabecera_a_partido
from torneo.fixture_enlace_automatico import (
    debe_intentar_enlace_sin_fixture,
    intentar_enlazar_fixture_desde_api,
    queryset_partidos_sincronizacion_api,
)
from torneo.models import Partido, PartidoSnapshotApiFootball

# Estados API-Football que cierran la fase «en juego» para las ventanas.
_CODIGOS_FIN_PARTIDO = frozenset(
    {
        "FT",
        "AET",
        "PEN",
        "AWD",
        "ABD",
        "CANC",
        "PST",
        "WO",
    }
)


def _status_cabecera(payload: dict[str, Any] | None) -> str | None:
    if not payload or not isinstance(payload, dict):
        return None
    resp = payload.get("response")
    if not isinstance(resp, list) or not resp:
        return None
    try:
        st = resp[0].get("fixture", {}).get("status", {}).get("short")
        return str(st).strip().upper() if st else None
    except (AttributeError, IndexError, TypeError):
        return None


def _segundos_desde_ultima_sync(partido: Partido) -> float | None:
    u = partido.api_football_ultima_sync
    if u is None:
        return None
    return (timezone.now() - u).total_seconds()


def _forzar_momento_fin_si_tope(
    *,
    snapshot: PartidoSnapshotApiFootball,
    kick,
    ahora,
) -> None:
    """Si pasó el tope de juego sin FT en API, ancla fin para desbloquear post/cierre."""
    if snapshot.momento_fin_detectado is not None:
        return
    if ahora > kick + timedelta(hours=3):
        snapshot.momento_fin_detectado = ahora
        snapshot.save(update_fields=["momento_fin_detectado"])


def _resolver_ventana(
    *,
    kick,
    ahora,
    momento_fin,
) -> tuple[str, int | None]:
    """
    Devuelve (nombre_ventana, intervalo_minutos).
    intervalo None → no toca llamar a la API.
    intervalo 0 → ventana final (siempre ejecutar un ciclo completo).
    """
    if momento_fin and ahora >= momento_fin + timedelta(hours=6):
        return "final_6h", 0
    if momento_fin and momento_fin <= ahora < momento_fin + timedelta(hours=2):
        return "post", 10
    if ahora >= kick - timedelta(minutes=90) and ahora < kick:
        return "pre", 10
    if ahora >= kick and momento_fin is None and ahora <= kick + timedelta(hours=3):
        return "live", 2
    return "idle", None


def _toca_por_intervalo(partido: Partido, intervalo_min: int) -> bool:
    if intervalo_min == 0:
        return True
    sec = _segundos_desde_ultima_sync(partido)
    if sec is None:
        return True
    return sec >= intervalo_min * 60


class Command(BaseCommand):
    help = "Sincroniza snapshots API-Football de partidos según ventanas horarias."

    def add_arguments(self, parser):
        parser.add_argument(
            "--numero",
            type=int,
            default=None,
            help="Solo el partido con este numero_partido (útil para pruebas).",
        )
        parser.add_argument(
            "--forzar",
            action="store_true",
            help="Ignora intervalos y ventana idle; intenta enlace de fixture sin throttle; luego sync completo.",
        )

    def handle(self, *args, **options):
        numero: int | None = options.get("numero")
        forzar: bool = options["forzar"]

        api_key = getattr(settings, "APIFOOTBALL_KEY", "") or ""
        if not api_key.strip():
            raise CommandError(
                "No hay clave API-Football. Define la variable de entorno APIFOOTBALL en el .env."
            )
        base_url = getattr(settings, "APIFOOTBALL_BASE_URL", "https://v3.football.api-sports.io")

        qs = queryset_partidos_sincronizacion_api()
        if numero is not None:
            qs = qs.filter(numero_partido=numero)

        partidos = list(qs)
        if not partidos:
            self.stdout.write(
                "No hay partidos candidatos (sync activa, fecha, fixture enlazado o equipos con team_id API)."
            )
            return

        ahora = timezone.now()
        n_ok = 0
        n_skip = 0
        cache_enlace_por_fecha: dict[str, dict] = {}
        for partido in partidos:
            try:
                r = self._procesar_un_partido(
                    partido=partido,
                    api_key=api_key.strip(),
                    base_url=base_url,
                    ahora=ahora,
                    forzar=forzar,
                    cache_enlace_por_fecha=cache_enlace_por_fecha,
                )
                if r == "sync":
                    n_ok += 1
                else:
                    n_skip += 1
            except Exception as e:  # noqa: BLE001
                self.stdout.write(
                    self.style.ERROR(f"Partido #{partido.numero_partido}: {e}\n{traceback.format_exc()}")
                )

        self.stdout.write(
            self.style.NOTICE(f"Listo: {n_ok} sincronizados, {n_skip} omitidos (intervalo o ventana idle).")
        )

    def _procesar_un_partido(
        self,
        *,
        partido: Partido,
        api_key: str,
        base_url: str,
        ahora,
        forzar: bool,
        cache_enlace_por_fecha: dict[str, dict],
    ) -> str:
        kick = partido.fecha_hora_espana
        if kick is None:
            self.stdout.write(self.style.WARNING(f"  #{partido.numero_partido}: sin fecha_hora_espana, omitir."))
            return "skip"

        fid = int(partido.api_football_fixture_id or 0)
        if not fid:
            puede_enlazar = forzar or debe_intentar_enlace_sin_fixture(partido, ahora)
            if puede_enlazar:
                self.stdout.write(
                    f"  → #{partido.numero_partido} sin fixture_id: intento enlace API …"
                )
                enlazado = intentar_enlazar_fixture_desde_api(
                    partido,
                    api_key=api_key,
                    base_url=base_url,
                    cache_por_fecha=cache_enlace_por_fecha,
                    sleep_después_fetch=0.35,
                )
                if not enlazado:
                    if not forzar:
                        Partido.objects.filter(pk=partido.pk).update(api_football_ultima_sync=ahora)
                    return "skip"
                partido.refresh_from_db(
                    fields=[
                        "api_football_fixture_id",
                        "api_football_ultima_sync",
                        "api_football_sync_activa",
                    ]
                )
                fid = int(partido.api_football_fixture_id or 0)
                self.stdout.write(
                    self.style.SUCCESS(f"     enlazado fixture_id={fid}")
                )
            else:
                return "skip"
        if not fid:
            return "skip"

        snapshot, _ = PartidoSnapshotApiFootball.objects.get_or_create(
            partido=partido,
            defaults={"fixture_id": fid},
        )
        if snapshot.fixture_id != fid:
            snapshot.fixture_id = fid

        _forzar_momento_fin_si_tope(snapshot=snapshot, kick=kick, ahora=ahora)
        snapshot.refresh_from_db(fields=["momento_fin_detectado"])

        momento_fin = snapshot.momento_fin_detectado
        ventana, intervalo = _resolver_ventana(kick=kick, ahora=ahora, momento_fin=momento_fin)

        if forzar:
            ventana, intervalo = "forzar", 0
        elif intervalo is None:
            return "skip"
        elif not _toca_por_intervalo(partido, intervalo):
            return "skip"

        self.stdout.write(f"  → #{partido.numero_partido} fixture={fid} ventana={ventana} …")

        bloques: list[str] = []
        cabecera: dict[str, Any] | None = None
        eventos: dict[str, Any] | None = None
        lineups: dict[str, Any] | None = None
        stats: dict[str, Any] | None = None
        players: dict[str, Any] | None = None

        def _try(label: str, fn):
            try:
                data = fn()
                bloques.append(f"{label}:ok")
                return data
            except Exception as e:  # noqa: BLE001
                bloques.append(f"{label}:{e!s}")
                return None

        cabecera = _try(
            "cabecera",
            lambda: obtener_fixture_cabecera(
                fixture_id=fid, api_key=api_key, base_url=base_url
            ),
        )
        eventos = _try(
            "eventos",
            lambda: obtener_fixture_eventos(
                fixture_id=fid, api_key=api_key, base_url=base_url
            ),
        )
        lineups = _try(
            "alineaciones",
            lambda: obtener_fixture_alineaciones(
                fixture_id=fid, api_key=api_key, base_url=base_url
            ),
        )
        stats = _try(
            "estadisticas",
            lambda: obtener_fixture_estadisticas(
                fixture_id=fid, api_key=api_key, base_url=base_url
            ),
        )
        players = _try(
            "jugadores",
            lambda: obtener_fixture_jugadores(
                fixture_id=fid, api_key=api_key, base_url=base_url
            ),
        )

        estado_linea = "; ".join(bloques)
        status = _status_cabecera(cabecera)
        snapshot.refresh_from_db()
        nuevo_momento_fin = snapshot.momento_fin_detectado
        if status and status in _CODIGOS_FIN_PARTIDO and nuevo_momento_fin is None:
            nuevo_momento_fin = ahora

        with transaction.atomic():
            snap = PartidoSnapshotApiFootball.objects.select_for_update().get(pk=snapshot.pk)
            snap.fixture_id = fid
            if cabecera is not None:
                snap.payload_cabecera = cabecera
            if eventos is not None:
                snap.payload_eventos = eventos
            if lineups is not None:
                snap.payload_alineaciones = lineups
            if stats is not None:
                snap.payload_estadisticas = stats
            if players is not None:
                snap.payload_jugadores = players
            snap.estado_api = estado_linea[:2000]
            if nuevo_momento_fin is not None and snap.momento_fin_detectado is None:
                snap.momento_fin_detectado = nuevo_momento_fin
            snap.save()

            partido.api_football_ultima_sync = ahora
            if ventana == "final_6h":
                partido.api_football_sync_activa = False

            campos_cabecera = aplicar_payload_cabecera_a_partido(partido, cabecera)
            update_fields = ["api_football_ultima_sync"]
            if ventana == "final_6h":
                update_fields.append("api_football_sync_activa")
            update_fields.extend(campos_cabecera)
            partido.save(update_fields=list(dict.fromkeys(update_fields)))

        if ventana == "final_6h":
            self.stdout.write(self.style.SUCCESS(f"     cierre definitivo sync fixture {fid}"))
        return "sync"

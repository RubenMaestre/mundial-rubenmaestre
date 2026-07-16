"""
Asigna ``Partido.api_football_fixture_id`` buscando en GET /fixtures?date=…
por **día UTC y día calendario España** (``fechas_iso_candidatas_fixtures_api``) y los
``api_football_team_id`` de ambas selecciones.
"""

from __future__ import annotations

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from torneo.cabecera_partido import fechas_iso_candidatas_fixtures_api
from torneo.fixture_enlace_automatico import buscar_fixture_id_por_fechas
from torneo.models import Partido


class Command(BaseCommand):
    help = "Enlaza partidos sin fixture (o con --forzar) vía API-Football /fixtures?date= (UTC + España)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Solo muestra coincidencias; no guarda.",
        )
        parser.add_argument(
            "--numero",
            type=int,
            default=None,
            help="Solo el partido con este numero_partido.",
        )
        parser.add_argument(
            "--forzar",
            action="store_true",
            help="También reprocesa partidos que ya tienen api_football_fixture_id.",
        )
        parser.add_argument(
            "--sleep",
            type=float,
            default=0.35,
            help="Pausa en segundos tras cada petición nueva por fecha (rate limit).",
        )

    def handle(self, *args, **options):
        dry_run: bool = options["dry_run"]
        numero: int | None = options.get("numero")
        forzar: bool = options["forzar"]
        sleep_s: float = max(0.0, float(options["sleep"]))

        api_key = getattr(settings, "APIFOOTBALL_KEY", "") or ""
        if not api_key.strip():
            raise CommandError(
                "No hay clave API-Football. Define la variable de entorno APIFOOTBALL en el .env."
            )
        base_url = getattr(settings, "APIFOOTBALL_BASE_URL", "https://v3.football.api-sports.io")

        qs = (
            Partido.objects.filter(
                fecha_hora_espana__isnull=False,
                seleccion_local__api_football_team_id__isnull=False,
                seleccion_visitante__api_football_team_id__isnull=False,
            )
            .select_related("seleccion_local", "seleccion_visitante")
            .order_by("fecha_hora_espana", "numero_partido")
        )
        if not forzar:
            qs = qs.filter(api_football_fixture_id__isnull=True)
        if numero is not None:
            qs = qs.filter(numero_partido=numero)

        partidos = list(qs)
        if not partidos:
            self.stdout.write("No hay partidos candidatos.")
            return

        cache: dict[str, dict] = {}
        n_ok = 0
        n_fail = 0

        for p in partidos:
            fechas_txt = ", ".join(fechas_iso_candidatas_fixtures_api(p))
            try:
                fid = buscar_fixture_id_por_fechas(
                    p,
                    api_key=api_key.strip(),
                    base_url=base_url,
                    cache_por_fecha=cache,
                    sleep_después_fetch=sleep_s,
                )
            except Exception as e:  # noqa: BLE001
                self.stdout.write(
                    self.style.ERROR(f"  #{p.numero_partido} error API ({fechas_txt}): {e}")
                )
                n_fail += 1
                continue

            if fid is None:
                self.stdout.write(
                    self.style.WARNING(
                        f"  #{p.numero_partido} {p.seleccion_local.nombre} vs "
                        f"{p.seleccion_visitante.nombre} — sin fixture (fechas: {fechas_txt})"
                    )
                )
                n_fail += 1
                continue

            self.stdout.write(
                f"  #{p.numero_partido} → fixture_id={fid}"
                + (" (dry-run)" if dry_run else "")
                + f"  [{fechas_txt}]"
            )
            n_ok += 1
            if not dry_run:
                Partido.objects.filter(pk=p.pk).update(api_football_fixture_id=fid)

        fechas_consultadas = sorted(cache.keys())
        if fechas_consultadas:
            self.stdout.write(self.style.NOTICE(f"→ Fechas consultadas en API: {', '.join(fechas_consultadas)}"))

        self.stdout.write(
            self.style.NOTICE(f"Listo: {n_ok} enlazados/coincidentes, {n_fail} sin coincidencia.")
        )

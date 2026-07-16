"""
1) Mapea `api_football_team_id` de las 48 selecciones (si falta).
2) Importa plantillas `players/squads` para todas.

Respeta pausas entre llamadas (planes con rate limit bajo).
"""

from __future__ import annotations

from io import StringIO

from django.core import management
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Mapea team IDs API-Football e importa squads de las 48 selecciones."

    def add_arguments(self, parser):
        parser.add_argument(
            "--pausa-s",
            type=float,
            default=7.0,
            help="Pausa entre cada llamada a la API (mapeo + cada squads). Default 7s.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Propaga --dry-run solo a la importación de squads (el mapeo sigue leyendo API).",
        )
        parser.add_argument(
            "--solo-mapear",
            action="store_true",
            help="Solo ejecutar mapeo de team ids.",
        )
        parser.add_argument(
            "--solo-plantillas",
            action="store_true",
            help="Solo importar squads (requiere team ids ya guardados).",
        )
        parser.add_argument(
            "--forzar-mapeo",
            action="store_true",
            help="Pasa --forzar al comando de mapeo.",
        )

    def handle(self, *args, **options):
        pausa = max(0.0, float(options["pausa_s"]))
        dry_run: bool = options["dry_run"]
        solo_mapear: bool = options["solo_mapear"]
        solo_plantillas: bool = options["solo_plantillas"]
        forzar_mapeo: bool = options["forzar_mapeo"]

        if solo_mapear and solo_plantillas:
            raise CommandError("Elige solo uno de --solo-mapear / --solo-plantillas.")

        buf = StringIO()
        if not solo_plantillas:
            management.call_command(
                "mapear_team_ids_selecciones_api_football",
                pausa_s=pausa,
                *(("--forzar",) if forzar_mapeo else ()),
                stdout=buf,
                stderr=self.stderr,
            )
            self.stdout.write(buf.getvalue())

        if not solo_mapear:
            management.call_command(
                "importar_plantillas_api_football",
                "--todas",
                pausa_s=pausa,
                *(("--dry-run",) if dry_run else ()),
                stdout=self.stdout,
                stderr=self.stderr,
            )

        self.stdout.write(self.style.SUCCESS("Flujo Mundial 48 selecciones completado."))

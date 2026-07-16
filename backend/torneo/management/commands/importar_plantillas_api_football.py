"""
Importa plantillas desde API-Football (GET players/squads) hacia el modelo Jugador.

Requiere `APIFOOTBALL` en `.env` y `Seleccion.api_football_team_id` rellenado (o JSON de carga).
"""

from __future__ import annotations

import time

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from torneo.api_football import obtener_plantilla_squads
from torneo.models import Jugador, Seleccion


class Command(BaseCommand):
    help = "Importa jugadores desde API-Football /players/squads por selección."

    def add_arguments(self, parser):
        parser.add_argument(
            "--slug",
            type=str,
            default="",
            help="Slug de una selección concreta (ej. espana).",
        )
        parser.add_argument(
            "--todas",
            action="store_true",
            help="Procesar todas las selecciones que tengan api_football_team_id.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Llamar a la API y mostrar recuento sin escribir en BD.",
        )
        parser.add_argument(
            "--pausa-s",
            type=float,
            default=0.35,
            help="Pausa entre peticiones si usas --todas (segundos).",
        )

    def handle(self, *args, **options):
        slug = (options.get("slug") or "").strip()
        todas: bool = options["todas"]
        dry_run: bool = options["dry_run"]
        pausa: float = max(0.0, float(options["pausa_s"]))

        api_key = getattr(settings, "APIFOOTBALL_KEY", "") or ""
        if not api_key.strip():
            raise CommandError(
                "No hay clave API-Football. Define la variable de entorno APIFOOTBALL en el .env."
            )
        base_url = getattr(settings, "APIFOOTBALL_BASE_URL", "https://v3.football.api-sports.io")

        if todas and slug:
            raise CommandError("Usa solo uno: --slug o --todas.")
        if not todas and not slug:
            raise CommandError("Indica --slug mi-seleccion o bien --todas.")

        if slug:
            qs = Seleccion.objects.filter(slug=slug)
        else:
            qs = Seleccion.objects.exclude(api_football_team_id__isnull=True)

        selecciones = list(qs.order_by("nombre"))
        if not selecciones:
            raise CommandError("No hay selecciones que coincidan con el criterio.")

        total_jug = 0
        for i, sel in enumerate(selecciones):
            tid = sel.api_football_team_id
            if tid is None:
                self.stdout.write(self.style.WARNING(f"  [omitir] {sel.slug}: sin api_football_team_id"))
                continue

            self.stdout.write(f"  → {sel.nombre} (team={tid}) …")
            try:
                plantilla = obtener_plantilla_squads(
                    team_id=tid,
                    api_key=api_key,
                    base_url=base_url,
                )
            except (RuntimeError, ValueError) as e:
                raise CommandError(str(e)) from e

            total_jug += len(plantilla)
            if dry_run:
                self.stdout.write(f"     dry-run: {len(plantilla)} jugadores en API")
            else:
                with transaction.atomic():
                    for dto in plantilla:
                        Jugador.objects.update_or_create(
                            api_football_id=dto.api_football_id,
                            defaults={
                                "seleccion": sel,
                                "nombre": dto.nombre,
                                "edad": dto.edad,
                                "dorsal": dto.dorsal,
                                "posicion": dto.posicion,
                                "foto_url": dto.foto_url,
                                "activo": True,
                            },
                        )
                self.stdout.write(self.style.SUCCESS(f"     guardados/actualizados: {len(plantilla)}"))

            if todas and pausa and i < len(selecciones) - 1:
                time.sleep(pausa)

        if dry_run:
            self.stdout.write(self.style.WARNING("Modo dry-run: no se ha escrito en la base de datos."))
        self.stdout.write(self.style.SUCCESS(f"Hecho. Jugadores vistos en API (suma): {total_jug}"))

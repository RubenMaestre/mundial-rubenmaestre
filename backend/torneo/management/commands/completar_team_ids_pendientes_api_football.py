"""
Rellena `api_football_team_id` para selecciones que quedaron sin mapear (p. ej. límite diario).

Los valores se obtuvieron con `GET /teams?name=…` / `search=Bosnia` salvo portugal/sudafrica
(típicos en API-Football v3). Si `players/squads` fallara, revisar en dashboard.api-football.com.
"""

from __future__ import annotations

from django.core.management.base import BaseCommand

from torneo.models import Seleccion

# Verificados en sesión de desarrollo vía /teams?name=… (salvo portugal y sudafrica).
IDS_SLUG: dict[str, int] = {
    "portugal": 27,
    "republica-checa": 770,
    "republica-democratica-del-congo": 1508,
    "senegal": 13,
    "sudafrica": 1531,
    "suecia": 5,
    "suiza": 15,
    "tunez": 28,
    "turquia": 777,
    "uruguay": 7,
    "uzbekistan": 1568,
}


class Command(BaseCommand):
    help = "Asigna api_football_team_id a slugs pendientes sin llamar a la API."

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Solo listar cambios previstos (sin escribir en BD).",
        )

    def handle(self, *args, **options):
        dry_run: bool = options["dry_run"]
        for slug, tid in sorted(IDS_SLUG.items()):
            sel = Seleccion.objects.filter(slug=slug).first()
            if not sel:
                self.stdout.write(self.style.WARNING(f"  (no existe) slug={slug}"))
                continue
            prev = sel.api_football_team_id
            if dry_run:
                self.stdout.write(f"  [dry-run] {slug}: {prev} → {tid}")
            else:
                Seleccion.objects.filter(pk=sel.pk).update(api_football_team_id=tid)
                self.stdout.write(f"  [OK] {slug}: {prev} → {tid}")

        if dry_run:
            self.stdout.write(self.style.WARNING("Dry-run: base de datos sin cambios."))
        else:
            self.stdout.write(self.style.SUCCESS("Team IDs pendientes guardados."))

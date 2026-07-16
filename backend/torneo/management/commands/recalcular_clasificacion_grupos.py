"""Recalcula todas las tablas de clasificación de grupos (FIFA 2026)."""

from django.core.management.base import BaseCommand

from torneo.clasificacion_grupo_fifa import recalcular_todos_los_grupos


class Command(BaseCommand):
    help = "Recalcula ClasificacionGrupo para todos los grupos (partidos finalizados, criterios FIFA)."

    def handle(self, *args, **options):
        n = recalcular_todos_los_grupos()
        self.stdout.write(self.style.SUCCESS(f"Grupos recalculados: {n}"))

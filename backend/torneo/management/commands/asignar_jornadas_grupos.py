"""Asigna jornada 1–3 a los partidos de fase de grupos (por grupo y orden cronológico)."""

from django.core.management.base import BaseCommand

from torneo.jornadas_grupos import asignar_jornadas_fase_grupos


class Command(BaseCommand):
    help = "Recalcula jornada (1–3) para cada partido de fase de grupos según fecha dentro del grupo."

    def handle(self, *args, **options):
        n = asignar_jornadas_fase_grupos()
        self.stdout.write(self.style.SUCCESS(f"Partidos actualizados: {n}"))

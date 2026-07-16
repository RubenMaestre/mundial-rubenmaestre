"""
Rellena o actualiza ``EsquemaCruceDieciseisavos`` para los partidos 73–88
desde ``torneo.dieciseisavos_esquema.DIECISEISAVOS_SLOTS`` (calendario FIFA R32).

Uso: ``python manage.py semilla_esquema_dieciseisavos``
"""

from __future__ import annotations

from django.core.management.base import BaseCommand

from torneo.dieciseisavos_esquema import DIECISEISAVOS_SLOTS
from torneo.models import EsquemaCruceDieciseisavos, Partido


class Command(BaseCommand):
    help = "Semilla el esquema FIFA de dieciseisavos (M73–M88) en la base de datos."

    def handle(self, *args, **options):
        creados = 0
        actualizados = 0
        omitidos = 0
        for n, (slot_local, slot_visitante, texto) in DIECISEISAVOS_SLOTS.items():
            try:
                partido = Partido.objects.get(numero_partido=n)
            except Partido.DoesNotExist:
                self.stdout.write(
                    self.style.WARNING(f"No existe el partido #{n}; se omite.")
                )
                omitidos += 1
                continue
            _obj, created = EsquemaCruceDieciseisavos.objects.update_or_create(
                partido=partido,
                defaults={
                    "slot_local": slot_local,
                    "slot_visitante": slot_visitante,
                    "texto_calendario": texto,
                },
            )
            if created:
                creados += 1
            else:
                actualizados += 1
        self.stdout.write(
            self.style.SUCCESS(
                f"Esquema dieciseisavos: {creados} creados, {actualizados} actualizados, "
                f"{omitidos} omitidos (partido inexistente)."
            )
        )

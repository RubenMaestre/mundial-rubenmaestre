"""
Rellena ``EsquemaCruceEliminatoria`` para partidos 89–104 desde
``torneo.eliminatorias_esquema.ELIMINATORIA_POST_R32_SLOTS``.

Uso: ``python manage.py semilla_esquema_eliminatoria_post_r32``
"""

from __future__ import annotations

from django.core.management.base import BaseCommand

from torneo.eliminatorias_esquema import ELIMINATORIA_POST_R32_SLOTS
from torneo.models import EsquemaCruceEliminatoria, Partido


class Command(BaseCommand):
    help = "Semilla el esquema FIFA de octavos en adelante (M89–M104)."

    def handle(self, *args, **options):
        creados = 0
        actualizados = 0
        omitidos = 0
        for n, (slot_local, slot_visitante, texto) in ELIMINATORIA_POST_R32_SLOTS.items():
            try:
                partido = Partido.objects.get(numero_partido=n)
            except Partido.DoesNotExist:
                self.stdout.write(
                    self.style.WARNING(f"No existe el partido #{n}; se omite.")
                )
                omitidos += 1
                continue
            _obj, created = EsquemaCruceEliminatoria.objects.update_or_create(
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
                f"Esquema eliminatoria M89–M104: {creados} creados, {actualizados} actualizados, "
                f"{omitidos} omitidos."
            )
        )

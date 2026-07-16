"""
Fase 0 eliminatorias: equipos reales en M73–M88, resultado M73, propagación a octavos+ y API-Football.

Uso típico (torneo en curso, grupos cerrados):

  python manage.py progresar_dieciseisavos
  python manage.py progresar_dieciseisavos --dry-run
"""

from __future__ import annotations

from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError

from torneo.progresar_eliminatorias import (
    asignar_dieciseisavos,
    marcar_m73_finalizado,
    propagar_eliminatoria_post_r32,
)


class Command(BaseCommand):
    help = (
        "Asigna equipos a dieciseisavos (M73–M88), marca M73 finalizado, "
        "propaga ganadores a M89+ y opcionalmente enlaza/sincroniza API-Football."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Solo muestra cambios; no escribe en BD ni llama a la API.",
        )
        parser.add_argument(
            "--skip-m73",
            action="store_true",
            help="No marcar M73 como finalizado (0-1).",
        )
        parser.add_argument(
            "--skip-propagar",
            action="store_true",
            help="No actualizar M89–M104 con ganadores Wn/Ln.",
        )
        parser.add_argument(
            "--skip-enlace",
            action="store_true",
            help="No intentar enlazar fixtures API-Football.",
        )
        parser.add_argument(
            "--skip-sync",
            action="store_true",
            help="No sincronizar snapshots API-Football.",
        )
        parser.add_argument(
            "--solo-enlace-numero",
            type=int,
            default=None,
            help="Solo enlazar este numero_partido (p. ej. 73). Por defecto todos los R32.",
        )

    def handle(self, *args, **options):
        dry_run: bool = options["dry_run"]

        self.stdout.write(self.style.MIGRATE_HEADING("1/4 — Asignar dieciseisavos M73–M88"))
        try:
            asignaciones = asignar_dieciseisavos(dry_run=dry_run)
        except ValueError as e:
            raise CommandError(str(e)) from e

        for a in asignaciones:
            tag = "actualizado" if a.actualizado else "sin cambio"
            self.stdout.write(
                f"  M{a.numero_partido}: {a.local_slug} vs {a.visitante_slug} ({tag})"
            )
        self.stdout.write(self.style.SUCCESS(f"→ {len(asignaciones)} partidos R32 procesados."))

        if not options["skip_m73"]:
            self.stdout.write(self.style.MIGRATE_HEADING("2/4 — Resultado M73 (Sudáfrica 0–1 Canadá)"))
            cambio = marcar_m73_finalizado(dry_run=dry_run)
            if cambio or dry_run:
                self.stdout.write(
                    self.style.SUCCESS("  M73 marcado finalizado 0–1" + (" (dry-run)" if dry_run else ""))
                )
            else:
                self.stdout.write("  M73 ya estaba finalizado 0–1.")

        if not options["skip_propagar"]:
            self.stdout.write(self.style.MIGRATE_HEADING("3/4 — Propagar ganadores a M89–M104"))
            propagados = propagar_eliminatoria_post_r32(dry_run=dry_run)
            for p in propagados:
                if p.actualizado or p.local_slug != "clasificado-pendiente":
                    self.stdout.write(
                        f"  M{p.numero_partido}: {p.local_slug} vs {p.visitante_slug}"
                        + (" (actualizado)" if p.actualizado else "")
                    )
            self.stdout.write(self.style.SUCCESS("→ Propagación completada."))

        if dry_run:
            self.stdout.write(self.style.WARNING("Dry-run: no se ejecuta enlace ni sync API."))
            return

        if options["skip_enlace"] and options["skip_sync"]:
            return

        numero_enlace = options.get("solo_enlace_numero")
        numeros_enlace = (
            [numero_enlace]
            if numero_enlace is not None
            else list(range(73, 89))
        )

        if not options["skip_enlace"]:
            self.stdout.write(self.style.MIGRATE_HEADING("4a — Enlazar fixtures API-Football"))
            for n in numeros_enlace:
                try:
                    call_command(
                        "enlazar_fixtures_api_football",
                        numero=n,
                        verbosity=1,
                    )
                except CommandError as e:
                    self.stdout.write(self.style.WARNING(f"  M{n} enlace omitido: {e}"))

        if not options["skip_sync"]:
            self.stdout.write(self.style.MIGRATE_HEADING("4b — Sincronizar snapshots API-Football"))
            sync_nums = [73] if numero_enlace is None else numeros_enlace
            for n in sync_nums:
                try:
                    call_command(
                        "sincronizar_partidos_api_football",
                        numero=n,
                        forzar=True,
                        verbosity=1,
                    )
                except CommandError as e:
                    self.stdout.write(self.style.WARNING(f"  M{n} sync omitido: {e}"))

        self.stdout.write(self.style.SUCCESS("Fase 0 completada."))

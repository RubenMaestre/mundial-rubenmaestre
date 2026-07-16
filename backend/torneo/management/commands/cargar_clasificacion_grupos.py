"""
Crea las 48 filas de ClasificacionGrupo (estadísticas en cero) si no existen.
Requiere que `cargar_selecciones` haya dejado las 48 selecciones en sus grupos.
"""

from __future__ import annotations

from django.core.management.base import BaseCommand, CommandError

from torneo.clasificacion_inicial import asegurar_clasificacion_grupos_inicial


class Command(BaseCommand):
    help = (
        "Semilla de clasificación por grupo: 12×4 filas con PJ/PG/PE/PP/GF/GC/DG/PTS "
        "en cero (solo crea las que falten)."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Validar grupos/selecciones sin escribir en la base de datos",
        )

    def handle(self, *args, **options):
        dry_run: bool = options["dry_run"]

        if dry_run:
            from torneo.models import Grupo, Seleccion

            grupos_ok = 0
            for grupo in Grupo.objects.order_by("orden", "slug"):
                n = Seleccion.objects.filter(grupo=grupo, clasificada=True).count()
                if n == 0:
                    continue
                if n != 4:
                    raise CommandError(
                        f"Grupo «{grupo.nombre}»: {n} selecciones (se esperaban 4)"
                    )
                grupos_ok += 1
                self.stdout.write(f"  [ok] {grupo.slug}: 4 selecciones")
            self.stdout.write(
                self.style.SUCCESS(
                    f"Dry-run: {grupos_ok} grupos con 4 equipos; sin cambios en BD."
                )
            )
            return

        try:
            res = asegurar_clasificacion_grupos_inicial()
        except ValueError as e:
            raise CommandError(str(e)) from e

        self.stdout.write(
            self.style.SUCCESS(
                f"Clasificación: {res['grupos_procesados']} grupos | "
                f"{res['creadas']} filas nuevas | "
                f"{res['existentes']} ya existían (no modificadas)"
            )
        )

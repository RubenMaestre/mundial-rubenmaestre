"""
Carga grupos y selecciones desde torneo/management/selecciones/mundial2026.json
"""

from __future__ import annotations

import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from torneo.clasificacion_inicial import asegurar_clasificacion_grupos_inicial
from torneo.models import Grupo, Seleccion

JSON_DEFAULT = (
    Path(__file__).resolve().parent.parent / "selecciones" / "mundial2026.json"
)

CAMPOS_SELECCION = (
    "nombre",
    "slug",
    "nombre_oficial",
    "codigo_fifa",
    "codigo_iso",
    "confederacion",
    "continente",
    "bandera",
    "posicion_ranking_fifa",
    "entrenador",
    "clasificada",
    "pais_anfitrion",
    "color_primario",
    "color_secundario",
    "descripcion",
    "historial_mundialista",
)
# Opcional en JSON; no usar "" como default (entero o None).


class Command(BaseCommand):
    help = "Importa grupos (A–L) y las 48 selecciones del Mundial 2026 desde JSON."

    def add_arguments(self, parser):
        parser.add_argument(
            "--archivo",
            type=Path,
            default=JSON_DEFAULT,
            help=f"Ruta al JSON (default: {JSON_DEFAULT.name})",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Simular sin escribir en la base de datos",
        )

    def handle(self, *args, **options):
        archivo: Path = options["archivo"]
        dry_run: bool = options["dry_run"]

        if not archivo.is_file():
            raise CommandError(f"No existe el archivo: {archivo}")

        with archivo.open(encoding="utf-8") as f:
            datos = json.load(f)

        grupos_data = datos.get("grupos") or []
        selecciones_data = datos.get("selecciones") or []

        if len(grupos_data) != 12:
            raise CommandError(f"Se esperaban 12 grupos, hay {len(grupos_data)}")
        if len(selecciones_data) != 48:
            raise CommandError(
                f"Se esperaban 48 selecciones, hay {len(selecciones_data)}"
            )

        self.stdout.write(f"Archivo: {archivo}")
        if dry_run:
            self.stdout.write(self.style.WARNING("Modo dry-run (sin cambios en BD)"))

        slugs_grupo = {g["slug"] for g in grupos_data}

        with transaction.atomic():
            if dry_run:
                self._simular_grupos(grupos_data)
                creadas, actualizadas = self._simular_selecciones(
                    selecciones_data, slugs_grupo
                )
            else:
                grupos_por_slug = self._cargar_grupos(grupos_data)
                creadas, actualizadas = self._cargar_selecciones(
                    selecciones_data, grupos_por_slug
                )

        self.stdout.write(
            self.style.SUCCESS(
                f"Grupos: {len(grupos_data)} | Selecciones: "
                f"{creadas} creadas, {actualizadas} actualizadas"
            )
        )

        if not dry_run:
            try:
                cla = asegurar_clasificacion_grupos_inicial()
            except ValueError as e:
                raise CommandError(str(e)) from e
            self.stdout.write(
                self.style.SUCCESS(
                    f"Clasificación inicial: {cla['grupos_procesados']} grupos | "
                    f"{cla['creadas']} filas nuevas | "
                    f"{cla['existentes']} ya existían"
                )
            )

    def _simular_grupos(self, grupos_data: list) -> None:
        for item in grupos_data:
            existe = Grupo.objects.filter(slug=item["slug"]).exists()
            marca = "~" if existe else "+"
            self.stdout.write(f"  [{marca} grupo] {item['slug']}")

    def _cargar_grupos(self, grupos_data: list) -> dict[str, Grupo]:
        por_slug: dict[str, Grupo] = {}
        for item in grupos_data:
            slug = item["slug"]
            defaults = {
                "nombre": item["nombre"],
                "orden": item.get("orden", 1),
            }
            grupo, created = Grupo.objects.update_or_create(
                slug=slug,
                defaults=defaults,
            )
            por_slug[slug] = grupo
            accion = "creado" if created else "actualizado"
            self.stdout.write(f"  [grupo] {slug} — {accion}")
        return por_slug

    def _simular_selecciones(
        self,
        selecciones_data: list,
        slugs_grupo: set[str],
    ) -> tuple[int, int]:
        creadas = 0
        actualizadas = 0
        for item in selecciones_data:
            grupo_slug = item.get("grupo_slug")
            if grupo_slug and grupo_slug not in slugs_grupo:
                raise CommandError(
                    f"Grupo desconocido '{grupo_slug}' para {item['nombre']}"
                )
            if Seleccion.objects.filter(slug=item["slug"]).exists():
                actualizadas += 1
                marca = "~"
            else:
                creadas += 1
                marca = "+"
            self.stdout.write(
                f"  [{marca} sel] {item['nombre']} → {grupo_slug or 'sin grupo'}"
            )
        return creadas, actualizadas

    def _cargar_selecciones(
        self,
        selecciones_data: list,
        grupos_por_slug: dict[str, Grupo],
    ) -> tuple[int, int]:
        creadas = 0
        actualizadas = 0

        for item in selecciones_data:
            slug = item["slug"]
            grupo_slug = item.get("grupo_slug")
            grupo = grupos_por_slug.get(grupo_slug) if grupo_slug else None
            if grupo_slug and grupo is None:
                raise CommandError(
                    f"Grupo desconocido '{grupo_slug}' para {item['nombre']}"
                )

            defaults = {campo: item.get(campo, "") for campo in CAMPOS_SELECCION}
            defaults.pop("slug", None)
            defaults["grupo"] = grupo
            defaults["api_football_team_id"] = item.get("api_football_team_id")

            for campo in (
                "nombre_oficial",
                "entrenador",
                "descripcion",
                "historial_mundialista",
            ):
                if defaults.get(campo) is None:
                    defaults[campo] = ""

            _, created = Seleccion.objects.update_or_create(
                slug=slug,
                defaults=defaults,
            )
            if created:
                creadas += 1
                self.stdout.write(self.style.SUCCESS(f"  + {item['nombre']}"))
            else:
                actualizadas += 1
                self.stdout.write(f"  ~ {item['nombre']}")

        return creadas, actualizadas

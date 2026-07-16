"""
Importa sedes y estadios del Mundial 2026 desde JSON generados por OpenAI.

Requisitos:
  - Países anfitriones US, MX, CA (se crean si no existen)
  - backend/torneo/management/estadios/sedes/*.json
  - backend/torneo/management/estadios/estadios/*.json

Uso:
  python manage.py cargar_sedes
  python manage.py cargar_sedes --dry-run
"""

from __future__ import annotations

import json
from decimal import Decimal
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from torneo.models import Estadio, Pais, Sede

DIR_ESTADIOS = Path(__file__).resolve().parent.parent / "estadios"
SEDES_DIR = DIR_ESTADIOS / "sedes"
ESTADIOS_DIR = DIR_ESTADIOS / "estadios"

PAISES_ANFITRIONES = (
    {
        "nombre": "Estados Unidos",
        "slug": "estados-unidos",
        "codigo_iso": "US",
        "zona_horaria_principal": "America/New_York",
    },
    {
        "nombre": "México",
        "slug": "mexico",
        "codigo_iso": "MX",
        "zona_horaria_principal": "America/Mexico_City",
    },
    {
        "nombre": "Canadá",
        "slug": "canada",
        "codigo_iso": "CA",
        "zona_horaria_principal": "America/Toronto",
    },
)

CAMPOS_SEDE = (
    "nombre",
    "slug",
    "ciudad_principal",
    "ciudad_estadio",
    "region_estado",
    "codigo_pais",
    "latitud",
    "longitud",
    "zona_horaria",
    "descripcion",
    "contexto_mundialista",
    "clima_general",
    "imagen_principal",
    "activa",
)

CAMPOS_ESTADIO = (
    "nombre",
    "slug",
    "nombre_fifa",
    "ciudad",
    "direccion",
    "capacidad",
    "latitud",
    "longitud",
    "anio_inauguracion",
    "superficie",
    "equipo_local",
    "imagen_principal",
    "descripcion",
    "curiosidades",
    "es_sede_inaugural",
    "es_sede_final",
    "fase_maxima",
    "activo",
)


def _decimal(val) -> Decimal | None:
    if val is None or val == "":
        return None
    return Decimal(str(val))


def _payload_desde_json(data: dict, campos: tuple[str, ...]) -> dict:
    out = {c: data.get(c) for c in campos}
    for k in ("descripcion", "contexto_mundialista", "clima_general", "curiosidades"):
        if k in out and out[k] is None:
            out[k] = ""
    for k in ("ciudad_principal", "ciudad_estadio", "region_estado", "ciudad", "direccion"):
        if k in out and out[k] is None:
            out[k] = ""
    if "imagen_principal" in out and out["imagen_principal"] is None:
        out["imagen_principal"] = ""
    return out


class Command(BaseCommand):
    help = "Importa 16 sedes y 16 estadios del Mundial 2026 desde JSON."

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Simular sin escribir en la base de datos",
        )

    def handle(self, *args, **options):
        dry_run: bool = options["dry_run"]

        if not SEDES_DIR.is_dir() or not ESTADIOS_DIR.is_dir():
            raise CommandError(
                f"Faltan carpetas {SEDES_DIR} o {ESTADIOS_DIR}. "
                "Ejecuta rellenar_con_openai.py y publicar_imagenes_estadios.py antes."
            )

        sedes_data = self._leer_jsons(SEDES_DIR)
        estadios_data = self._leer_jsons(ESTADIOS_DIR)

        if len(sedes_data) != 16:
            raise CommandError(f"Se esperaban 16 sedes, hay {len(sedes_data)}")
        if len(estadios_data) != 16:
            raise CommandError(f"Se esperaban 16 estadios, hay {len(estadios_data)}")

        slugs_sede = {s["slug"] for s in sedes_data}
        for est in estadios_data:
            sede_slug = est.get("sede_slug")
            if sede_slug not in slugs_sede:
                raise CommandError(
                    f"Estadio {est['slug']}: sede_slug desconocido '{sede_slug}'"
                )

        self.stdout.write(f"Sedes: {len(sedes_data)} | Estadios: {len(estadios_data)}")
        if dry_run:
            self.stdout.write(self.style.WARNING("Modo dry-run"))

        with transaction.atomic():
            if dry_run:
                self._simular(sedes_data, estadios_data)
            else:
                paises = self._asegurar_paises()
                sedes_map = self._cargar_sedes(sedes_data, paises)
                self._cargar_estadios(estadios_data, sedes_map)

        self.stdout.write(self.style.SUCCESS("Importación de sedes y estadios completada."))

    def _leer_jsons(self, carpeta: Path) -> list[dict]:
        items = []
        for path in sorted(carpeta.glob("*.json")):
            with path.open(encoding="utf-8") as f:
                data = json.load(f)
            items.append(data)
        return items

    def _simular(self, sedes_data: list, estadios_data: list) -> None:
        for s in sedes_data:
            ex = Sede.objects.filter(slug=s["slug"]).exists()
            self.stdout.write(f"  [{'~' if ex else '+'} sede] {s['nombre']}")
        for e in estadios_data:
            ex = Estadio.objects.filter(slug=e["slug"]).exists()
            self.stdout.write(
                f"  [{'~' if ex else '+'} estadio] {e['nombre']} → {e['sede_slug']}"
            )

    def _asegurar_paises(self) -> dict[str, Pais]:
        por_iso: dict[str, Pais] = {}
        for item in PAISES_ANFITRIONES:
            iso = item["codigo_iso"]
            defaults = {
                "nombre": item["nombre"],
                "slug": item["slug"],
                "zona_horaria_principal": item.get("zona_horaria_principal", ""),
            }
            pais, created = Pais.objects.update_or_create(
                codigo_iso=iso,
                defaults=defaults,
            )
            por_iso[iso] = pais
            accion = "creado" if created else "actualizado"
            self.stdout.write(f"  [país] {iso} — {accion}")
        return por_iso

    def _cargar_sedes(
        self,
        sedes_data: list,
        paises: dict[str, Pais],
    ) -> dict[str, Sede]:
        por_slug: dict[str, Sede] = {}
        for item in sedes_data:
            slug = item["slug"]
            iso = (item.get("codigo_pais") or "US").upper()
            pais = paises.get(iso)
            if not pais:
                raise CommandError(f"Sede {slug}: código país desconocido {iso}")

            defaults = _payload_desde_json(item, CAMPOS_SEDE)
            defaults.pop("slug", None)
            defaults["pais"] = pais
            defaults["latitud"] = _decimal(defaults.get("latitud"))
            defaults["longitud"] = _decimal(defaults.get("longitud"))

            sede, created = Sede.objects.update_or_create(slug=slug, defaults=defaults)
            por_slug[slug] = sede
            accion = "creada" if created else "actualizada"
            self.stdout.write(self.style.SUCCESS(f"  [sede] {sede.nombre} — {accion}"))

        return por_slug

    def _cargar_estadios(
        self,
        estadios_data: list,
        sedes_map: dict[str, Sede],
    ) -> None:
        for item in estadios_data:
            slug = item["slug"]
            sede_slug = item["sede_slug"]
            sede = sedes_map.get(sede_slug)
            if not sede:
                raise CommandError(f"Estadio {slug}: sede '{sede_slug}' no cargada")

            defaults = _payload_desde_json(item, CAMPOS_ESTADIO)
            defaults.pop("slug", None)
            defaults["sede"] = sede
            defaults["latitud"] = _decimal(defaults.get("latitud"))
            defaults["longitud"] = _decimal(defaults.get("longitud"))

            estadio, created = Estadio.objects.update_or_create(
                slug=slug,
                defaults=defaults,
            )
            accion = "creado" if created else "actualizado"
            self.stdout.write(
                self.style.SUCCESS(f"  [estadio] {estadio.nombre} — {accion}")
            )

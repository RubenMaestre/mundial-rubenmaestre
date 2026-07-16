"""
Asigna `Seleccion.api_football_team_id` para las 48 selecciones usando GET /teams.

Pensado para planes con rate limit bajo (p. ej. ~10 req/min): usa pausa entre llamadas.
"""

from __future__ import annotations

import time

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from torneo.api_football import id_equipo_nacional_por_busqueda, id_equipo_nacional_por_nombre_api
from torneo.api_football_selecciones import (
    CODIGO_FIFA_BOSNIA,
    SLUG_A_NOMBRE_EQUIPO_API,
    SLUG_BOSNIA,
)
from torneo.models import Seleccion


class Command(BaseCommand):
    help = "Resuelve y guarda api_football_team_id para cada selección (API /teams)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--pausa-s",
            type=float,
            default=7.0,
            help="Segundos entre peticiones a la API (default 7, ~10/min).",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Solo mostrar ids resueltos, sin guardar en BD.",
        )
        parser.add_argument(
            "--forzar",
            action="store_true",
            help="Volver a consultar la API aunque ya exista api_football_team_id.",
        )

    def handle(self, *args, **options):
        pausa = max(0.0, float(options["pausa_s"]))
        dry_run: bool = options["dry_run"]
        forzar: bool = options["forzar"]

        api_key = (getattr(settings, "APIFOOTBALL_KEY", None) or "").strip()
        if not api_key:
            raise CommandError("Define APIFOOTBALL en el .env.")
        base_url = getattr(settings, "APIFOOTBALL_BASE_URL", "https://v3.football.api-sports.io")

        selecciones = list(
            Seleccion.objects.filter(clasificada=True).exclude(slug__startswith="grupo-").order_by("slug")
        )
        if len(selecciones) != 48:
            self.stdout.write(
                self.style.WARNING(
                    f"Aviso: se esperaban 48 selecciones clasificadas, hay {len(selecciones)}."
                )
            )

        esperados = set(SLUG_A_NOMBRE_EQUIPO_API) | {SLUG_BOSNIA}
        actuales = {s.slug for s in selecciones}
        faltan_map = esperados - actuales
        if faltan_map:
            raise CommandError(f"Faltan slugs en la BD respecto al mapa API: {sorted(faltan_map)}")
        sobran = actuales - esperados
        if sobran:
            raise CommandError(f"Hay slugs en BD sin entrada en api_football_selecciones: {sorted(sobran)}")

        primera = True
        for sel in selecciones:
            if not forzar and sel.api_football_team_id is not None:
                self.stdout.write(f"  [saltar] {sel.slug} ya tiene team_id={sel.api_football_team_id}")
                continue

            if not primera and pausa:
                time.sleep(pausa)
            primera = False

            cf = (sel.codigo_fifa or "").strip() or None
            if sel.slug == SLUG_BOSNIA:
                tid = id_equipo_nacional_por_busqueda(
                    texto="Bosnia",
                    codigo_fifa=CODIGO_FIFA_BOSNIA,
                    api_key=api_key,
                    base_url=base_url,
                )
            else:
                nombre_api = SLUG_A_NOMBRE_EQUIPO_API.get(sel.slug)
                if not nombre_api:
                    raise CommandError(f"Sin nombre API para slug {sel.slug}")
                tid = id_equipo_nacional_por_nombre_api(
                    nombre_equipo=nombre_api,
                    codigo_fifa=cf,
                    api_key=api_key,
                    base_url=base_url,
                )

            if tid is None:
                raise CommandError(f"No se pudo resolver team_id para {sel.slug} ({sel.nombre}).")

            self.stdout.write(f"  {sel.slug} → {tid}")
            if not dry_run:
                Seleccion.objects.filter(pk=sel.pk).update(api_football_team_id=tid)

        if dry_run:
            self.stdout.write(self.style.WARNING("Dry-run: no se guardó nada en la base de datos."))
        else:
            self.stdout.write(self.style.SUCCESS("Team IDs actualizados."))

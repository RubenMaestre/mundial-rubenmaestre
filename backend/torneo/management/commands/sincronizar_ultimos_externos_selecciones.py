"""Rellena caché de últimos partidos externos (API-Football) para selecciones."""

from __future__ import annotations

import time
from datetime import timedelta
from typing import Any

from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils import timezone

from torneo.api_football import (
    normalizar_ultimos_fixtures_respuesta,
    obtener_ultimos_fixtures_equipo,
)
from torneo.models import Seleccion, SeleccionUltimosExternosCache

CACHE_TTL = timedelta(hours=6)


class Command(BaseCommand):
    help = (
        "GET /fixtures?team=&last= por selección clasificada con api_football_team_id; "
        "guarda en SeleccionUltimosExternosCache."
    )

    def add_arguments(self, parser) -> None:
        parser.add_argument(
            "--slug",
            type=str,
            default="",
            help="Solo esta selección (slug).",
        )
        parser.add_argument(
            "--pausa",
            type=float,
            default=0.35,
            help="Segundos entre llamadas API (rate limit). Por defecto 0.35.",
        )
        parser.add_argument(
            "--forzar",
            action="store_true",
            help="Ignora caché reciente: vuelve a llamar a la API y sobrescribe.",
        )

    def handle(self, *args: Any, **options: Any) -> None:
        slug = (options.get("slug") or "").strip()
        pausa = max(0.0, float(options.get("pausa") or 0))
        forzar = bool(options.get("forzar"))

        api_key = (getattr(settings, "APIFOOTBALL_KEY", None) or "").strip()
        if not api_key:
            self.stderr.write(self.style.ERROR("Falta APIFOOTBALL_KEY en settings/.env"))
            return

        qs = Seleccion.objects.filter(clasificada=True, api_football_team_id__isnull=False)
        if slug:
            qs = qs.filter(slug=slug)

        total = qs.count()
        if not total:
            self.stdout.write("No hay selecciones que cumplan criterios.")
            return

        self.stdout.write(f"Selecciones a procesar: {total}")
        ok = 0
        err = 0

        for sel in qs.order_by("slug"):
            if not forzar:
                row = SeleccionUltimosExternosCache.objects.filter(seleccion=sel).first()
                if row and row.items:
                    if row.actualizado_en and timezone.now() - row.actualizado_en < CACHE_TTL:
                        self.stdout.write(f"  [skip] {sel.slug} (caché reciente)")
                        ok += 1
                        continue

            try:
                raw = obtener_ultimos_fixtures_equipo(
                    team_id=int(sel.api_football_team_id or 0),
                    last=24,
                    api_key=api_key,
                )
                items = normalizar_ultimos_fixtures_respuesta(
                    raw, int(sel.api_football_team_id or 0), max_items=5
                )
                SeleccionUltimosExternosCache.objects.update_or_create(
                    seleccion=sel,
                    defaults={"items": items},
                )
                self.stdout.write(
                    self.style.SUCCESS(f"  [ok] {sel.slug} — {len(items)} partido(s)")
                )
                ok += 1
            except Exception as e:
                self.stderr.write(f"  [err] {sel.slug}: {e}")
                err += 1

            if pausa > 0:
                time.sleep(pausa)

        self.stdout.write(self.style.NOTICE(f"Fin: ok={ok}, errores={err}"))

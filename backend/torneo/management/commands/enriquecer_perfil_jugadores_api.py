"""
Rellena ``Jugador.perfil_ficha_json`` con GET /players?id=&season= (club, físico, nacionalidad).

Requiere APIFOOTBALL en .env. Prueba varias temporadas hasta obtener estadísticas de club.
"""

from __future__ import annotations

import time
from typing import Any

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from torneo.api_football import normalizar_perfil_jugador_api, obtener_jugador_api_por_id_season
from torneo.models import Jugador


class Command(BaseCommand):
    help = "Enriquece jugadores con perfil API-Football (/players) en perfil_ficha_json."

    def add_arguments(self, parser) -> None:
        parser.add_argument("--slug", type=str, default="", help="Solo jugadores de esta selección.")
        parser.add_argument(
            "--limite",
            type=int,
            default=0,
            help="Máximo de jugadores a procesar (0 = sin límite).",
        )
        parser.add_argument(
            "--pausa-s",
            type=float,
            default=0.35,
            help="Pausa entre llamadas API (segundos).",
        )
        parser.add_argument("--dry-run", action="store_true", help="No guardar en BD.")

    def handle(self, *args: Any, **options: Any) -> None:
        slug = (options.get("slug") or "").strip()
        limite = max(0, int(options.get("limite") or 0))
        pausa = max(0.0, float(options.get("pausa_s") or 0))
        dry = bool(options.get("dry_run"))

        api_key = (getattr(settings, "APIFOOTBALL_KEY", None) or "").strip()
        if not api_key:
            raise CommandError("Falta APIFOOTBALL en .env / settings.")
        base_url = getattr(settings, "APIFOOTBALL_BASE_URL", "https://v3.football.api-sports.io")

        qs = Jugador.objects.filter(activo=True).exclude(api_football_id__isnull=True).select_related(
            "seleccion"
        )
        if slug:
            qs = qs.filter(seleccion__slug=slug)
        qs = qs.order_by("seleccion__slug", "dorsal", "nombre")

        seasons = (2025, 2024, 2023)
        n = 0
        ok = 0
        err = 0

        for j in qs.iterator():
            if limite and n >= limite:
                break
            n += 1
            pid = int(j.api_football_id or 0)
            if not pid:
                continue
            perfil = {}
            last_err = ""
            for season in seasons:
                try:
                    raw = obtener_jugador_api_por_id_season(
                        player_id=pid,
                        season=season,
                        api_key=api_key,
                        base_url=base_url,
                    )
                    errores = raw.get("errors") or []
                    if errores:
                        last_err = str(errores)
                        continue
                    perfil = normalizar_perfil_jugador_api(raw)
                    if perfil.get("club_nombre") or perfil.get("nacionalidad") or perfil.get("altura"):
                        break
                except Exception as e:
                    last_err = str(e)
                    continue

            if not perfil:
                self.stderr.write(self.style.WARNING(f"  [skip] {j.seleccion.slug}/{j.nombre}: {last_err or 'sin datos'}"))
                err += 1
            elif dry:
                self.stdout.write(f"  [dry] {j.seleccion.slug} {j.nombre}: {perfil.get('club_nombre')!r}")
                ok += 1
            else:
                j.perfil_ficha_json = perfil
                j.save(update_fields=["perfil_ficha_json"])
                self.stdout.write(self.style.SUCCESS(f"  [ok] {j.seleccion.slug} {j.nombre}"))
                ok += 1

            if pausa > 0:
                time.sleep(pausa)

        self.stdout.write(self.style.NOTICE(f"Fin: procesados={n}, ok={ok}, fallos={err}"))

"""Rellena ``historial_mundial_stats`` y ``entrenador`` con OpenAI (48 selecciones)."""

from __future__ import annotations

import time
from typing import Any

from django.core.management.base import BaseCommand

from torneo.historial_mundial_llm import build_user_prompt, fetch_historial_y_entrenador_openai
from torneo.models import Seleccion


class Command(BaseCommand):
    help = (
        "Por cada selección clasificada, llama a OpenAI y guarda historial_mundial_stats "
        "(participaciones, títulos, etc.) y actualiza entrenador."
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
            default=0.45,
            help="Segundos entre llamadas (rate limit). Por defecto 0.45.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="No guarda en base de datos; solo muestra salida.",
        )

    def handle(self, *args: Any, **options: Any) -> None:
        slug = (options.get("slug") or "").strip()
        pausa = max(0.0, float(options.get("pausa") or 0))
        dry = bool(options.get("dry_run"))

        qs = Seleccion.objects.filter(clasificada=True).order_by("slug")
        if slug:
            qs = qs.filter(slug=slug)

        total = qs.count()
        if not total:
            self.stdout.write("No hay selecciones que cumplan criterios.")
            return

        self.stdout.write(f"Selecciones a procesar: {total}")
        ok = 0
        err = 0

        for sel in qs:
            user_msg = build_user_prompt(
                nombre=sel.nombre,
                nombre_oficial=sel.nombre_oficial or "",
                codigo_fifa=sel.codigo_fifa or "",
                confederacion=sel.confederacion or "",
                entrenador_actual=sel.entrenador or "",
                historial_texto=sel.historial_mundialista or "",
            )
            try:
                stats, coach = fetch_historial_y_entrenador_openai(user_msg)
                if dry:
                    self.stdout.write(f"  [dry] {sel.slug} entrenador={coach!r} stats={stats}")
                else:
                    sel.historial_mundial_stats = stats
                    sel.entrenador = coach
                    sel.save(update_fields=["historial_mundial_stats", "entrenador"])
                    self.stdout.write(
                        self.style.SUCCESS(
                            f"  [ok] {sel.slug} — part={stats.get('participaciones_mundial')} "
                            f"entrenador={coach!r}"
                        )
                    )
                ok += 1
            except Exception as e:
                self.stderr.write(self.style.ERROR(f"  [err] {sel.slug}: {e}"))
                err += 1

            if pausa > 0:
                time.sleep(pausa)

        self.stdout.write(self.style.NOTICE(f"Fin: ok={ok}, errores={err}"))

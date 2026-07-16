"""
Importa posición, puntos, confederación y valor de plantilla desde
``.cursor/DOCUMENTACION/ranking_fifa.md`` (tab-separated: #, país, plantilla,
edad media, valor, confederación, puntos).

Omitimos plantilla y edad en BD; actualizamos ``Seleccion`` por nombre
(heurística + mapeos manuales para casos raros).
"""

from __future__ import annotations

import re
from decimal import Decimal, InvalidOperation
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from torneo.models import Seleccion

# Texto MD → ``Seleccion.nombre`` en BD (cuando no coincide con la heurística).
MANUAL_PAIS_A_NOMBRE: dict[str, str] = {
    "Arabia Saudita Arabia Saudita": "Arabia Saudí",
    "Chequia Chequia": "República Checa",
    "Bosnia-Herzegovina Bosnia": "Bosnia y Herzegovina",
    "República Democrática del Congo RD Congo": "República Democrática del Congo",
}


def _collapse_nombre_duplicado(blob: str) -> str:
    w = blob.split()
    if len(w) >= 2 and len(w) % 2 == 0:
        mitad = len(w) // 2
        if w[:mitad] == w[mitad:]:
            return " ".join(w[:mitad])
    return blob


def _parse_valor_millones_eur(raw: str) -> Decimal | None:
    s = (raw or "").strip().replace("€", "").replace("\xa0", " ").strip()
    if not s or s in ("-", "—", "–"):
        return None
    s_lower = s.lower()
    try:
        if "mil mill" in s_lower:
            token = s.split()[0].replace(".", "").replace(",", ".")
            return Decimal(token) * Decimal("1000")
        if "mill" in s_lower:
            token = s.split()[0].replace(".", "").replace(",", ".")
            return Decimal(token)
        if re.search(r"\bmil\b", s_lower) and "mill" not in s_lower:
            token = s.split()[0].replace(".", "").replace(",", ".")
            return Decimal(token) / Decimal("1000")
    except (InvalidOperation, IndexError):
        return None
    return None


def _parse_linea(line: str) -> dict | None:
    """Formato tab: [#] [País] [jug] [edad] [valor] [conf] [puntos]."""
    line = line.strip()
    if not line or line.startswith("#"):
        return None
    partes = [p.strip() for p in line.split("\t")]
    if len(partes) < 7:
        return None
    try:
        rank = int(partes[0].strip().split()[0])
    except (ValueError, IndexError):
        return None
    pais = partes[1]
    jugadores, edad, valor_raw, conf, puntos_raw = partes[2:7]
    try:
        puntos = int(puntos_raw.strip().split()[0])
    except (ValueError, IndexError):
        return None
    valor = _parse_valor_millones_eur(valor_raw)
    return {
        "rank": rank,
        "pais": " ".join(pais.split()),
        "conf": conf.strip().upper(),
        "puntos": puntos,
        "valor_millones": valor,
        "_jugadores": jugadores,
        "_edad": edad,
    }


def _nombre_bd_desde_md(blob: str) -> str:
    blob = " ".join(blob.split())
    if blob in MANUAL_PAIS_A_NOMBRE:
        return MANUAL_PAIS_A_NOMBRE[blob]
    return _collapse_nombre_duplicado(blob)


class Command(BaseCommand):
    help = "Lee ranking_fifa.md y actualiza Seleccion (ranking, puntos, valor M€, confederación)."

    def add_arguments(self, parser):
        root = Path(__file__).resolve().parents[4]
        default_md = root / ".cursor" / "DOCUMENTACION" / "ranking_fifa.md"
        parser.add_argument(
            "--archivo",
            type=Path,
            default=default_md,
            help=f"Ruta al .md (default: {default_md})",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Mostrar coincidencias sin guardar",
        )

    def handle(self, *args, **options):
        archivo: Path = options["archivo"]
        dry: bool = options["dry_run"]
        if not archivo.is_file():
            raise CommandError(f"No existe el archivo: {archivo}")

        filas: list[dict] = []
        with archivo.open(encoding="utf-8") as f:
            for line in f:
                r = _parse_linea(line)
                if r:
                    filas.append(r)

        if not filas:
            raise CommandError("No se parseó ninguna fila del ranking.")

        by_nombre = {s.nombre.lower(): s for s in Seleccion.objects.all()}
        actualizadas = 0
        sin_match: list[str] = []

        with transaction.atomic():
            for r in filas:
                nombre_objetivo = _nombre_bd_desde_md(r["pais"])
                sel = by_nombre.get(nombre_objetivo.lower())
                if not sel:
                    for cand in (
                        nombre_objetivo,
                        nombre_objetivo.split()[0],
                        " ".join(nombre_objetivo.split()[:2]),
                    ):
                        sel = by_nombre.get(cand.lower())
                        if sel:
                            break
                if not sel:
                    sin_match.append(r["pais"])
                    continue
                if dry:
                    self.stdout.write(
                        f"  [dry] {sel.nombre}: #{r['rank']} {r['puntos']} pts "
                        f"valor={r['valor_millones']} M€ {r['conf']}"
                    )
                    continue
                sel.posicion_ranking_fifa = r["rank"]
                sel.puntos_ranking_fifa = r["puntos"]
                sel.confederacion = r["conf"]
                sel.valor_mercado_millones_eur = r["valor_millones"]
                sel.save(
                    update_fields=[
                        "posicion_ranking_fifa",
                        "puntos_ranking_fifa",
                        "confederacion",
                        "valor_mercado_millones_eur",
                    ]
                )
                actualizadas += 1
                self.stdout.write(
                    self.style.SUCCESS(
                        f"  ✓ {sel.nombre}: pos {r['rank']}, {r['puntos']} pts, "
                        f"{r['valor_millones']} M€, {r['conf']}"
                    )
                )

        if sin_match:
            self.stdout.write(
                self.style.WARNING(
                    f"Filas MD sin selección en BD ({len(sin_match)}): "
                    f"{', '.join(sorted(set(sin_match))[:30])}"
                    f"{'…' if len(set(sin_match)) > 30 else ''}"
                )
            )
        if dry:
            self.stdout.write(self.style.WARNING(f"Dry-run: {len(filas)} filas parseadas."))
        else:
            self.stdout.write(
                self.style.SUCCESS(f"Selecciones actualizadas: {actualizadas} / {len(filas)} filas")
            )

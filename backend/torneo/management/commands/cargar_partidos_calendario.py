"""
Importa los 104 partidos del Mundial 2026 desde el TSV del calendario oficial
(`torneo/management/partidos/calendario_mundial2026.md` o `.cursor/DOCUMENTACION/CALENDARIO.md`).

- Hora de referencia: columna **Time (Local)** + zona IANA de la sede del estadio.
- `fecha_hora_local` y `fecha_hora_espana` guardan el **mismo instante** (UTC en BD con USE_TZ).
- Eliminatorias sin rivales definidos: selección `clasificado-pendiente` y texto en `notas` (ES).
"""

from __future__ import annotations

import re
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from torneo.models import Estadio, Grupo, Partido, Seleccion

# Nombres en inglés (calendario fuente) → slug de `mundial2026.json`
INGLES_A_SLUG: dict[str, str] = {
    "Mexico": "mexico",
    "South Africa": "sudafrica",
    "South Korea": "corea-del-sur",
    "Czechia": "republica-checa",
    "Canada": "canada",
    "Bosnia and Herzegovina": "bosnia-y-herzegovina",
    "USA": "estados-unidos",
    "Paraguay": "paraguay",
    "Haiti": "haiti",
    "Scotland": "escocia",
    "Australia": "australia",
    "Türkiye": "turquia",
    "Brazil": "brasil",
    "Morocco": "marruecos",
    "Qatar": "catar",
    "Switzerland": "suiza",
    "Ivory Coast": "costa-de-marfil",
    "Ecuador": "ecuador",
    "Germany": "alemania",
    "Curaçao": "curazao",
    "Netherlands": "paises-bajos",
    "Japan": "japon",
    "Sweden": "suecia",
    "Tunisia": "tunez",
    "Saudi Arabia": "arabia-saudi",
    "Uruguay": "uruguay",
    "Spain": "espana",
    "Cape Verde": "cabo-verde",
    "Iran": "iran",
    "New Zealand": "nueva-zelanda",
    "Belgium": "belgica",
    "Egypt": "egipto",
    "France": "francia",
    "Senegal": "senegal",
    "Iraq": "irak",
    "Norway": "noruega",
    "Algeria": "argelia",
    "Argentina": "argentina",
    "Jordan": "jordania",
    "Austria": "austria",
    "Ghana": "ghana",
    "Panama": "panama",
    "England": "inglaterra",
    "Croatia": "croacia",
    "Portugal": "portugal",
    "Congo DR": "republica-democratica-del-congo",
    "Uzbekistan": "uzbekistan",
    "Colombia": "colombia",
}


def _ruta_calendario() -> Path:
    management = Path(__file__).resolve().parent.parent
    local = management / "partidos" / "calendario_mundial2026.md"
    if local.is_file():
        return local
    return settings.BASE_DIR.parent / ".cursor" / "DOCUMENTACION" / "CALENDARIO.md"


def en_a_es_notas(s: str) -> str:
    """Traduce etiquetas FIFA en inglés a español para `notas` (eliminatorias)."""
    t = s.strip()
    t = re.sub(
        r"Group ([A-L](?:/[A-L])*) 3rd Place",
        lambda m: "3º mejor clasificado (grupos " + m.group(1).replace("/", ", ") + ")",
        t,
    )
    t = re.sub(r"Group ([A-L]) Runners Up", r"2º del grupo \1", t)
    t = re.sub(r"Group ([A-L]) Winners", r"1º del grupo \1", t)
    t = re.sub(r"Match (\d+) Winner", r"Ganador del partido \1", t)
    t = re.sub(r"Match (\d+) Loser", r"Perdedor del partido \1", t)
    t = t.replace(" v ", " vs ")
    return t


def fase_por_numero(n: int) -> str:
    if n <= 72:
        return Partido.Fase.GRUPOS
    if n <= 88:
        return Partido.Fase.DIECISEISAVOS
    if n <= 96:
        return Partido.Fase.OCTAVOS
    if n <= 100:
        return Partido.Fase.CUARTOS
    if n <= 102:
        return Partido.Fase.SEMIFINAL
    if n == 103:
        return Partido.Fase.TERCER_PUESTO
    if n == 104:
        return Partido.Fase.FINAL
    raise ValueError(f"Número de partido fuera de rango: {n}")


def instante_en_zona(fecha_txt: str, hora_local: str, tz_name: str) -> datetime:
    """fecha_txt = 11-Jun-26, hora_local = 13:00"""
    d = datetime.strptime(fecha_txt.strip(), "%d-%b-%y").date()
    partes = hora_local.strip().split(":")
    h = int(partes[0])
    m = int(partes[1]) if len(partes) > 1 else 0
    if not tz_name:
        raise CommandError("Falta zona_horaria en la sede del estadio")
    return datetime(d.year, d.month, d.day, h, m, tzinfo=ZoneInfo(tz_name))


class Command(BaseCommand):
    help = "Importa partidos (104) desde el calendario TSV; hora local sede → instante único en BD."

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Validar y mostrar resumen sin escribir en la base de datos",
        )

    def handle(self, *args, **options):
        dry: bool = options["dry_run"]
        ruta = _ruta_calendario()
        if not ruta.is_file():
            raise CommandError(f"No se encuentra el archivo de calendario: {ruta}")

        texto = ruta.read_text(encoding="utf-8")
        lineas = [ln for ln in texto.splitlines() if ln.strip()]

        estadios_por_nombre: dict[str, Estadio] = {
            e.nombre: e for e in Estadio.objects.select_related("sede")
        }
        selecciones_por_slug = {s.slug: s for s in Seleccion.objects.all()}
        grupos_por_slug = {g.slug: g for g in Grupo.objects.all()}

        pend_slug = "clasificado-pendiente"
        if not dry:
            pend, _ = Seleccion.objects.get_or_create(
                slug=pend_slug,
                defaults={
                    "nombre": "Clasificado pendiente",
                    "nombre_oficial": "",
                    "codigo_fifa": "",
                    "codigo_iso": "",
                    "confederacion": "",
                    "continente": "",
                    "clasificada": False,
                },
            )
            selecciones_por_slug[pend_slug] = pend

        filas: list[dict] = []
        for linea in lineas:
            if linea.startswith("Match\t"):
                continue
            if not linea[0].isdigit():
                continue
            cols = linea.split("\t")
            if len(cols) < 7:
                self.stdout.write(self.style.WARNING(f"Línea ignorada (columnas): {linea[:80]}"))
                continue
            num_s, fecha_s, _est, hora_local, matchup, grupo_s, venue = cols[:7]
            n = int(num_s.strip())
            fase = fase_por_numero(n)
            venue = venue.strip()
            if venue not in estadios_por_nombre:
                raise CommandError(f"Estadio no encontrado en BD: {venue!r}")
            estadio = estadios_por_nombre[venue]
            tz_name = (estadio.sede.zona_horaria or "").strip()
            if not tz_name:
                raise CommandError(f"Sede sin zona_horaria para estadio {venue!r}")

            aware = instante_en_zona(fecha_s, hora_local, tz_name)
            grupo = None
            gslug = grupo_s.strip()
            if fase == Partido.Fase.GRUPOS and gslug:
                clave = f"grupo-{gslug.lower()}"
                grupo = grupos_por_slug.get(clave)
                if grupo is None:
                    raise CommandError(f"Grupo desconocido {clave!r} (partido {n})")

            matchup = matchup.strip()
            notas = ""
            loc_slug: str | None = None
            vis_slug: str | None = None
            if "Group " in matchup or "Match " in matchup:
                notas = en_a_es_notas(matchup)
                loc_slug = pend_slug
                vis_slug = pend_slug
            else:
                if " v " not in matchup:
                    raise CommandError(f"Partido {n}: formato de enfrentamiento raro: {matchup!r}")
                a, b = [x.strip() for x in matchup.split(" v ", 1)]
                if a not in INGLES_A_SLUG or b not in INGLES_A_SLUG:
                    raise CommandError(
                        f"Partido {n}: nombre de selección sin mapeo EN→slug: {a!r} vs {b!r}"
                    )
                loc_slug = INGLES_A_SLUG[a]
                vis_slug = INGLES_A_SLUG[b]

            assert loc_slug and vis_slug
            if loc_slug not in selecciones_por_slug or vis_slug not in selecciones_por_slug:
                if dry and loc_slug == pend_slug == vis_slug:
                    pass  # se crea al importar de verdad
                else:
                    raise CommandError(
                        f"Partido {n}: slug de selección no existe en BD: {loc_slug}, {vis_slug}"
                    )

            filas.append(
                {
                    "numero": n,
                    "fase": fase,
                    "grupo": grupo,
                    "estadio": estadio,
                    "aware": aware,
                    "loc_slug": loc_slug,
                    "vis_slug": vis_slug,
                    "notas": notas,
                }
            )

        if len(filas) != 104:
            raise CommandError(f"Se esperaban 104 partidos, se parsearon {len(filas)}")

        self.stdout.write(self.style.NOTICE(f"Calendario: {ruta}"))
        if dry:
            self.stdout.write(self.style.WARNING("Dry-run: sin cambios en BD"))
            for item in filas[:3]:
                self.stdout.write(
                    f"  #{item['numero']} {item['aware']} ({item['estadio'].nombre}) "
                    f"{item['loc_slug']} vs {item['vis_slug']}"
                )
            self.stdout.write(f"  … +{len(filas) - 3} partidos")
            return

        creados = 0
        actualizados = 0
        with transaction.atomic():
            for item in filas:
                sel_loc = selecciones_por_slug[item["loc_slug"]]
                sel_vis = selecciones_por_slug[item["vis_slug"]]
                defaults = {
                    "fase": item["fase"],
                    "grupo": item["grupo"],
                    "seleccion_local": sel_loc,
                    "seleccion_visitante": sel_vis,
                    "estadio": item["estadio"],
                    "fecha_hora_local": item["aware"],
                    "fecha_hora_espana": item["aware"],
                    "estado": Partido.Estado.PROGRAMADO,
                    "notas": item["notas"],
                }
                obj, created = Partido.objects.update_or_create(
                    numero_partido=item["numero"],
                    defaults=defaults,
                )
                if created:
                    creados += 1
                else:
                    actualizados += 1

            from torneo.jornadas_grupos import asignar_jornadas_fase_grupos

            n_j = asignar_jornadas_fase_grupos()
            self.stdout.write(f"  Jornadas fase de grupos: {n_j} partidos con jornada actualizada")

        self.stdout.write(
            self.style.SUCCESS(
                f"Partidos: {creados} creados, {actualizados} actualizados (total {len(filas)})"
            )
        )

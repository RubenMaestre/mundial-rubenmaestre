"""
Marca los partidos retransmitidos en abierto por RTVE (canal concreto por confirmar).

Lista alineada con la parrilla aportada (17 encuentros) identificados por
`numero_partido` del calendario importado (`calendario_mundial2026.md`).
"""

from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import Q

from torneo.models import Partido

# Números de partido del calendario oficial cargado (emparejamiento verificado).
NUMEROS_PARTIDO_RTVE_ABIERTO = (
    1,  # México vs Sudáfrica
    3,  # Canadá vs Bosnia-Herzegovina
    7,  # Brasil vs Marruecos
    10,  # Alemania vs Curazao
    14,  # España vs Cabo Verde
    17,  # Francia vs Senegal
    22,  # Inglaterra vs Croacia
    26,  # Suiza vs Bosnia-Herzegovina
    32,  # Estados Unidos vs Australia
    35,  # Países Bajos vs Suecia
    38,  # España vs Arabia Saudí
    43,  # Argentina vs Austria
    45,  # Inglaterra vs Ghana
    49,  # Escocia vs Brasil
    56,  # Ecuador vs Alemania
    66,  # Uruguay vs España
    71,  # Colombia vs Portugal
)


class Command(BaseCommand):
    help = "Marca tv_rtve_abierto=True (y opcionalmente tv_espana) en los partidos RTVE en abierto."

    def add_arguments(self, parser):
        parser.add_argument(
            "--solo-rtve",
            action="store_true",
            help="No modificar tv_espana; solo el flag tv_rtve_abierto.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        solo_rtve: bool = options["solo_rtve"]
        qs = Partido.objects.filter(numero_partido__in=NUMEROS_PARTIDO_RTVE_ABIERTO)
        n = qs.count()
        if n != len(NUMEROS_PARTIDO_RTVE_ABIERTO):
            self.stdout.write(
                self.style.WARNING(
                    f"Se encontraron {n} partidos de {len(NUMEROS_PARTIDO_RTVE_ABIERTO)} esperados; "
                    "revisa números o importación del calendario."
                )
            )
        actualizados = qs.update(tv_rtve_abierto=True)
        self.stdout.write(self.style.SUCCESS(f"tv_rtve_abierto=True en {actualizados} partidos."))

        if not solo_rtve:
            # Solo cadena genérica RTVE (La 1 / La 2 / Teledeporte según parrilla final).
            texto = "RTVE"
            legacy = Q(tv_espana="") | Q(tv_espana="RTVE La 1 (abierto)") | Q(tv_espana="RTVE La 1")
            rellenados = Partido.objects.filter(
                numero_partido__in=NUMEROS_PARTIDO_RTVE_ABIERTO,
                tv_rtve_abierto=True,
            ).filter(legacy).update(tv_espana=texto)
            self.stdout.write(
                self.style.SUCCESS(
                    f"tv_espana actualizada a «{texto}» en {rellenados} partidos (vacía o texto La 1 heredado)."
                )
            )

        # Quitar flag en otros partidos por si se re-ejecuta tras cambios de calendario
        otros = (
            Partido.objects.exclude(numero_partido__in=NUMEROS_PARTIDO_RTVE_ABIERTO)
            .filter(tv_rtve_abierto=True)
            .update(tv_rtve_abierto=False)
        )
        if otros:
            self.stdout.write(self.style.NOTICE(f"tv_rtve_abierto=False en {otros} partidos no listados."))

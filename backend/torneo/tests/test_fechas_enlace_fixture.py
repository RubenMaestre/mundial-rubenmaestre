"""Comprobaciones de fechas UTC vs Madrid para enlace /fixtures?date=."""

from __future__ import annotations

from django.test import SimpleTestCase
from django.utils import timezone as dj_tz

from torneo.cabecera_partido import fechas_iso_candidatas_fixtures_api
from zoneinfo import ZoneInfo

UTC = ZoneInfo("UTC")


class FechasEnlaceFixtureTests(SimpleTestCase):
    def test_medianoche_peninsula_dos_dias_distintos_utc_y_madrid(self):
        """22:00 UTC 13-jun = 00:00 14-jun en Madrid (CEST): deben salir ambas fechas ISO."""
        from torneo.models import Partido, Seleccion

        loc = Seleccion(nombre="A", slug="a", api_football_team_id=1)
        vis = Seleccion(nombre="B", slug="b", api_football_team_id=2)
        p = Partido(
            numero_partido=99,
            seleccion_local=loc,
            seleccion_visitante=vis,
            fecha_hora_espana=dj_tz.datetime(2026, 6, 13, 22, 0, 0, tzinfo=UTC),
        )
        fechas = fechas_iso_candidatas_fixtures_api(p)
        self.assertEqual(fechas, ["2026-06-13", "2026-06-14"])

    def test_mismo_dia_utc_y_madrid_una_sola_fecha(self):
        from torneo.models import Partido, Seleccion

        loc = Seleccion(nombre="A", slug="a", api_football_team_id=1)
        vis = Seleccion(nombre="B", slug="b", api_football_team_id=2)
        p = Partido(
            numero_partido=98,
            seleccion_local=loc,
            seleccion_visitante=vis,
            fecha_hora_espana=dj_tz.datetime(2026, 6, 14, 12, 0, 0, tzinfo=UTC),
        )
        fechas = fechas_iso_candidatas_fixtures_api(p)
        self.assertEqual(fechas, ["2026-06-14"])

    def test_23_utc_peninsula_dia_siguiente_madrid(self):
        """23:00 UTC 14-jun = 01:00 15-jun Madrid: dos fechas distintas."""
        from torneo.models import Partido, Seleccion

        loc = Seleccion(nombre="A", slug="a", api_football_team_id=1)
        vis = Seleccion(nombre="B", slug="b", api_football_team_id=2)
        p = Partido(
            numero_partido=97,
            seleccion_local=loc,
            seleccion_visitante=vis,
            fecha_hora_espana=dj_tz.datetime(2026, 6, 14, 23, 0, 0, tzinfo=UTC),
        )
        fechas = fechas_iso_candidatas_fixtures_api(p)
        self.assertEqual(fechas, ["2026-06-14", "2026-06-15"])

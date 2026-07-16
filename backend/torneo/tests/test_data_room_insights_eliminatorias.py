"""Tests de insights Data Room para eliminatorias."""

from django.test import TestCase

from torneo.data_room_insights import construir_data_room_insights
from torneo.data_room_insights_eliminatorias import FASES_ELIMINATORIAS, construir_insights_eliminatorias
from torneo.models import Estadio, Grupo, Pais, Partido, Sede, Seleccion


class DataRoomEliminatoriasTests(TestCase):
    def setUp(self) -> None:
        pais = Pais.objects.create(nombre="P", slug="p-dr", codigo_iso="PD")
        sede = Sede.objects.create(nombre="S", slug="s-dr", pais=pais, codigo_pais="PD")
        self.estadio = Estadio.objects.create(nombre="E", slug="e-dr", sede=sede)
        self.local = Seleccion.objects.create(
            nombre="Local DR",
            slug="local-dr",
            codigo_iso="LD",
            clasificada=True,
            api_football_team_id=9001,
        )
        self.visitante = Seleccion.objects.create(
            nombre="Visitante DR",
            slug="visit-dr",
            codigo_iso="VD",
            clasificada=True,
            api_football_team_id=9002,
        )
        Grupo.objects.create(nombre="G", slug="g-dr", orden=1)

    def test_resumen_con_partido_ko_finalizado(self):
        Partido.objects.create(
            numero_partido=73,
            fase=Partido.Fase.DIECISEISAVOS,
            seleccion_local=self.local,
            seleccion_visitante=self.visitante,
            estadio=self.estadio,
            estado=Partido.Estado.FINALIZADO,
            goles_local=2,
            goles_visitante=1,
            hubo_prorroga=True,
            penaltis_local=4,
            penaltis_visitante=3,
            api_football_sync_activa=True,
        )
        Partido.objects.create(
            numero_partido=74,
            fase=Partido.Fase.DIECISEISAVOS,
            seleccion_local=self.local,
            seleccion_visitante=self.visitante,
            estadio=self.estadio,
            estado=Partido.Estado.PROGRAMADO,
            api_football_sync_activa=True,
        )

        ko = construir_insights_eliminatorias()
        self.assertEqual(ko["resumen"]["partidos_finalizados"], 1)
        self.assertEqual(ko["resumen"]["partidos_programados"], 2)
        self.assertEqual(ko["resumen"]["goles_totales"], 3)
        self.assertEqual(ko["resumen"]["partidos_con_prorroga"], 1)
        self.assertEqual(ko["resumen"]["partidos_decididos_penaltis"], 1)
        self.assertIsNotNone(ko["partido"]["mas_goles"])
        self.assertEqual(ko["partido"]["mas_goles"]["numero_partido"], 73)
        self.assertIsNotNone(ko["partido"]["ultimo_decidido_penaltis"])

    def test_payload_completo_incluye_eliminatorias(self):
        payload = construir_data_room_insights()
        self.assertIn("eliminatorias", payload)
        self.assertIn("resumen", payload["eliminatorias"])
        self.assertIn("jugador", payload["eliminatorias"])

    def test_fases_eliminatorias_excluyen_grupos(self):
        self.assertNotIn(Partido.Fase.GRUPOS, FASES_ELIMINATORIAS)
        self.assertIn(Partido.Fase.FINAL, FASES_ELIMINATORIAS)

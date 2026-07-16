"""Tests del hook API-Football tras propagar el cuadro."""

from unittest.mock import patch

from django.test import TestCase

from torneo.api_football_post_propagacion import (
    numeros_candidatos_enlace,
    numeros_candidatos_sync,
    procesar_api_tras_propagacion,
)
from torneo.models import Estadio, Grupo, Pais, Partido, Sede, Seleccion
from torneo.progresar_eliminatorias import ResultadoAsignacion


class ApiFootballPostPropagacionTests(TestCase):
    def setUp(self) -> None:
        pais = Pais.objects.create(nombre="P", slug="p-api", codigo_iso="PA")
        sede = Sede.objects.create(nombre="S", slug="s-api", pais=pais, codigo_pais="PA")
        self.estadio = Estadio.objects.create(nombre="E", slug="e-api", sede=sede)
        self.pendiente = Seleccion.objects.create(
            nombre="Pendiente",
            slug="clasificado-pendiente",
            codigo_iso="XX",
            clasificada=False,
        )
        self.a = Seleccion.objects.create(
            nombre="A",
            slug="a-api",
            codigo_iso="A1",
            clasificada=True,
            api_football_team_id=100,
        )
        self.b = Seleccion.objects.create(
            nombre="B",
            slug="b-api",
            codigo_iso="B1",
            clasificada=True,
            api_football_team_id=200,
        )
        Grupo.objects.create(nombre="G", slug="g-api", orden=1)
        from django.utils import timezone

        self.kick = timezone.now()

    def test_candidatos_enlace_solo_actualizados_con_rivales_reales(self):
        Partido.objects.create(
            numero_partido=89,
            fase=Partido.Fase.OCTAVOS,
            seleccion_local=self.a,
            seleccion_visitante=self.b,
            estadio=self.estadio,
            fecha_hora_espana=self.kick,
        )
        Partido.objects.create(
            numero_partido=90,
            fase=Partido.Fase.OCTAVOS,
            seleccion_local=self.pendiente,
            seleccion_visitante=self.b,
            estadio=self.estadio,
            fecha_hora_espana=self.kick,
        )
        resultados = [
            ResultadoAsignacion(89, "a-api", "b-api", True),
            ResultadoAsignacion(90, "clasificado-pendiente", "b-api", True),
        ]
        nums = numeros_candidatos_enlace(resultados=resultados, numero_disparador=None)
        self.assertEqual(nums, [89])

    def test_candidatos_sync_incluye_disparador_finalizado(self):
        Partido.objects.create(
            numero_partido=75,
            fase=Partido.Fase.DIECISEISAVOS,
            seleccion_local=self.a,
            seleccion_visitante=self.b,
            estadio=self.estadio,
            estado=Partido.Estado.FINALIZADO,
            goles_local=2,
            goles_visitante=1,
            api_football_fixture_id=999,
            fecha_hora_espana=self.kick,
        )
        nums = numeros_candidatos_sync(numeros_enlazados=[], numero_disparador=75)
        self.assertEqual(nums, [75])

    @patch("torneo.api_football_post_propagacion.sincronizar_partidos_por_numero")
    @patch("torneo.api_football_post_propagacion.enlazar_partidos_por_numero")
    @patch("torneo.api_football_post_propagacion._config_api")
    def test_procesar_enlaza_y_sincroniza(self, mock_cfg, mock_enlace, mock_sync):
        mock_cfg.return_value = ("key", "https://api.example")
        mock_enlace.return_value = [89]
        Partido.objects.create(
            numero_partido=89,
            fase=Partido.Fase.OCTAVOS,
            seleccion_local=self.a,
            seleccion_visitante=self.b,
            estadio=self.estadio,
            fecha_hora_espana=self.kick,
        )
        Partido.objects.create(
            numero_partido=75,
            fase=Partido.Fase.DIECISEISAVOS,
            seleccion_local=self.a,
            seleccion_visitante=self.b,
            estadio=self.estadio,
            estado=Partido.Estado.FINALIZADO,
            goles_local=1,
            goles_visitante=0,
            api_football_fixture_id=888,
            fecha_hora_espana=self.kick,
        )
        procesar_api_tras_propagacion(
            resultados=[ResultadoAsignacion(89, "a-api", "b-api", True)],
            numero_disparador=75,
        )
        mock_enlace.assert_called_once()
        mock_sync.assert_called_once()
        self.assertIn(75, mock_sync.call_args[0][0])

"""Tests de resolución de resultado (goles + penaltis)."""

from django.test import TestCase

from torneo.eliminatorias_esquema import ganador_partido_numero
from torneo.models import Estadio, Grupo, Pais, Partido, Sede, Seleccion
from torneo.resultado_partido import (
    ganador_seleccion,
    perdedor_seleccion,
    tiene_resultado_desempatado,
)


class ResultadoPartidoTests(TestCase):
    def setUp(self) -> None:
        pais = Pais.objects.create(nombre="P", slug="p-res", codigo_iso="PR")
        sede = Sede.objects.create(nombre="S", slug="s-res", pais=pais, codigo_pais="PR")
        self.estadio = Estadio.objects.create(nombre="E", slug="e-res", sede=sede)
        self.a = Seleccion.objects.create(
            nombre="A", slug="a-res", codigo_iso="A1", clasificada=True
        )
        self.b = Seleccion.objects.create(
            nombre="B", slug="b-res", codigo_iso="B1", clasificada=True
        )
        Grupo.objects.create(nombre="G", slug="g-res", orden=1)

    def _partido(self, **kwargs) -> Partido:
        defaults = {
            "numero_partido": 90,
            "fase": Partido.Fase.OCTAVOS,
            "seleccion_local": self.a,
            "seleccion_visitante": self.b,
            "estadio": self.estadio,
            "estado": Partido.Estado.FINALIZADO,
            "goles_local": 0,
            "goles_visitante": 0,
        }
        defaults.update(kwargs)
        return Partido.objects.create(**defaults)

    def test_ganador_por_goles(self):
        p = self._partido(goles_local=2, goles_visitante=1)
        self.assertEqual(ganador_seleccion(p), self.a)

    def test_ganador_por_penaltis_empate(self):
        p = self._partido(
            goles_local=0,
            goles_visitante=0,
            penaltis_local=5,
            penaltis_visitante=4,
            hubo_prorroga=True,
        )
        self.assertEqual(ganador_seleccion(p), self.a)
        self.assertEqual(perdedor_seleccion(p), self.b)
        self.assertTrue(tiene_resultado_desempatado(p))

    def test_empate_sin_penaltis_no_ganador(self):
        p = self._partido(goles_local=1, goles_visitante=1)
        self.assertIsNone(ganador_seleccion(p))
        self.assertFalse(tiene_resultado_desempatado(p))

    def test_wn_resuelve_con_penaltis(self):
        Partido.objects.create(
            numero_partido=74,
            fase=Partido.Fase.DIECISEISAVOS,
            seleccion_local=self.a,
            seleccion_visitante=self.b,
            estadio=self.estadio,
            estado=Partido.Estado.FINALIZADO,
            goles_local=0,
            goles_visitante=0,
            penaltis_local=3,
            penaltis_visitante=4,
            hubo_prorroga=True,
        )
        self.assertEqual(ganador_partido_numero(74), self.b)

"""Tests del esquema eliminatorio M89–M104 (Wn/Ln)."""

from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from torneo.eliminatorias_esquema import ELIMINATORIA_POST_R32_SLOTS, resumen_eliminatoria_partido
from torneo.models import Estadio, Grupo, Pais, Partido, Sede, Seleccion


class EliminatoriaSlotsTests(TestCase):
    def test_cubre_m89_m104(self):
        self.assertEqual(set(ELIMINATORIA_POST_R32_SLOTS), set(range(89, 105)))

    def test_m89_previos_w73_w75(self):
        r = resumen_eliminatoria_partido(89, "W73", "W75")
        self.assertEqual(r["previo_local"]["partido_numero"], 73)
        self.assertEqual(r["previo_visitante"]["partido_numero"], 75)
        self.assertFalse(r["previo_local"]["resuelto"])

    def test_m103_l101_l102(self):
        r = resumen_eliminatoria_partido(103, "L101", "L102")
        self.assertEqual(r["previo_local"]["tipo"], "perdedor_de")


class VistaEliminatoriaApiTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient()

    def test_get_16_partidos(self):
        url = reverse("api_torneo_eliminacion_esquema")
        r = self.client.get(url)
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        body = r.json()
        self.assertEqual(len(body["partidos"]), 16)
        nums = [x["numero_partido"] for x in body["partidos"]]
        self.assertEqual(nums, list(range(89, 105)))

    def test_m89_m90_octavos_cuadran_con_cuadro_fifa(self):
        url = reverse("api_torneo_eliminacion_esquema")
        data = self.client.get(url).json()["partidos"]
        m89 = next(x for x in data if x["numero_partido"] == 89)
        m90 = next(x for x in data if x["numero_partido"] == 90)
        self.assertEqual(m89["slot_local"], "W73")
        self.assertEqual(m89["slot_visitante"], "W75")
        self.assertEqual(m90["slot_local"], "W74")
        self.assertEqual(m90["slot_visitante"], "W77")

    def test_m101_m102_semis_por_mitad_del_cuadro(self):
        """M101 = cuadros izq. (Francia/España); M102 = cuadros der. (Brasil/Argentina)."""
        self.assertEqual(ELIMINATORIA_POST_R32_SLOTS[101][0], "W97")
        self.assertEqual(ELIMINATORIA_POST_R32_SLOTS[101][1], "W99")
        self.assertEqual(ELIMINATORIA_POST_R32_SLOTS[102][0], "W98")
        self.assertEqual(ELIMINATORIA_POST_R32_SLOTS[102][1], "W100")

    def test_m98_m99_cuartos_cuadran_con_cuadro_fifa(self):
        url = reverse("api_torneo_eliminacion_esquema")
        data = self.client.get(url).json()["partidos"]
        m98 = next(x for x in data if x["numero_partido"] == 98)
        m99 = next(x for x in data if x["numero_partido"] == 99)
        self.assertEqual(m98["slot_local"], "W91")
        self.assertEqual(m98["slot_visitante"], "W92")
        self.assertEqual(m99["slot_local"], "W93")
        self.assertEqual(m99["slot_visitante"], "W94")


class GanadorResuelveWnTests(TestCase):
    """Con M73 finalizado, M89 (W73 vs W75) debe resolver el local."""

    def setUp(self) -> None:
        pais = Pais.objects.create(nombre="P", slug="p-test-el", codigo_iso="PE")
        sede = Sede.objects.create(nombre="S", slug="s-test-el", pais=pais, codigo_pais="PE")
        self.estadio = Estadio.objects.create(
            nombre="E", slug="e-test-el", sede=sede,
        )
        Seleccion.objects.create(
            nombre="Pendiente",
            slug="clasificado-pendiente",
            codigo_iso="XX",
            clasificada=False,
        )
        self.g1 = Grupo.objects.create(nombre="G1", slug="g1-test-el", orden=1)
        self.g2 = Grupo.objects.create(nombre="G2", slug="g2-test-el", orden=2)
        self.a = Seleccion.objects.create(
            nombre="Loc", slug="loc-test-el", codigo_iso="L1", grupo=self.g1, clasificada=True
        )
        self.b = Seleccion.objects.create(
            nombre="Vis", slug="vis-test-el", codigo_iso="V1", grupo=self.g2, clasificada=True
        )
        self.c = Seleccion.objects.create(
            nombre="X", slug="x-test-el", codigo_iso="X1", grupo=self.g1, clasificada=True
        )
        self.d = Seleccion.objects.create(
            nombre="Y", slug="y-test-el", codigo_iso="Y1", grupo=self.g2, clasificada=True
        )

    def test_w73_resuelto_tras_final(self):
        Partido.objects.create(
            numero_partido=73,
            fase=Partido.Fase.DIECISEISAVOS,
            seleccion_local=self.a,
            seleccion_visitante=self.b,
            estadio=self.estadio,
            estado=Partido.Estado.FINALIZADO,
            goles_local=2,
            goles_visitante=0,
        )
        Partido.objects.create(
            numero_partido=75,
            fase=Partido.Fase.DIECISEISAVOS,
            seleccion_local=self.c,
            seleccion_visitante=self.d,
            estadio=self.estadio,
            estado=Partido.Estado.PROGRAMADO,
        )
        Partido.objects.create(
            numero_partido=89,
            fase=Partido.Fase.OCTAVOS,
            seleccion_local=self.a,
            seleccion_visitante=self.c,
            estadio=self.estadio,
        )
        r = resumen_eliminatoria_partido(89, "W73", "W75")
        self.assertEqual(r["seleccion_local_slug"], "loc-test-el")
        self.assertIsNone(r["seleccion_visitante_slug"])
        self.assertTrue(r["previo_local"]["resuelto"])
        self.assertFalse(r["previo_visitante"]["resuelto"])

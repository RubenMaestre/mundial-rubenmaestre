"""Tests del esquema FIFA R32 (dieciseisavos) y del endpoint de esquema."""

from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from torneo.dieciseisavos_esquema import (
    DIECISEISAVOS_SLOTS,
    letras_desde_slot_tercero,
    slug_grupo_desde_letra,
)
from torneo.models import Estadio, Grupo, Pais, Partido, Sede, Seleccion


class DieciseisavosEsquemaConstantesTests(TestCase):
    def test_slots_cubren_m73_m88(self):
        self.assertEqual(set(DIECISEISAVOS_SLOTS), set(range(73, 89)))

    def test_slug_grupo(self):
        self.assertEqual(slug_grupo_desde_letra("a"), "grupo-a")
        self.assertEqual(slug_grupo_desde_letra("L"), "grupo-l")

    def test_letras_tercero(self):
        self.assertEqual(letras_desde_slot_tercero("T:ABCDF"), frozenset("ABCDF"))
        self.assertIsNone(letras_desde_slot_tercero("P1:H"))


class VistaEsquemaDieciseisavosApiTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient()

    def test_get_devuelve_16_partidos_y_notas(self):
        url = reverse("api_torneo_dieciseisavos_esquema")
        r = self.client.get(url)
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        body = r.json()
        self.assertEqual(len(body["partidos"]), 16)
        self.assertIn("terceros", body["notas"])
        numeros = [x["numero_partido"] for x in body["partidos"]]
        self.assertEqual(numeros, list(range(73, 89)))

    def test_m84_slots_en_respuesta(self):
        url = reverse("api_torneo_dieciseisavos_esquema")
        r = self.client.get(url)
        m84 = next(x for x in r.json()["partidos"] if x["numero_partido"] == 84)
        self.assertEqual(m84["slot_local"], "P1:H")
        self.assertEqual(m84["slot_visitante"], "P2:J")
        self.assertIn("Group H Winners", m84["texto_calendario"])

    def test_tercero_en_bd_prevalece_sobre_hueco_t(self):
        pais = Pais.objects.create(nombre="P", slug="p-test-r32", codigo_iso="PR")
        sede = Sede.objects.create(nombre="S", slug="s-test-r32", pais=pais, codigo_pais="PR")
        estadio = Estadio.objects.create(nombre="E", slug="e-test-r32", sede=sede)
        grupo = Grupo.objects.create(nombre="GE", slug="grupo-e", orden=5)
        alemania = Seleccion.objects.create(
            nombre="Alemania", slug="alemania-test", codigo_iso="de", grupo=grupo, clasificada=True
        )
        paraguay = Seleccion.objects.create(
            nombre="Paraguay", slug="paraguay-test", codigo_iso="py", clasificada=True
        )
        Partido.objects.create(
            numero_partido=74,
            fase=Partido.Fase.DIECISEISAVOS,
            seleccion_local=alemania,
            seleccion_visitante=paraguay,
            estadio=estadio,
        )
        url = reverse("api_torneo_dieciseisavos_esquema")
        m74 = next(x for x in self.client.get(url).json()["partidos"] if x["numero_partido"] == 74)
        self.assertEqual(m74["seleccion_visitante_slug"], "paraguay-test")
        self.assertFalse(m74["hueco_tercero_visitante"])

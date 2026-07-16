"""Tests de progresión del cuadro eliminatorio."""

from django.test import TestCase

from torneo.eliminatorias_esquema import resumen_eliminatoria_partido
from torneo.models import Estadio, Grupo, Pais, Partido, Sede, Seleccion
from torneo.progresar_eliminatorias import (
    GRUPOS_TERCEROS_CLASIFICADOS,
    TERCEROS_HUECO_POR_PARTIDO,
    debe_propagar_cuadro_por_partido,
    propagar_eliminatoria_post_r32,
    tiene_marcador_desempatado,
)


class MatrizTercerosTests(TestCase):
    def test_ocho_huecos_tercero(self):
        self.assertEqual(len(TERCEROS_HUECO_POR_PARTIDO), 8)
        self.assertEqual(len(GRUPOS_TERCEROS_CLASIFICADOS), 8)

    def test_partidos_con_tercero(self):
        self.assertEqual(TERCEROS_HUECO_POR_PARTIDO[74], "D")
        self.assertEqual(TERCEROS_HUECO_POR_PARTIDO[87], "L")


class PropagarOctavosTests(TestCase):
    def setUp(self) -> None:
        pais = Pais.objects.create(nombre="P", slug="p-prog", codigo_iso="PP")
        sede = Sede.objects.create(nombre="S", slug="s-prog", pais=pais, codigo_pais="PP")
        self.estadio = Estadio.objects.create(nombre="E", slug="e-prog", sede=sede)
        self.pendiente = Seleccion.objects.create(
            nombre="Pendiente",
            slug="clasificado-pendiente",
            codigo_iso="XX",
            clasificada=False,
        )
        self.canada = Seleccion.objects.create(
            nombre="Canadá", slug="canada-prog", codigo_iso="CA", clasificada=True
        )
        self.otro = Seleccion.objects.create(
            nombre="Otro", slug="otro-prog", codigo_iso="OT", clasificada=True
        )
        Grupo.objects.create(nombre="G", slug="g-prog", orden=1)

    def test_m89_local_canada_tras_m73(self):
        Partido.objects.create(
            numero_partido=73,
            fase=Partido.Fase.DIECISEISAVOS,
            seleccion_local=self.otro,
            seleccion_visitante=self.canada,
            estadio=self.estadio,
            estado=Partido.Estado.FINALIZADO,
            goles_local=0,
            goles_visitante=1,
        )
        Partido.objects.create(
            numero_partido=75,
            fase=Partido.Fase.DIECISEISAVOS,
            seleccion_local=self.otro,
            seleccion_visitante=self.pendiente,
            estadio=self.estadio,
        )
        Partido.objects.create(
            numero_partido=89,
            fase=Partido.Fase.OCTAVOS,
            seleccion_local=self.pendiente,
            seleccion_visitante=self.pendiente,
            estadio=self.estadio,
        )
        propagar_eliminatoria_post_r32()
        m89 = Partido.objects.get(numero_partido=89)
        self.assertEqual(m89.seleccion_local.slug, "canada-prog")
        self.assertEqual(m89.seleccion_visitante.slug, "clasificado-pendiente")

        r = resumen_eliminatoria_partido(89, "W73", "W75")
        self.assertEqual(r["seleccion_local_slug"], "canada-prog")


class SenalPropagacionTests(TestCase):
    def setUp(self) -> None:
        pais = Pais.objects.create(nombre="P2", slug="p-sig", codigo_iso="PS")
        sede = Sede.objects.create(nombre="S2", slug="s-sig", pais=pais, codigo_pais="PS")
        self.estadio = Estadio.objects.create(nombre="E2", slug="e-sig", sede=sede)
        self.pendiente = Seleccion.objects.create(
            nombre="Pendiente",
            slug="clasificado-pendiente",
            codigo_iso="XX",
            clasificada=False,
        )
        self.loc = Seleccion.objects.create(
            nombre="Loc", slug="loc-sig", codigo_iso="LS", clasificada=True
        )
        self.vis = Seleccion.objects.create(
            nombre="Vis", slug="vis-sig", codigo_iso="VS", clasificada=True
        )
        self.ganador = Seleccion.objects.create(
            nombre="Win", slug="win-sig", codigo_iso="WS", clasificada=True
        )
        Grupo.objects.create(nombre="G2", slug="g-sig", orden=1)
        Partido.objects.create(
            numero_partido=73,
            fase=Partido.Fase.DIECISEISAVOS,
            seleccion_local=self.loc,
            seleccion_visitante=self.vis,
            estadio=self.estadio,
            estado=Partido.Estado.FINALIZADO,
            goles_local=0,
            goles_visitante=1,
        )
        Partido.objects.create(
            numero_partido=75,
            fase=Partido.Fase.DIECISEISAVOS,
            seleccion_local=self.loc,
            seleccion_visitante=self.vis,
            estadio=self.estadio,
            estado=Partido.Estado.PROGRAMADO,
        )
        Partido.objects.create(
            numero_partido=89,
            fase=Partido.Fase.OCTAVOS,
            seleccion_local=self.pendiente,
            seleccion_visitante=self.pendiente,
            estadio=self.estadio,
        )

    def test_debe_propagar_solo_eliminatorio_finalizado(self):
        p = Partido(
            fase=Partido.Fase.DIECISEISAVOS,
            numero_partido=75,
            estado=Partido.Estado.PROGRAMADO,
            goles_local=1,
            goles_visitante=0,
            seleccion_local=self.loc,
            seleccion_visitante=self.ganador,
        )
        self.assertFalse(debe_propagar_cuadro_por_partido(p))
        p.estado = Partido.Estado.FINALIZADO
        self.assertTrue(debe_propagar_cuadro_por_partido(p))

    def test_no_propaga_empate(self):
        p = Partido(
            fase=Partido.Fase.OCTAVOS,
            numero_partido=90,
            estado=Partido.Estado.FINALIZADO,
            goles_local=1,
            goles_visitante=1,
        )
        self.assertFalse(tiene_marcador_desempatado(p))
        self.assertFalse(debe_propagar_cuadro_por_partido(p))

    def test_senal_actualiza_m89_al_finalizar_m75(self):
        m75 = Partido.objects.get(numero_partido=75)
        m75.seleccion_visitante = self.ganador
        m75.estado = Partido.Estado.FINALIZADO
        m75.goles_local = 1
        m75.goles_visitante = 2
        m75.save()

        m89 = Partido.objects.get(numero_partido=89)
        self.assertEqual(m89.seleccion_local.slug, "vis-sig")
        self.assertEqual(m89.seleccion_visitante.slug, "win-sig")

    def test_senal_propaga_empate_resuelto_por_penaltis(self):
        m75 = Partido.objects.get(numero_partido=75)
        m75.seleccion_visitante = self.ganador
        m75.estado = Partido.Estado.FINALIZADO
        m75.goles_local = 0
        m75.goles_visitante = 0
        m75.penaltis_local = 3
        m75.penaltis_visitante = 4
        m75.hubo_prorroga = True
        m75.save()

        m89 = Partido.objects.get(numero_partido=89)
        self.assertEqual(m89.seleccion_visitante.slug, "win-sig")

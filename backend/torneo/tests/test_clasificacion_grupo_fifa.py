"""Tests del motor de clasificación por grupos (FIFA 2026, head-to-head)."""

from django.test import TestCase

from torneo.clasificacion_grupo_fifa import recalcular_clasificacion_grupo
from torneo.clasificacion_inicial import asegurar_clasificacion_grupos_inicial
from torneo.models import (
    ClasificacionGrupo,
    Estadio,
    Grupo,
    Pais,
    Partido,
    Sede,
    Seleccion,
)


class ClasificacionGrupoFifaTests(TestCase):
    def setUp(self) -> None:
        self.pais = Pais.objects.create(
            nombre="País Test FIFA",
            slug="pais-test-fifa",
            codigo_iso="TF",
        )
        self.sede = Sede.objects.create(
            nombre="Sede Test FIFA",
            slug="sede-test-fifa",
            pais=self.pais,
            codigo_pais="TF",
        )
        self.estadio = Estadio.objects.create(
            nombre="Estadio Test FIFA",
            slug="estadio-test-fifa",
            sede=self.sede,
        )
        self.grupo = Grupo.objects.create(
            nombre="Grupo Test FIFA",
            slug="grupo-test-fifa",
            orden=99,
        )
        self.alpha = Seleccion.objects.create(
            nombre="Alpha Test",
            slug="alpha-test-fifa",
            codigo_iso="at1",
            grupo=self.grupo,
            clasificada=True,
            posicion_ranking_fifa=10,
        )
        self.bravo = Seleccion.objects.create(
            nombre="Bravo Test",
            slug="bravo-test-fifa",
            codigo_iso="bt1",
            grupo=self.grupo,
            clasificada=True,
            posicion_ranking_fifa=20,
        )
        self.charlie = Seleccion.objects.create(
            nombre="Charlie Test",
            slug="charlie-test-fifa",
            codigo_iso="ct1",
            grupo=self.grupo,
            clasificada=True,
            posicion_ranking_fifa=30,
        )
        self.delta = Seleccion.objects.create(
            nombre="Delta Test",
            slug="delta-test-fifa",
            codigo_iso="dt1",
            grupo=self.grupo,
            clasificada=True,
            posicion_ranking_fifa=40,
        )
        asegurar_clasificacion_grupos_inicial()

    def _partido(
        self,
        numero: int,
        local: Seleccion,
        visitante: Seleccion,
        gl: int,
        gv: int,
    ) -> None:
        Partido.objects.create(
            numero_partido=numero,
            fase=Partido.Fase.GRUPOS,
            grupo=self.grupo,
            seleccion_local=local,
            seleccion_visitante=visitante,
            estadio=self.estadio,
            estado=Partido.Estado.FINALIZADO,
            goles_local=gl,
            goles_visitante=gv,
        )

    def test_head_to_head_gana_aunque_peor_dg_general(self) -> None:
        """
        Alpha y Bravo empatan a 6; Alpha ganó el duelo directo.
        Bravo tiene mejor DG global pero debe ir segundo.
        """
        self._partido(9901, self.alpha, self.bravo, 1, 0)
        self._partido(9902, self.charlie, self.alpha, 0, 1)
        self._partido(9903, self.delta, self.alpha, 1, 0)
        self._partido(9904, self.bravo, self.charlie, 2, 0)
        self._partido(9905, self.bravo, self.delta, 2, 0)
        self._partido(9906, self.charlie, self.delta, 0, 0)

        recalcular_clasificacion_grupo(self.grupo)

        filas = {
            c.seleccion_id: c
            for c in ClasificacionGrupo.objects.filter(grupo=self.grupo)
        }
        self.assertEqual(filas[self.alpha.id].posicion, 1)
        self.assertEqual(filas[self.bravo.id].posicion, 2)
        self.assertEqual(filas[self.delta.id].posicion, 3)
        self.assertEqual(filas[self.charlie.id].posicion, 4)
        self.assertEqual(filas[self.alpha.id].puntos, 6)
        self.assertEqual(filas[self.bravo.id].puntos, 6)
        self.assertGreater(
            filas[self.bravo.id].diferencia_goles,
            filas[self.alpha.id].diferencia_goles,
        )

    def test_todos_sin_partidos_posicion_por_dg_y_fifa(self) -> None:
        """Sin partidos finalizados: 0 pts; desempate por FIFA (menor ranking = mejor)."""
        recalcular_clasificacion_grupo(self.grupo)
        filas = list(
            ClasificacionGrupo.objects.filter(grupo=self.grupo).order_by("posicion")
        )
        self.assertEqual(len(filas), 4)
        for f in filas:
            self.assertEqual(f.puntos, 0)
        self.assertEqual(filas[0].seleccion_id, self.alpha.id)

    def test_ranking_mejores_terceros(self) -> None:
        from torneo.ranking_terceros import ranking_mejores_terceros

        self._partido(9901, self.alpha, self.bravo, 1, 0)
        self._partido(9902, self.charlie, self.alpha, 0, 1)
        self._partido(9903, self.delta, self.alpha, 1, 0)
        self._partido(9904, self.bravo, self.charlie, 2, 0)
        self._partido(9905, self.bravo, self.delta, 2, 0)
        self._partido(9906, self.charlie, self.delta, 0, 0)
        recalcular_clasificacion_grupo(self.grupo)

        terceros = ranking_mejores_terceros()
        self.assertEqual(len(terceros), 1)
        self.assertEqual(terceros[0].seleccion_id, self.delta.id)
        self.assertEqual(terceros[0].puntos, 4)

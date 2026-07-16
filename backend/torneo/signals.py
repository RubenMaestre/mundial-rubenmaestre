"""Señales Django — clasificación de grupos y progresión del cuadro eliminatorio."""

from __future__ import annotations

from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from torneo.models import Partido


def _debe_recalcular_grupos(partido: Partido) -> bool:
    return partido.fase == Partido.Fase.GRUPOS and partido.grupo_id is not None


def _debe_propagar_eliminatoria(partido: Partido) -> bool:
    from torneo.progresar_eliminatorias import debe_propagar_cuadro_por_partido

    return debe_propagar_cuadro_por_partido(partido)


@receiver(post_save, sender=Partido)
def recalcular_clasificacion_tras_guardar_partido(
    sender,
    instance: Partido,
    raw: bool = False,
    **kwargs,
) -> None:
    if raw:
        return
    if _debe_recalcular_grupos(instance):
        from torneo.clasificacion_grupo_fifa import recalcular_clasificacion_grupo

        recalcular_clasificacion_grupo(instance.grupo)
    if _debe_propagar_eliminatoria(instance):
        from torneo.progresar_eliminatorias import propagar_cuadro_tras_cambio_eliminatoria

        propagar_cuadro_tras_cambio_eliminatoria(partido_disparador=instance)


@receiver(post_delete, sender=Partido)
def recalcular_clasificacion_tras_borrar_partido(sender, instance: Partido, **kwargs) -> None:
    if _debe_recalcular_grupos(instance):
        from torneo.clasificacion_grupo_fifa import recalcular_clasificacion_grupo

        recalcular_clasificacion_grupo(instance.grupo)
    if instance.fase != Partido.Fase.GRUPOS and instance.numero_partido >= 73:
        from torneo.progresar_eliminatorias import propagar_cuadro_tras_cambio_eliminatoria

        propagar_cuadro_tras_cambio_eliminatoria()

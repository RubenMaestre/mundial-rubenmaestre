"""
Persistencia del cuadro eliminatorio en ``Partido`` (FKs reales).

Fase 0: dieciseisavos M73–M88 desde clasificación + matriz de terceros del torneo real.
Fase 1 (parcial): propagar ganadores ``Wn``/``Ln`` a M89–M104 cuando hay resultados.
"""

from __future__ import annotations

from dataclasses import dataclass

from torneo.dieciseisavos_esquema import (
    DIECISEISAVOS_SLOTS,
    letras_desde_slot_tercero,
    resolver_slot_p1_p2,
    slug_grupo_desde_letra,
)
from torneo.eliminatorias_esquema import ELIMINATORIA_POST_R32_SLOTS, resolver_slot_w_l
from torneo.models import ClasificacionGrupo, Partido, Seleccion

# Combinación real tras fase de grupos Mundial 2026: clasifican 3º de B,D,E,F,I,J,K,L.
# Eliminados: A (Corea), C (Escocia), G (Irán), H (Uruguay).
TERCEROS_HUECO_POR_PARTIDO: dict[int, str] = {
    74: "D",  # Paraguay
    77: "F",  # Suecia
    79: "E",  # Ecuador
    80: "K",  # RD Congo
    81: "B",  # Bosnia
    82: "I",  # Senegal
    85: "J",  # Argelia
    87: "L",  # Ghana
}

GRUPOS_TERCEROS_CLASIFICADOS = frozenset(TERCEROS_HUECO_POR_PARTIDO.values())

# M73 Sudáfrica 0–1 Canadá (2º A vs 2º B).
M73_GOLES_LOCAL = 0
M73_GOLES_VISITANTE = 1


@dataclass
class ResultadoAsignacion:
    numero_partido: int
    local_slug: str
    visitante_slug: str
    actualizado: bool


def _seleccion_pendiente() -> Seleccion | None:
    try:
        return Seleccion.objects.get(slug="clasificado-pendiente")
    except Seleccion.DoesNotExist:
        return None


def _tercero_grupo(letra: str) -> Seleccion | None:
    try:
        fila = ClasificacionGrupo.objects.select_related("seleccion").get(
            grupo__slug=slug_grupo_desde_letra(letra),
            posicion=3,
        )
    except ClasificacionGrupo.DoesNotExist:
        return None
    return fila.seleccion


def _resolver_slot_dieciseisavos(numero: int, slot: str) -> Seleccion | None:
    sel = resolver_slot_p1_p2(slot)
    if sel is not None:
        return sel
    if letras_desde_slot_tercero(slot) is None:
        return None
    letra = TERCEROS_HUECO_POR_PARTIDO.get(numero)
    if not letra:
        return None
    return _tercero_grupo(letra)


def grupos_cerrados() -> bool:
    pendientes = (
        Partido.objects.filter(fase=Partido.Fase.GRUPOS)
        .exclude(estado=Partido.Estado.FINALIZADO)
        .exists()
    )
    return not pendientes


def validar_matriz_terceros() -> list[str]:
    """Comprueba que los 8 terceros asignados están entre los mejores 8 FIFA."""
    from torneo.ranking_terceros import ranking_mejores_terceros

    errores: list[str] = []
    top8 = ranking_mejores_terceros()[:8]
    letras_top8 = {c.grupo.slug.replace("grupo-", "").upper() for c in top8}
    if letras_top8 != GRUPOS_TERCEROS_CLASIFICADOS:
        errores.append(
            f"Combinación de terceros distinta a la esperada: "
            f"top8={sorted(letras_top8)} vs matriz={sorted(GRUPOS_TERCEROS_CLASIFICADOS)}"
        )
    return errores


def resolver_equipos_dieciseisavos(numero: int) -> tuple[Seleccion | None, Seleccion | None]:
    if numero not in DIECISEISAVOS_SLOTS:
        return None, None
    slot_local, slot_visitante, _ = DIECISEISAVOS_SLOTS[numero]
    return (
        _resolver_slot_dieciseisavos(numero, slot_local),
        _resolver_slot_dieciseisavos(numero, slot_visitante),
    )


def asignar_dieciseisavos(*, dry_run: bool = False) -> list[ResultadoAsignacion]:
    """
    Escribe equipos reales en M73–M88. No modifica fechas, estadios ni notas.
    """
    if not grupos_cerrados():
        raise ValueError("Aún hay partidos de grupos sin finalizar.")

    avisos = validar_matriz_terceros()
    if avisos:
        raise ValueError("; ".join(avisos))

    resultados: list[ResultadoAsignacion] = []
    for numero in range(73, 89):
        loc, vis = resolver_equipos_dieciseisavos(numero)
        if loc is None or vis is None:
            raise ValueError(
                f"M{numero}: no se pudo resolver "
                f"({loc.slug if loc else '?'} vs {vis.slug if vis else '?'})"
            )
        partido = Partido.objects.get(numero_partido=numero)
        actualizado = (
            partido.seleccion_local_id != loc.pk
            or partido.seleccion_visitante_id != vis.pk
        )
        if not dry_run and actualizado:
            partido.seleccion_local = loc
            partido.seleccion_visitante = vis
            partido.save(update_fields=["seleccion_local", "seleccion_visitante"])
        resultados.append(
            ResultadoAsignacion(
                numero_partido=numero,
                local_slug=loc.slug,
                visitante_slug=vis.slug,
                actualizado=actualizado,
            )
        )
    return resultados


def marcar_m73_finalizado(*, dry_run: bool = False) -> bool:
    """Sudáfrica 0–1 Canadá (visitante gana)."""
    partido = Partido.objects.select_related("seleccion_local", "seleccion_visitante").get(
        numero_partido=73
    )
    if not dry_run and (
        partido.seleccion_local.slug != "sudafrica"
        or partido.seleccion_visitante.slug != "canada"
    ):
        raise ValueError(
            f"M73 esperaba sudafrica vs canada, tiene "
            f"{partido.seleccion_local.slug} vs {partido.seleccion_visitante.slug}"
        )
    ya = (
        partido.estado == Partido.Estado.FINALIZADO
        and partido.goles_local == M73_GOLES_LOCAL
        and partido.goles_visitante == M73_GOLES_VISITANTE
    )
    if ya:
        return False
    if not dry_run:
        partido.estado = Partido.Estado.FINALIZADO
        partido.goles_local = M73_GOLES_LOCAL
        partido.goles_visitante = M73_GOLES_VISITANTE
        partido.save(update_fields=["estado", "goles_local", "goles_visitante"])
    return True


def propagar_eliminatoria_post_r32(*, dry_run: bool = False) -> list[ResultadoAsignacion]:
    """
    Actualiza FKs en M89–M104 según ``Wn``/``Ln`` resueltos.
    Huecos sin ganador conocido → ``clasificado-pendiente``.
    """
    pendiente = _seleccion_pendiente()
    if pendiente is None:
        return []
    resultados: list[ResultadoAsignacion] = []
    for partido in Partido.objects.filter(numero_partido__in=range(89, 105)).order_by(
        "numero_partido"
    ):
        numero = partido.numero_partido
        slot_local, slot_visitante, _ = ELIMINATORIA_POST_R32_SLOTS[numero]
        loc = resolver_slot_w_l(slot_local) or pendiente
        vis = resolver_slot_w_l(slot_visitante) or pendiente
        actualizado = (
            partido.seleccion_local_id != loc.pk
            or partido.seleccion_visitante_id != vis.pk
        )
        if not dry_run and actualizado:
            partido.seleccion_local = loc
            partido.seleccion_visitante = vis
            partido.save(update_fields=["seleccion_local", "seleccion_visitante"])
        resultados.append(
            ResultadoAsignacion(
                numero_partido=numero,
                local_slug=loc.slug,
                visitante_slug=vis.slug,
                actualizado=actualizado,
            )
        )
    return resultados


def tiene_marcador_desempatado(partido: Partido) -> bool:
    """True si hay ganador (goles o penaltis)."""
    from torneo.resultado_partido import tiene_resultado_desempatado

    return tiene_resultado_desempatado(partido)


def debe_propagar_cuadro_por_partido(partido: Partido) -> bool:
    """Disparar propagación M89+ cuando un eliminatorio queda cerrado con ganador."""
    if partido.fase == Partido.Fase.GRUPOS or partido.numero_partido < 73:
        return False
    if partido.estado != Partido.Estado.FINALIZADO:
        return False
    return tiene_marcador_desempatado(partido)


def propagar_cuadro_tras_cambio_eliminatoria(
    partido_disparador: Partido | None = None,
) -> list[ResultadoAsignacion]:
    """Punto único invocado desde señales Django."""
    resultados = propagar_eliminatoria_post_r32()
    numero = partido_disparador.numero_partido if partido_disparador else None
    from torneo.api_football_post_propagacion import programar_api_tras_propagacion

    programar_api_tras_propagacion(
        resultados=resultados,
        numero_disparador=numero,
    )
    return resultados

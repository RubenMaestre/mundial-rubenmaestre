"""Vistas API REST del torneo."""

from __future__ import annotations

from datetime import timedelta

from django.db.models import Prefetch, Q, QuerySet
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework import generics
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .dieciseisavos_esquema import DIECISEISAVOS_SLOTS, resumen_resolucion_partido
from .eliminatorias_esquema import ELIMINATORIA_POST_R32_SLOTS, resumen_eliminatoria_partido
from .esquema_calendario import fusionar_equipos_partido_en_resumen
from .models import (
    ClasificacionGrupo,
    EsquemaCruceDieciseisavos,
    EsquemaCruceEliminatoria,
    Estadio,
    Grupo,
    Jugador,
    Pais,
    Partido,
    Sede,
    Seleccion,
    SeleccionUltimosExternosCache,
)
from .serializers import (
    ClasificacionGrupoSerializer,
    EstadioDetalleSerializer,
    EstadioListaSerializer,
    GrupoSerializer,
    JugadorFichaSerializer,
    PartidoDetalleSerializer,
    PartidoListaSerializer,
    SedeDetalleSerializer,
    SedeListaSerializer,
    SeleccionDetalleSerializer,
    SeleccionListaSerializer,
)
from .data_room_insights import construir_data_room_insights
from .stats_desde_snapshots import (
    acumulado_torneo_por_api_football_id,
    listado_disciplina_seleccion_torneo,
    listado_goleadores_seleccion_torneo,
    ranking_data_room_jugadores_torneo,
)
from .agregados_grupo_clasificacion import hub_rankings_grupo
from .agregados_home import partidos_jugados_count, resumen_grupos_home
from .ticker_query import pool_partidos_ticker_queryset

ULTIMOS_EXTERNO_CACHE_TTL = timedelta(hours=6)
ULTIMOS_EXTERNO_FETCH_LAST = 24


def _filtrar_partidos(solicitud: Request, queryset: QuerySet[Partido]) -> QuerySet[Partido]:
    """Aplica filtros de query string sobre partidos."""
    fecha = solicitud.query_params.get("fecha")
    if fecha:
        fecha_parsed = parse_date(fecha)
        if fecha_parsed:
            queryset = queryset.filter(fecha_hora_espana__date=fecha_parsed)

    grupo_slug = solicitud.query_params.get("grupo")
    if grupo_slug:
        queryset = queryset.filter(grupo__slug=grupo_slug)

    seleccion_slug = solicitud.query_params.get("seleccion")
    if seleccion_slug:
        queryset = queryset.filter(
            Q(seleccion_local__slug=seleccion_slug)
            | Q(seleccion_visitante__slug=seleccion_slug)
        )

    if solicitud.query_params.get("espana", "").lower() in ("1", "true", "si", "sí"):
        queryset = queryset.filter(
            Q(seleccion_local__codigo_iso__iexact="ES")
            | Q(seleccion_visitante__codigo_iso__iexact="ES")
        )

    estado = solicitud.query_params.get("estado")
    if estado:
        queryset = queryset.filter(estado=estado)

    fase = solicitud.query_params.get("fase")
    if fase:
        queryset = queryset.filter(fase=fase)

    if solicitud.query_params.get("proximos", "").lower() in ("1", "true", "si", "sí"):
        ahora = timezone.now()
        queryset = queryset.filter(
            estado=Partido.Estado.PROGRAMADO,
            fecha_hora_espana__gt=ahora,
        )

    return queryset


class VistaResumenTorneo(APIView):
    """Contadores del torneo para UI (command strip, estados vacíos)."""

    def get(self, _solicitud: Request) -> Response:
        g_goles, g_tarj = resumen_grupos_home()
        return Response(
            {
                "paises": Pais.objects.count(),
                "selecciones": Seleccion.objects.filter(clasificada=True).count(),
                "grupos": Grupo.objects.count(),
                "sedes": Sede.objects.filter(activa=True).count(),
                "estadios": Estadio.objects.filter(activo=True).count(),
                "partidos": Partido.objects.count(),
                "partidos_en_directo": Partido.objects.filter(
                    estado=Partido.Estado.EN_DIRECTO
                ).count(),
                "partidos_jugados": partidos_jugados_count(),
                "grupo_max_goles": g_goles,
                "grupo_max_tarjetas": g_tarj,
            }
        )


class ListaSedes(generics.ListAPIView):
    """Sedes mundialistas (ciudad/región) — ideal para mapa y contexto turístico."""

    serializer_class = SedeListaSerializer

    def get_queryset(self) -> QuerySet[Sede]:
        estadios_activos = Estadio.objects.filter(activo=True).order_by("nombre")
        return (
            Sede.objects.filter(activa=True)
            .select_related("pais")
            .prefetch_related(Prefetch("estadios", queryset=estadios_activos))
            .order_by("nombre")
        )


class DetalleSede(generics.RetrieveAPIView):
    serializer_class = SedeDetalleSerializer
    lookup_field = "slug"

    def get_queryset(self) -> QuerySet[Sede]:
        estadios_activos = Estadio.objects.filter(activo=True).order_by("nombre")
        return Sede.objects.select_related("pais").prefetch_related(
            Prefetch("estadios", queryset=estadios_activos),
        )


class ListaEstadios(generics.ListAPIView):
    """Recintos deportivos (con datos de su sede)."""

    serializer_class = EstadioListaSerializer

    def get_queryset(self) -> QuerySet[Estadio]:
        return (
            Estadio.objects.filter(activo=True)
            .select_related("sede", "sede__pais")
            .order_by("nombre")
        )


class DetalleEstadio(generics.RetrieveAPIView):
    serializer_class = EstadioDetalleSerializer
    lookup_field = "slug"

    def get_queryset(self) -> QuerySet[Estadio]:
        return Estadio.objects.select_related("sede", "sede__pais")


class ListaSelecciones(generics.ListAPIView):
    serializer_class = SeleccionListaSerializer

    def get_queryset(self) -> QuerySet[Seleccion]:
        queryset = (
            Seleccion.objects.filter(clasificada=True)
            .select_related("grupo")
            .order_by("nombre")
        )
        grupo_slug = self.request.query_params.get("grupo")
        if grupo_slug:
            queryset = queryset.filter(grupo__slug=grupo_slug)
        confederacion = self.request.query_params.get("confederacion")
        if confederacion:
            queryset = queryset.filter(confederacion__iexact=confederacion)
        return queryset


class VistaUltimosExternosSeleccion(APIView):
    """
    Últimos partidos reales del equipo vía API-Football (``fixtures?team=&last=``).

    Respuesta enriquecida: fecha/hora, marcador, competición, tipo (amistoso /
    torneo según ``league``) y caché en BD (TTL 6 h) para las 48 selecciones.
    """

    def get(self, _request: Request, slug: str) -> Response:
        from django.conf import settings

        from .api_football import (
            normalizar_ultimos_fixtures_respuesta,
            obtener_ultimos_fixtures_equipo,
        )

        sel = Seleccion.objects.filter(slug=slug).first()
        if sel is None or sel.api_football_team_id is None:
            return Response({"fuente": "none", "items": [], "desde_cache": False})
        api_key = (getattr(settings, "APIFOOTBALL_KEY", None) or "").strip()
        if not api_key:
            return Response({"fuente": "sin_clave", "items": [], "desde_cache": False})

        ahora = timezone.now()
        cache_row = SeleccionUltimosExternosCache.objects.filter(seleccion=sel).first()
        if (
            cache_row
            and isinstance(cache_row.items, list)
            and len(cache_row.items) > 0
            and cache_row.actualizado_en is not None
            and ahora - cache_row.actualizado_en < ULTIMOS_EXTERNO_CACHE_TTL
        ):
            return Response(
                {
                    "fuente": "api_football",
                    "items": cache_row.items,
                    "desde_cache": True,
                    "actualizado_en": cache_row.actualizado_en.isoformat(),
                }
            )

        try:
            raw = obtener_ultimos_fixtures_equipo(
                team_id=int(sel.api_football_team_id),
                last=ULTIMOS_EXTERNO_FETCH_LAST,
                api_key=api_key,
            )
        except Exception:
            if cache_row and isinstance(cache_row.items, list) and cache_row.items:
                return Response(
                    {
                        "fuente": "api_football",
                        "items": cache_row.items,
                        "desde_cache": True,
                        "actualizado_en": cache_row.actualizado_en.isoformat()
                        if cache_row.actualizado_en
                        else None,
                        "degradado": True,
                    }
                )
            return Response({"fuente": "error", "items": [], "desde_cache": False})

        items = normalizar_ultimos_fixtures_respuesta(
            raw, int(sel.api_football_team_id), max_items=5
        )
        obj, _ = SeleccionUltimosExternosCache.objects.update_or_create(
            seleccion=sel,
            defaults={"items": items},
        )
        return Response(
            {
                "fuente": "api_football",
                "items": items,
                "desde_cache": False,
                "actualizado_en": obj.actualizado_en.isoformat(),
            }
        )


class DetalleSeleccion(generics.RetrieveAPIView):
    serializer_class = SeleccionDetalleSerializer
    lookup_field = "slug"

    def get_queryset(self) -> QuerySet[Seleccion]:
        jug_qs = Jugador.objects.filter(activo=True).order_by("dorsal", "nombre")
        return Seleccion.objects.select_related("grupo").prefetch_related(
            Prefetch("jugadores", queryset=jug_qs),
        )


class DetalleJugadorSeleccion(generics.RetrieveAPIView):
    """Detalle de un jugador dentro de una selección (slug + id interno Django)."""

    serializer_class = JugadorFichaSerializer
    lookup_field = "id"
    lookup_url_kwarg = "jugador_id"

    def get_queryset(self) -> QuerySet[Jugador]:
        slug = self.kwargs["slug"]
        return Jugador.objects.filter(
            seleccion__slug=slug,
            activo=True,
        ).select_related("seleccion", "seleccion__grupo")

    def get_serializer_context(self) -> dict:
        ctx = super().get_serializer_context()
        slug = self.kwargs.get("slug")
        if slug:
            sel = Seleccion.objects.filter(slug=slug).first()
            if sel is not None:
                ctx["jugador_stats_map"] = acumulado_torneo_por_api_football_id(sel)
        return ctx


class ListaGrupos(generics.ListAPIView):
    serializer_class = GrupoSerializer
    queryset = Grupo.objects.all().order_by("orden", "nombre")


class DetalleGrupo(generics.RetrieveAPIView):
    serializer_class = GrupoSerializer
    lookup_field = "slug"
    queryset = Grupo.objects.all()


class ListaPartidos(generics.ListAPIView):
    serializer_class = PartidoListaSerializer

    def get_queryset(self) -> QuerySet[Partido]:
        queryset = Partido.objects.select_related(
            "seleccion_local",
            "seleccion_visitante",
            "estadio",
            "estadio__sede",
            "grupo",
            "snapshot_api_football",
        )
        queryset = _filtrar_partidos(self.request, queryset)
        return queryset.order_by("fecha_hora_espana", "numero_partido")


def _queryset_partido_detalle() -> QuerySet[Partido]:
    return Partido.objects.select_related(
        "seleccion_local",
        "seleccion_visitante",
        "estadio",
        "estadio__sede",
        "grupo",
        "snapshot_api_football",
    )


class DetallePartido(generics.RetrieveAPIView):
    serializer_class = PartidoDetalleSerializer

    def get_queryset(self) -> QuerySet[Partido]:
        return _queryset_partido_detalle()


class DetallePartidoPorNumero(generics.RetrieveAPIView):
    serializer_class = PartidoDetalleSerializer
    lookup_field = "numero_partido"
    lookup_url_kwarg = "numero"

    def get_queryset(self) -> QuerySet[Partido]:
        return _queryset_partido_detalle()


class TickerPartidos(APIView):
    """
    Partidos para el match ticker del header.

    - En directo: todos los partidos en vivo (no finalizados), prioridad global.
    - Resto: cola desde el pool (jornadas de grupos según umbral, luego eliminatorias);
      solo programados y aplazados; nunca finalizados.
    """

    def get(self, solicitud: Request) -> Response:
        try:
            limite = int(solicitud.query_params.get("limite", 15))
        except ValueError:
            limite = 15
        limite = max(1, min(limite, 50))

        rel = (
            "seleccion_local",
            "seleccion_visitante",
            "estadio",
            "estadio__sede",
            "grupo",
            "snapshot_api_football",
        )

        en_vivo = list(
            Partido.objects.select_related(*rel)
            .filter(estado=Partido.Estado.EN_DIRECTO)
            .order_by("fecha_hora_espana", "numero_partido")[:limite]
        )
        ids_vivo = {p.pk for p in en_vivo}
        restantes = limite - len(en_vivo)

        cola: list[Partido] = []
        if restantes > 0:
            pool = pool_partidos_ticker_queryset().select_related(*rel)
            if ids_vivo:
                pool = pool.exclude(pk__in=ids_vivo)
            cola = list(
                pool.filter(
                    estado__in=[
                        Partido.Estado.PROGRAMADO,
                        Partido.Estado.APLAZADO,
                    ]
                )
                .order_by("fecha_hora_espana", "numero_partido")[:restantes]
            )

        partidos = en_vivo + cola
        serializer = PartidoListaSerializer(partidos, many=True)
        return Response({"partidos": serializer.data, "total": len(partidos)})


class ListaClasificacion(generics.ListAPIView):
    serializer_class = ClasificacionGrupoSerializer

    def get_queryset(self) -> QuerySet[ClasificacionGrupo]:
        queryset = ClasificacionGrupo.objects.select_related(
            "grupo",
            "seleccion",
        ).order_by("grupo__orden", "posicion", "seleccion__nombre")
        grupo_slug = self.request.query_params.get("grupo")
        if grupo_slug:
            queryset = queryset.filter(grupo__slug=grupo_slug)
        return queryset


class VistaEsquemaDieciseisavos(APIView):
    """
    Esquema FIFA de dieciseisavos (M73–M88): slots ``P1:``/``P2:``/``T:`` y resolución parcial.

    Los huecos ``T:`` sin matriz FIFA exponen candidatos por letras; si el ``Partido`` en BD
    ya tiene equipos asignados, esos slugs prevalecen en la respuesta.
    """

    def get(self, _solicitud: Request) -> Response:
        partidos = (
            Partido.objects.filter(numero_partido__gte=73, numero_partido__lte=88)
            .select_related("seleccion_local", "seleccion_visitante")
            .order_by("numero_partido")
        )
        por_numero = {p.numero_partido: p for p in partidos}
        filas: list[dict] = []
        for n in range(73, 89):
            p = por_numero.get(n)
            if p is not None:
                try:
                    esq = p.esquema_dieciseisavos
                except EsquemaCruceDieciseisavos.DoesNotExist:
                    sl, sv, txt = DIECISEISAVOS_SLOTS[n]
                    esquema_en_bd = False
                else:
                    sl, sv, txt = esq.slot_local, esq.slot_visitante, esq.texto_calendario
                    esquema_en_bd = True
            else:
                sl, sv, txt = DIECISEISAVOS_SLOTS[n]
                esquema_en_bd = False
            res = resumen_resolucion_partido(n, sl, sv)
            res["texto_calendario"] = txt
            res["esquema_persistido"] = esquema_en_bd
            fusionar_equipos_partido_en_resumen(res, p)
            filas.append(res)
        return Response(
            {
                "partidos": filas,
                "notas": {
                    "terceros": (
                        "Sin equipos en BD, los huecos T: solo listan candidatos por letras. "
                        "Cuando el partido tiene selecciones asignadas en calendario, se devuelven "
                        "esos slugs (p. ej. tras volcar dieciseisavos)."
                    ),
                },
            }
        )


class VistaEsquemaEliminatoriaPostR32(APIView):
    """
    Esquema FIFA M89–M104: slots ``Wn`` (ganador del partido n) y ``Ln`` (perdedor, M103).

    Los slugs de selección se rellenan cuando los partidos referenciados están finalizados
    con marcador desempatado.
    """

    def get(self, _solicitud: Request) -> Response:
        partidos = (
            Partido.objects.filter(numero_partido__gte=89, numero_partido__lte=104)
            .select_related("seleccion_local", "seleccion_visitante")
            .order_by("numero_partido")
        )
        por_numero = {p.numero_partido: p for p in partidos}
        filas: list[dict] = []
        for n in range(89, 105):
            p = por_numero.get(n)
            if p is not None:
                try:
                    esq = p.esquema_eliminatoria
                except EsquemaCruceEliminatoria.DoesNotExist:
                    sl, sv, txt = ELIMINATORIA_POST_R32_SLOTS[n]
                    esquema_en_bd = False
                else:
                    sl, sv, txt = esq.slot_local, esq.slot_visitante, esq.texto_calendario
                    esquema_en_bd = True
            else:
                sl, sv, txt = ELIMINATORIA_POST_R32_SLOTS[n]
                esquema_en_bd = False
            res = resumen_eliminatoria_partido(n, sl, sv)
            res["texto_calendario"] = txt
            res["esquema_persistido"] = esquema_en_bd
            fusionar_equipos_partido_en_resumen(res, p)
            filas.append(res)
        return Response(
            {
                "partidos": filas,
                "notas": {
                    "fuente": (
                        "Cuadro FIFA 2026: octavos M89–M96, cuartos M97–M100, semis M101–M102, "
                        "M103 tercer puesto, M104 final (slots Wn/Ln en torneo.eliminatorias_esquema)."
                    ),
                },
            }
        )


class VistaDataRoomGoleadores(APIView):
    """Rankings de jugadores del torneo: goles, asistencias y tarjetas (snapshots ``fixtures/players``)."""

    def get(self, _solicitud: Request) -> Response:
        return Response(ranking_data_room_jugadores_torneo())


class VistaDataRoomInsights(APIView):
    """Métricas agregadas tipo data room (jugadores, selecciones, partidos, grupos)."""

    def get(self, _solicitud: Request) -> Response:
        return Response(construir_data_room_insights())


class VistaHubGrupoClasificacion(APIView):
    """
    Hub de clasificación por grupo: goleadores, asistentes y disciplina
    (snapshots ``fixtures/players``, solo partidos de fase de grupos del grupo).
    """

    def get(self, solicitud: Request, slug: str) -> Response:
        try:
            limite = int(solicitud.query_params.get("limite", 10))
        except ValueError:
            limite = 10
        return Response(hub_rankings_grupo(slug, limite=limite))


class VistaGoleadoresTorneoSeleccion(APIView):
    """Goleadores y disciplina (tarjetas) de una selección en el torneo — mismos snapshots que la plantilla."""

    def get(self, solicitud: Request, slug: str) -> Response:
        sel = get_object_or_404(Seleccion, slug=slug, clasificada=True)
        try:
            limite = int(solicitud.query_params.get("limite", 40))
        except ValueError:
            limite = 40
        return Response(
            {
                "seleccion": {"slug": sel.slug, "nombre": sel.nombre},
                "goleadores": listado_goleadores_seleccion_torneo(sel, limite=limite),
                "disciplina": listado_disciplina_seleccion_torneo(sel, limite=limite),
            }
        )

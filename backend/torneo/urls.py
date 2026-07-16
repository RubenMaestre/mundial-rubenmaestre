"""Rutas API del torneo (prefijo /api/ en urls raíz)."""

from django.urls import path

from . import vistas_api

urlpatterns = [
    path("torneo/resumen/", vistas_api.VistaResumenTorneo.as_view(), name="api_torneo_resumen"),
    path(
        "torneo/data-room/goleadores/",
        vistas_api.VistaDataRoomGoleadores.as_view(),
        name="api_data_room_goleadores",
    ),
    path(
        "torneo/data-room/insights/",
        vistas_api.VistaDataRoomInsights.as_view(),
        name="api_data_room_insights",
    ),
    path("sedes/", vistas_api.ListaSedes.as_view(), name="api_sedes_lista"),
    path(
        "sedes/<slug:slug>/",
        vistas_api.DetalleSede.as_view(),
        name="api_sede_detalle",
    ),
    path("estadios/", vistas_api.ListaEstadios.as_view(), name="api_estadios_lista"),
    path(
        "estadios/<slug:slug>/",
        vistas_api.DetalleEstadio.as_view(),
        name="api_estadio_detalle",
    ),
    path(
        "selecciones/",
        vistas_api.ListaSelecciones.as_view(),
        name="api_selecciones_lista",
    ),
    path(
        "selecciones/<slug:slug>/jugadores/<int:jugador_id>/",
        vistas_api.DetalleJugadorSeleccion.as_view(),
        name="api_seleccion_jugador_detalle",
    ),
    path(
        "selecciones/<slug:slug>/goleadores-torneo/",
        vistas_api.VistaGoleadoresTorneoSeleccion.as_view(),
        name="api_seleccion_goleadores_torneo",
    ),
    path(
        "selecciones/<slug:slug>/ultimos-partidos-externos/",
        vistas_api.VistaUltimosExternosSeleccion.as_view(),
        name="api_seleccion_ultimos_externos",
    ),
    path(
        "selecciones/<slug:slug>/",
        vistas_api.DetalleSeleccion.as_view(),
        name="api_seleccion_detalle",
    ),
    path("grupos/", vistas_api.ListaGrupos.as_view(), name="api_grupos_lista"),
    path(
        "grupos/<slug:slug>/hub-clasificacion/",
        vistas_api.VistaHubGrupoClasificacion.as_view(),
        name="api_grupo_hub_clasificacion",
    ),
    path(
        "grupos/<slug:slug>/",
        vistas_api.DetalleGrupo.as_view(),
        name="api_grupo_detalle",
    ),
    path("partidos/", vistas_api.ListaPartidos.as_view(), name="api_partidos_lista"),
    path(
        "partidos/ticker/",
        vistas_api.TickerPartidos.as_view(),
        name="api_partidos_ticker",
    ),
    path(
        "partidos/numero/<int:numero>/",
        vistas_api.DetallePartidoPorNumero.as_view(),
        name="api_partido_por_numero",
    ),
    path(
        "partidos/<int:pk>/",
        vistas_api.DetallePartido.as_view(),
        name="api_partido_detalle",
    ),
    path(
        "clasificacion/",
        vistas_api.ListaClasificacion.as_view(),
        name="api_clasificacion_lista",
    ),
    path(
        "torneo/dieciseisavos/esquema/",
        vistas_api.VistaEsquemaDieciseisavos.as_view(),
        name="api_torneo_dieciseisavos_esquema",
    ),
    path(
        "torneo/eliminacion/esquema/",
        vistas_api.VistaEsquemaEliminatoriaPostR32.as_view(),
        name="api_torneo_eliminacion_esquema",
    ),
]

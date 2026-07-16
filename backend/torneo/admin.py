"""Registro en Django Admin de los modelos del torneo."""

from __future__ import annotations

from django.contrib import admin

from .models import (
    Ciudad,
    ClasificacionGrupo,
    EsquemaCruceDieciseisavos,
    EsquemaCruceEliminatoria,
    Estadio,
    Grupo,
    Jugador,
    Pais,
    Partido,
    PartidoSnapshotApiFootball,
    Sede,
    Seleccion,
    SeleccionUltimosExternosCache,
)


class ClasificacionGrupoInline(admin.TabularInline):
    model = ClasificacionGrupo
    extra = 0
    fields = (
        "seleccion",
        "posicion",
        "partidos_jugados",
        "ganados",
        "empatados",
        "perdidos",
        "goles_favor",
        "goles_contra",
        "diferencia_goles",
        "puntos",
    )
    readonly_fields = ("diferencia_goles",)
    autocomplete_fields = ("seleccion",)


class EstadioInline(admin.StackedInline):
    model = Estadio
    extra = 0
    fields = (
        "nombre",
        "slug",
        "nombre_fifa",
        "ciudad",
        "capacidad",
        "es_sede_final",
        "fase_maxima",
        "activo",
    )
    prepopulated_fields = {"slug": ("nombre",)}
    show_change_link = True


@admin.register(Pais)
class PaisAdmin(admin.ModelAdmin):
    list_display = ("nombre", "codigo_iso", "slug", "zona_horaria_principal")
    search_fields = ("nombre", "codigo_iso", "slug")
    prepopulated_fields = {"slug": ("nombre",)}


@admin.register(Ciudad)
class CiudadAdmin(admin.ModelAdmin):
    list_display = ("nombre", "pais", "slug", "zona_horaria")
    list_filter = ("pais",)
    search_fields = ("nombre", "slug", "pais__nombre")
    prepopulated_fields = {"slug": ("nombre",)}
    autocomplete_fields = ("pais",)


@admin.register(Sede)
class SedeAdmin(admin.ModelAdmin):
    list_display = (
        "nombre",
        "ciudad_principal",
        "pais",
        "codigo_pais",
        "zona_horaria",
        "activa",
        "slug",
    )
    list_filter = ("pais", "activa")
    search_fields = (
        "nombre",
        "slug",
        "ciudad_principal",
        "ciudad_estadio",
        "region_estado",
    )
    prepopulated_fields = {"slug": ("nombre",)}
    autocomplete_fields = ("pais",)
    inlines = (EstadioInline,)
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "nombre",
                    "slug",
                    "activa",
                ),
            },
        ),
        (
            "Ubicación",
            {
                "fields": (
                    "pais",
                    "codigo_pais",
                    "ciudad_principal",
                    "ciudad_estadio",
                    "region_estado",
                    "latitud",
                    "longitud",
                    "zona_horaria",
                ),
            },
        ),
        (
            "Contenido",
            {
                "fields": (
                    "imagen_principal",
                    "descripcion",
                    "contexto_mundialista",
                    "clima_general",
                ),
            },
        ),
    )


@admin.register(Estadio)
class EstadioAdmin(admin.ModelAdmin):
    list_display = (
        "nombre",
        "sede",
        "ciudad",
        "capacidad",
        "fase_maxima",
        "es_sede_final",
        "activo",
        "slug",
    )
    list_filter = ("sede__pais", "fase_maxima", "es_sede_final", "activo")
    search_fields = (
        "nombre",
        "nombre_fifa",
        "slug",
        "ciudad",
        "sede__nombre",
    )
    prepopulated_fields = {"slug": ("nombre",)}
    autocomplete_fields = ("sede",)
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "nombre",
                    "slug",
                    "nombre_fifa",
                    "sede",
                    "activo",
                ),
            },
        ),
        (
            "Recinto",
            {
                "fields": (
                    "ciudad",
                    "direccion",
                    "capacidad",
                    "latitud",
                    "longitud",
                    "anio_inauguracion",
                    "superficie",
                    "equipo_local",
                    "imagen_principal",
                ),
            },
        ),
        (
            "Mundial 2026",
            {
                "fields": (
                    "es_sede_inaugural",
                    "es_sede_final",
                    "fase_maxima",
                ),
            },
        ),
        (
            "Contenido",
            {
                "fields": (
                    "descripcion",
                    "curiosidades",
                ),
            },
        ),
    )


class JugadorInline(admin.TabularInline):
    model = Jugador
    extra = 0
    fields = (
        "api_football_id",
        "nombre",
        "edad",
        "dorsal",
        "posicion",
        "es_capitan",
        "caps",
        "activo",
    )
    readonly_fields = ("api_football_id",)
    ordering = ("dorsal", "nombre")
    show_change_link = True


@admin.register(Jugador)
class JugadorAdmin(admin.ModelAdmin):
    list_display = ("nombre", "seleccion", "dorsal", "posicion", "edad", "activo")
    list_filter = ("seleccion", "activo", "posicion")
    search_fields = ("nombre", "seleccion__nombre", "seleccion__slug")
    autocomplete_fields = ("seleccion",)


@admin.register(Grupo)
class GrupoAdmin(admin.ModelAdmin):
    list_display = ("nombre", "orden", "slug")
    search_fields = ("nombre", "slug")
    prepopulated_fields = {"slug": ("nombre",)}
    ordering = ("orden", "nombre")
    inlines = (ClasificacionGrupoInline,)


@admin.register(Seleccion)
class SeleccionAdmin(admin.ModelAdmin):
    inlines = (JugadorInline,)
    list_display = (
        "nombre",
        "codigo_iso",
        "confederacion",
        "continente",
        "grupo",
        "posicion_ranking_fifa",
        "puntos_ranking_fifa",
        "valor_mercado_millones_eur",
        "api_football_team_id",
        "pais_anfitrion",
        "clasificada",
    )
    list_filter = (
        "confederacion",
        "continente",
        "grupo",
        "pais_anfitrion",
        "clasificada",
    )
    search_fields = (
        "nombre",
        "nombre_oficial",
        "codigo_iso",
        "codigo_fifa",
        "slug",
    )
    prepopulated_fields = {"slug": ("nombre",)}
    autocomplete_fields = ("grupo",)
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "nombre",
                    "slug",
                    "nombre_oficial",
                    "codigo_iso",
                    "codigo_fifa",
                    "bandera",
                ),
            },
        ),
        (
            "Torneo",
            {
                "fields": (
                    "confederacion",
                    "continente",
                    "grupo",
                    "clasificada",
                    "pais_anfitrion",
                    "posicion_ranking_fifa",
                    "puntos_ranking_fifa",
                    "valor_mercado_millones_eur",
                    "entrenador",
                    "api_football_team_id",
                ),
            },
        ),
        (
            "Identidad visual",
            {
                "fields": (
                    "color_primario",
                    "color_secundario",
                ),
            },
        ),
        (
            "Contenido",
            {
                "fields": (
                    "descripcion",
                    "historial_mundialista",
                    "historial_mundial_stats",
                ),
            },
        ),
    )


class PartidoSnapshotApiFootballInline(admin.StackedInline):
    model = PartidoSnapshotApiFootball
    fk_name = "partido"
    extra = 0
    max_num = 1
    can_delete = False
    fields = (
        "fixture_id",
        "fetched_at",
        "estado_api",
        "momento_fin_detectado",
    )
    readonly_fields = ("fetched_at",)


@admin.register(Partido)
class PartidoAdmin(admin.ModelAdmin):
    inlines = (PartidoSnapshotApiFootballInline,)
    list_display = (
        "numero_partido",
        "seleccion_local",
        "seleccion_visitante",
        "fase",
        "grupo",
        "jornada",
        "estado",
        "api_football_fixture_id",
        "api_football_sync_activa",
        "tv_rtve_abierto",
        "fecha_hora_espana",
        "estadio",
    )
    list_filter = ("fase", "estado", "grupo", "tv_rtve_abierto", "estadio__sede__pais")
    search_fields = (
        "seleccion_local__nombre",
        "seleccion_visitante__nombre",
        "estadio__nombre",
        "tv_espana",
    )
    date_hierarchy = "fecha_hora_espana"
    autocomplete_fields = (
        "grupo",
        "seleccion_local",
        "seleccion_visitante",
        "estadio",
    )
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "numero_partido",
                    "fase",
                    "grupo",
                    "jornada",
                    "estado",
                ),
            },
        ),
        (
            "Equipos y sede",
            {
                "fields": (
                    "seleccion_local",
                    "seleccion_visitante",
                    "estadio",
                ),
            },
        ),
        (
            "Horarios",
            {
                "fields": (
                    "fecha_hora_local",
                    "fecha_hora_espana",
                ),
            },
        ),
        (
            "Resultado y difusión",
            {
                "fields": (
                    "goles_local",
                    "goles_visitante",
                    "hubo_prorroga",
                    "penaltis_local",
                    "penaltis_visitante",
                    "tv_espana",
                    "tv_rtve_abierto",
                    "notas",
                ),
            },
        ),
        (
            "API-Football (snapshot)",
            {
                "fields": (
                    "api_football_fixture_id",
                    "api_football_ultima_sync",
                    "api_football_sync_activa",
                ),
            },
        ),
    )


@admin.register(ClasificacionGrupo)
class ClasificacionGrupoAdmin(admin.ModelAdmin):
    list_display = (
        "grupo",
        "seleccion",
        "posicion",
        "puntos",
        "partidos_jugados",
        "diferencia_goles",
        "fair_play_acumulado",
    )
    list_filter = ("grupo",)
    search_fields = ("seleccion__nombre", "grupo__nombre")
    autocomplete_fields = ("grupo", "seleccion")
    readonly_fields = ("diferencia_goles",)


@admin.register(EsquemaCruceDieciseisavos)
class EsquemaCruceDieciseisavosAdmin(admin.ModelAdmin):
    list_display = ("partido", "slot_local", "slot_visitante")
    search_fields = ("slot_local", "slot_visitante", "texto_calendario")
    raw_id_fields = ("partido",)


@admin.register(EsquemaCruceEliminatoria)
class EsquemaCruceEliminatoriaAdmin(admin.ModelAdmin):
    list_display = ("partido", "slot_local", "slot_visitante")
    search_fields = ("slot_local", "slot_visitante", "texto_calendario")
    raw_id_fields = ("partido",)


@admin.register(SeleccionUltimosExternosCache)
class SeleccionUltimosExternosCacheAdmin(admin.ModelAdmin):
    list_display = ("seleccion", "actualizado_en", "num_items")
    search_fields = ("seleccion__nombre", "seleccion__slug")
    readonly_fields = ("actualizado_en", "items")
    raw_id_fields = ("seleccion",)

    @admin.display(description="Nº partidos")
    def num_items(self, obj: SeleccionUltimosExternosCache) -> int:
        if isinstance(obj.items, list):
            return len(obj.items)
        return 0

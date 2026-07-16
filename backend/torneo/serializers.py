"""Serializers REST del torneo."""

from __future__ import annotations

from typing import Any

from django.core.exceptions import ObjectDoesNotExist
from rest_framework import serializers

from .cabecera_partido import estado_short_desde_payload, texto_cronometro_desde_cabecera
from .goles_desde_eventos import goles_tarjeta_desde_eventos
from .models import (
    Ciudad,
    ClasificacionGrupo,
    Estadio,
    Grupo,
    Jugador,
    Pais,
    Partido,
    PartidoSnapshotApiFootball,
    Sede,
    Seleccion,
)


class PaisSerializer(serializers.ModelSerializer):
    class Meta:
        model = Pais
        fields = (
            "id",
            "nombre",
            "slug",
            "codigo_iso",
            "bandera",
            "zona_horaria_principal",
        )


class CiudadSerializer(serializers.ModelSerializer):
    pais = PaisSerializer(read_only=True)

    class Meta:
        model = Ciudad
        fields = (
            "id",
            "nombre",
            "slug",
            "pais",
            "latitud",
            "longitud",
            "zona_horaria",
            "descripcion",
            "imagen",
        )


class EstadioResumenSerializer(serializers.ModelSerializer):
    """Recinto principal enlazado a una sede (listados y mapa)."""

    class Meta:
        model = Estadio
        fields = (
            "id",
            "nombre",
            "slug",
            "nombre_fifa",
            "ciudad",
            "direccion",
            "capacidad",
            "latitud",
            "longitud",
            "anio_inauguracion",
            "superficie",
            "equipo_local",
            "imagen_principal",
            "descripcion",
            "curiosidades",
            "es_sede_inaugural",
            "es_sede_final",
            "fase_maxima",
        )


class SedeListaSerializer(serializers.ModelSerializer):
    pais_nombre = serializers.CharField(source="pais.nombre", read_only=True)
    pais_codigo_iso = serializers.CharField(source="codigo_pais", read_only=True)
    estadio_slug = serializers.SerializerMethodField()
    estadio_nombre = serializers.SerializerMethodField()
    estadio_capacidad = serializers.SerializerMethodField()
    estadio_imagen = serializers.SerializerMethodField()
    es_sede_final = serializers.SerializerMethodField()
    es_sede_inaugural = serializers.SerializerMethodField()
    fase_maxima = serializers.SerializerMethodField()

    class Meta:
        model = Sede
        fields = (
            "id",
            "nombre",
            "slug",
            "ciudad_principal",
            "ciudad_estadio",
            "region_estado",
            "pais_nombre",
            "codigo_pais",
            "pais_codigo_iso",
            "latitud",
            "longitud",
            "zona_horaria",
            "descripcion",
            "imagen_principal",
            "activa",
            "estadio_slug",
            "estadio_nombre",
            "estadio_capacidad",
            "estadio_imagen",
            "es_sede_final",
            "es_sede_inaugural",
            "fase_maxima",
        )

    def _estadio_principal(self, obj: Sede) -> Estadio | None:
        cache = getattr(obj, "_prefetched_objects_cache", {})
        if "estadios" in cache:
            estadios = [e for e in obj.estadios.all() if e.activo]
            return estadios[0] if estadios else None
        return obj.estadios.filter(activo=True).order_by("nombre").first()

    def get_estadio_slug(self, obj: Sede) -> str | None:
        est = self._estadio_principal(obj)
        return est.slug if est else None

    def get_estadio_nombre(self, obj: Sede) -> str | None:
        est = self._estadio_principal(obj)
        return est.nombre if est else None

    def get_estadio_capacidad(self, obj: Sede) -> int | None:
        est = self._estadio_principal(obj)
        return est.capacidad if est else None

    def get_estadio_imagen(self, obj: Sede) -> str | None:
        est = self._estadio_principal(obj)
        return est.imagen_principal if est and est.imagen_principal else None

    def get_es_sede_final(self, obj: Sede) -> bool:
        est = self._estadio_principal(obj)
        return bool(est and est.es_sede_final)

    def get_es_sede_inaugural(self, obj: Sede) -> bool:
        est = self._estadio_principal(obj)
        return bool(est and est.es_sede_inaugural)

    def get_fase_maxima(self, obj: Sede) -> str | None:
        est = self._estadio_principal(obj)
        return est.fase_maxima if est else None


class SeleccionEnSedeSerializer(serializers.ModelSerializer):
    """Mínimo para enlaces en ficha de sede (equipos que juegan en el/los estadio/s)."""

    class Meta:
        model = Seleccion
        fields = ("nombre", "slug", "codigo_iso", "bandera")


class SedeDetalleSerializer(serializers.ModelSerializer):
    pais = PaisSerializer(read_only=True)
    estadios = EstadioResumenSerializer(many=True, read_only=True)
    selecciones_que_juegan = serializers.SerializerMethodField()

    class Meta:
        model = Sede
        fields = (
            "id",
            "nombre",
            "slug",
            "ciudad_principal",
            "ciudad_estadio",
            "region_estado",
            "pais",
            "codigo_pais",
            "latitud",
            "longitud",
            "zona_horaria",
            "descripcion",
            "contexto_mundialista",
            "clima_general",
            "imagen_principal",
            "activa",
            "estadios",
            "selecciones_que_juegan",
        )

    def get_selecciones_que_juegan(self, obj: Sede) -> list[dict]:
        estadio_ids = list(obj.estadios.filter(activo=True).values_list("pk", flat=True))
        if not estadio_ids:
            return []
        por_id: dict[int, Seleccion] = {}
        partidos = Partido.objects.filter(estadio_id__in=estadio_ids).select_related(
            "seleccion_local",
            "seleccion_visitante",
        )
        for p in partidos:
            for sel in (p.seleccion_local, p.seleccion_visitante):
                if not sel.clasificada or sel.slug == "clasificado-pendiente":
                    continue
                por_id[sel.id] = sel
        ordenadas = sorted(por_id.values(), key=lambda s: (s.nombre or "").lower())
        return SeleccionEnSedeSerializer(ordenadas, many=True).data


class EstadioListaSerializer(serializers.ModelSerializer):
    sede_nombre = serializers.CharField(source="sede.nombre", read_only=True)
    sede_slug = serializers.CharField(source="sede.slug", read_only=True)
    pais_nombre = serializers.CharField(source="sede.pais.nombre", read_only=True)
    pais_codigo_iso = serializers.CharField(source="sede.codigo_pais", read_only=True)
    zona_horaria = serializers.CharField(source="sede.zona_horaria", read_only=True)
    # Mapa legacy: coords del estadio; el mapa de sedes usará /api/sedes/
    nombre = serializers.CharField(read_only=True)
    imagen = serializers.URLField(source="imagen_principal", read_only=True)
    ciudad_nombre = serializers.SerializerMethodField()

    class Meta:
        model = Estadio
        fields = (
            "id",
            "nombre",
            "slug",
            "nombre_fifa",
            "sede_nombre",
            "sede_slug",
            "ciudad",
            "ciudad_nombre",
            "pais_nombre",
            "pais_codigo_iso",
            "capacidad",
            "latitud",
            "longitud",
            "zona_horaria",
            "imagen_principal",
            "imagen",
            "es_sede_final",
            "fase_maxima",
            "activo",
        )

    def get_ciudad_nombre(self, obj: Estadio) -> str:
        return obj.ciudad or (obj.sede.ciudad_estadio if obj.sede_id else "")


class EstadioDetalleSerializer(serializers.ModelSerializer):
    sede = SedeDetalleSerializer(read_only=True)
    fase_maxima_etiqueta = serializers.CharField(
        source="get_fase_maxima_display",
        read_only=True,
    )

    class Meta:
        model = Estadio
        fields = (
            "id",
            "nombre",
            "slug",
            "nombre_fifa",
            "sede",
            "ciudad",
            "direccion",
            "capacidad",
            "latitud",
            "longitud",
            "anio_inauguracion",
            "superficie",
            "equipo_local",
            "imagen_principal",
            "descripcion",
            "curiosidades",
            "es_sede_inaugural",
            "es_sede_final",
            "fase_maxima",
            "fase_maxima_etiqueta",
            "activo",
        )


class GrupoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Grupo
        fields = ("id", "nombre", "slug", "orden")


class JugadorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Jugador
        fields = (
            "id",
            "api_football_id",
            "nombre",
            "edad",
            "dorsal",
            "posicion",
            "foto_url",
            "activo",
            "es_capitan",
            "caps",
        )


class JugadorSeleccionExtendidoSerializer(JugadorSerializer):
    """Plantilla en ficha selección: totales del torneo desde snapshots por partido."""

    torneo_partidos = serializers.SerializerMethodField()
    torneo_goles = serializers.SerializerMethodField()
    torneo_amarillas = serializers.SerializerMethodField()
    torneo_rojas = serializers.SerializerMethodField()
    torneo_minutos = serializers.SerializerMethodField()
    torneo_titular = serializers.SerializerMethodField()
    torneo_suplente = serializers.SerializerMethodField()

    class Meta(JugadorSerializer.Meta):
        fields = JugadorSerializer.Meta.fields + (
            "torneo_partidos",
            "torneo_goles",
            "torneo_amarillas",
            "torneo_rojas",
            "torneo_minutos",
            "torneo_titular",
            "torneo_suplente",
        )

    def _tot(self, obj: Jugador) -> dict:
        if obj.api_football_id is None:
            return {}
        m = self.context.get("jugador_stats_map") or {}
        return m.get(obj.api_football_id, {})

    def get_torneo_partidos(self, obj: Jugador) -> int:
        return int(self._tot(obj).get("partidos", 0))

    def get_torneo_goles(self, obj: Jugador) -> int:
        return int(self._tot(obj).get("goles", 0))

    def get_torneo_amarillas(self, obj: Jugador) -> int:
        return int(self._tot(obj).get("amarillas", 0))

    def get_torneo_rojas(self, obj: Jugador) -> int:
        return int(self._tot(obj).get("rojas", 0))

    def get_torneo_minutos(self, obj: Jugador) -> int:
        return int(self._tot(obj).get("minutos", 0))

    def get_torneo_titular(self, obj: Jugador) -> int:
        return int(self._tot(obj).get("titular", 0))

    def get_torneo_suplente(self, obj: Jugador) -> int:
        return int(self._tot(obj).get("suplente", 0))


class JugadorFichaSerializer(JugadorSeleccionExtendidoSerializer):
    """Ficha individual del jugador dentro de una selección."""

    seleccion_nombre = serializers.CharField(source="seleccion.nombre", read_only=True)
    seleccion_slug = serializers.CharField(source="seleccion.slug", read_only=True)
    apariciones = serializers.SerializerMethodField()
    perfil_ficha = serializers.JSONField(source="perfil_ficha_json", read_only=True)
    torneo_stats_detallado = serializers.SerializerMethodField()
    rankings_mundial = serializers.SerializerMethodField()

    class Meta(JugadorSeleccionExtendidoSerializer.Meta):
        fields = JugadorSeleccionExtendidoSerializer.Meta.fields + (
            "seleccion_nombre",
            "seleccion_slug",
            "apariciones",
            "perfil_ficha",
            "torneo_stats_detallado",
            "rankings_mundial",
        )

    def get_torneo_stats_detallado(self, obj: Jugador) -> dict[str, Any]:
        from .stats_desde_snapshots import acumulado_torneo_por_api_football_id, torneo_stats_publicas

        if not obj.api_football_id:
            return {}
        m = acumulado_torneo_por_api_football_id(obj.seleccion)
        raw = m.get(int(obj.api_football_id), {})
        return torneo_stats_publicas(raw)

    def get_rankings_mundial(self, obj: Jugador) -> dict[str, Any]:
        from .stats_desde_snapshots import acumulado_torneo_global_por_jugador, rankings_mundial_jugador_por_agg

        if not obj.api_football_id:
            return {}
        ctx = self.context
        cache_key = "_jw_agg_global_torneo"
        if cache_key not in ctx:
            ctx[cache_key] = acumulado_torneo_global_por_jugador()
        return rankings_mundial_jugador_por_agg(ctx[cache_key], int(obj.api_football_id))

    def get_apariciones(self, obj: Jugador) -> list:
        from .stats_desde_snapshots import apariciones_jugador_en_torneo

        return apariciones_jugador_en_torneo(obj, limite=15)


class SeleccionListaSerializer(serializers.ModelSerializer):
    grupo_nombre = serializers.CharField(source="grupo.nombre", read_only=True, default=None)
    grupo_slug = serializers.CharField(source="grupo.slug", read_only=True, default=None)

    class Meta:
        model = Seleccion
        fields = (
            "id",
            "nombre",
            "slug",
            "codigo_iso",
            "codigo_fifa",
            "confederacion",
            "continente",
            "bandera",
            "posicion_ranking_fifa",
            "puntos_ranking_fifa",
            "valor_mercado_millones_eur",
            "pais_anfitrion",
            "color_primario",
            "color_secundario",
            "grupo_nombre",
            "grupo_slug",
            "clasificada",
        )


class SeleccionDetalleSerializer(serializers.ModelSerializer):
    grupo = GrupoSerializer(read_only=True)
    jugadores = serializers.SerializerMethodField()
    estadisticas_torneo = serializers.SerializerMethodField()

    class Meta:
        model = Seleccion
        fields = (
            "id",
            "nombre",
            "slug",
            "nombre_oficial",
            "codigo_iso",
            "codigo_fifa",
            "confederacion",
            "continente",
            "bandera",
            "posicion_ranking_fifa",
            "puntos_ranking_fifa",
            "valor_mercado_millones_eur",
            "entrenador",
            "grupo",
            "clasificada",
            "pais_anfitrion",
            "color_primario",
            "color_secundario",
            "descripcion",
            "historial_mundialista",
            "historial_mundial_stats",
            "api_football_team_id",
            "jugadores",
            "estadisticas_torneo",
        )

    def get_jugadores(self, obj: Seleccion) -> list:
        from .stats_desde_snapshots import acumulado_torneo_por_api_football_id

        stats = acumulado_torneo_por_api_football_id(obj)
        qs = obj.jugadores.filter(activo=True).order_by("dorsal", "nombre")
        return JugadorSeleccionExtendidoSerializer(
            qs,
            many=True,
            context={**self.context, "jugador_stats_map": stats},
        ).data

    def get_estadisticas_torneo(self, obj: Seleccion) -> dict[str, Any]:
        from .stats_desde_snapshots import estadisticas_torneo_seleccion

        return estadisticas_torneo_seleccion(obj)


class ClasificacionGrupoSerializer(serializers.ModelSerializer):
    seleccion_nombre = serializers.CharField(source="seleccion.nombre", read_only=True)
    seleccion_slug = serializers.CharField(source="seleccion.slug", read_only=True)
    seleccion_codigo_iso = serializers.CharField(source="seleccion.codigo_iso", read_only=True)
    seleccion_bandera = serializers.CharField(source="seleccion.bandera", read_only=True)
    grupo_nombre = serializers.CharField(source="grupo.nombre", read_only=True)
    grupo_slug = serializers.CharField(source="grupo.slug", read_only=True)

    class Meta:
        model = ClasificacionGrupo
        fields = (
            "id",
            "grupo_nombre",
            "grupo_slug",
            "seleccion_nombre",
            "seleccion_slug",
            "seleccion_codigo_iso",
            "seleccion_bandera",
            "posicion",
            "partidos_jugados",
            "ganados",
            "empatados",
            "perdidos",
            "goles_favor",
            "goles_contra",
            "diferencia_goles",
            "puntos",
            "fair_play_acumulado",
        )


def goles_detalle_con_jugador_db(
    raw: list[dict[str, Any]],
    seleccion: Seleccion,
) -> list[dict[str, Any]]:
    """Añade ``jugador_id`` (PK Django) cuando existe plantilla con ``api_football_id``."""
    if not raw:
        return []
    ids_api = [int(x) for x in (g.get("api_football_jugador_id") for g in raw) if x is not None]
    by_api: dict[int, int] = {}
    if ids_api:
        for jid, aid in (
            Jugador.objects.filter(seleccion=seleccion, api_football_id__in=ids_api)
            .values_list("id", "api_football_id")
        ):
            if aid is not None:
                by_api[int(aid)] = int(jid)
    out: list[dict[str, Any]] = []
    for g in raw:
        aid = g.get("api_football_jugador_id")
        pk = by_api.get(int(aid)) if aid is not None else None
        row: dict[str, Any] = {"jugador": str(g["jugador"]), "minuto": str(g["minuto"])}
        if pk is not None:
            row["jugador_id"] = pk
        out.append(row)
    return out


class PartidoListaSerializer(serializers.ModelSerializer):
    seleccion_local_nombre = serializers.CharField(
        source="seleccion_local.nombre",
        read_only=True,
    )
    seleccion_local_nombre_oficial = serializers.CharField(
        source="seleccion_local.nombre_oficial",
        read_only=True,
        default="",
        allow_blank=True,
    )
    seleccion_local_slug = serializers.CharField(
        source="seleccion_local.slug",
        read_only=True,
    )
    seleccion_local_codigo_iso = serializers.CharField(
        source="seleccion_local.codigo_iso",
        read_only=True,
    )
    seleccion_local_bandera = serializers.CharField(
        source="seleccion_local.bandera",
        read_only=True,
    )
    seleccion_local_codigo_fifa = serializers.CharField(
        source="seleccion_local.codigo_fifa",
        read_only=True,
        default="",
        allow_blank=True,
    )
    seleccion_visitante_nombre = serializers.CharField(
        source="seleccion_visitante.nombre",
        read_only=True,
    )
    seleccion_visitante_nombre_oficial = serializers.CharField(
        source="seleccion_visitante.nombre_oficial",
        read_only=True,
        default="",
        allow_blank=True,
    )
    seleccion_visitante_slug = serializers.CharField(
        source="seleccion_visitante.slug",
        read_only=True,
    )
    seleccion_visitante_codigo_iso = serializers.CharField(
        source="seleccion_visitante.codigo_iso",
        read_only=True,
    )
    seleccion_visitante_bandera = serializers.CharField(
        source="seleccion_visitante.bandera",
        read_only=True,
    )
    seleccion_visitante_codigo_fifa = serializers.CharField(
        source="seleccion_visitante.codigo_fifa",
        read_only=True,
        default="",
        allow_blank=True,
    )
    estadio_nombre = serializers.CharField(source="estadio.nombre", read_only=True)
    estadio_slug = serializers.CharField(source="estadio.slug", read_only=True)
    estadio_imagen_principal = serializers.CharField(
        source="estadio.imagen_principal",
        read_only=True,
        default="",
        allow_blank=True,
    )
    sede_nombre = serializers.CharField(source="estadio.sede.nombre", read_only=True)
    sede_slug = serializers.CharField(source="estadio.sede.slug", read_only=True)
    zona_horaria_sede = serializers.CharField(
        source="estadio.sede.zona_horaria",
        read_only=True,
        default="",
    )
    grupo_nombre = serializers.CharField(source="grupo.nombre", read_only=True, default=None)
    grupo_slug = serializers.CharField(source="grupo.slug", read_only=True, default=None)
    fase_etiqueta = serializers.CharField(source="get_fase_display", read_only=True)
    estado_etiqueta = serializers.CharField(source="get_estado_display", read_only=True)
    jornada_etiqueta = serializers.SerializerMethodField()
    api_estado_corto = serializers.SerializerMethodField()
    goles_detalle_local = serializers.SerializerMethodField()
    goles_detalle_visitante = serializers.SerializerMethodField()
    api_cronometro = serializers.SerializerMethodField()

    def get_goles_detalle_local(self, obj: Partido) -> list[dict[str, Any]]:
        try:
            snap = obj.snapshot_api_football
        except ObjectDoesNotExist:
            return []
        if not isinstance(snap.payload_eventos, dict):
            return []
        loc, _ = goles_tarjeta_desde_eventos(
            snap.payload_eventos,
            local_team_id=obj.seleccion_local.api_football_team_id,
            visit_team_id=obj.seleccion_visitante.api_football_team_id,
        )
        return goles_detalle_con_jugador_db(loc, obj.seleccion_local)

    def get_goles_detalle_visitante(self, obj: Partido) -> list[dict[str, Any]]:
        try:
            snap = obj.snapshot_api_football
        except ObjectDoesNotExist:
            return []
        if not isinstance(snap.payload_eventos, dict):
            return []
        _, vis = goles_tarjeta_desde_eventos(
            snap.payload_eventos,
            local_team_id=obj.seleccion_local.api_football_team_id,
            visit_team_id=obj.seleccion_visitante.api_football_team_id,
        )
        return goles_detalle_con_jugador_db(vis, obj.seleccion_visitante)

    def get_api_cronometro(self, obj: Partido) -> str | None:
        try:
            snap = obj.snapshot_api_football
        except ObjectDoesNotExist:
            return None
        if not isinstance(snap.payload_cabecera, dict):
            return None
        return texto_cronometro_desde_cabecera(snap.payload_cabecera)

    def get_api_estado_corto(self, obj: Partido) -> str | None:
        try:
            snap = obj.snapshot_api_football
        except ObjectDoesNotExist:
            return None
        return estado_short_desde_payload(snap.payload_cabecera)

    def get_jornada_etiqueta(self, obj: Partido) -> str:
        if obj.fase == Partido.Fase.GRUPOS and obj.jornada:
            return f"JORNADA {obj.jornada}"
        return ""

    class Meta:
        model = Partido
        fields = (
            "id",
            "numero_partido",
            "fase",
            "fase_etiqueta",
            "jornada",
            "jornada_etiqueta",
            "grupo_nombre",
            "grupo_slug",
            "seleccion_local_nombre",
            "seleccion_local_nombre_oficial",
            "seleccion_local_slug",
            "seleccion_local_codigo_iso",
            "seleccion_local_codigo_fifa",
            "seleccion_local_bandera",
            "seleccion_visitante_nombre",
            "seleccion_visitante_nombre_oficial",
            "seleccion_visitante_slug",
            "seleccion_visitante_codigo_iso",
            "seleccion_visitante_codigo_fifa",
            "seleccion_visitante_bandera",
            "estadio_nombre",
            "estadio_slug",
            "estadio_imagen_principal",
            "sede_nombre",
            "sede_slug",
            "zona_horaria_sede",
            "fecha_hora_local",
            "fecha_hora_espana",
            "estado",
            "estado_etiqueta",
            "api_estado_corto",
            "api_cronometro",
            "goles_detalle_local",
            "goles_detalle_visitante",
            "goles_local",
            "goles_visitante",
            "hubo_prorroga",
            "penaltis_local",
            "penaltis_visitante",
            "tv_espana",
            "tv_rtve_abierto",
            "notas",
        )


class PartidoSnapshotApiFootballSerializer(serializers.ModelSerializer):
    class Meta:
        model = PartidoSnapshotApiFootball
        fields = (
            "fixture_id",
            "payload_cabecera",
            "payload_eventos",
            "payload_alineaciones",
            "payload_estadisticas",
            "payload_jugadores",
            "fetched_at",
            "estado_api",
            "momento_fin_detectado",
        )


class PartidoDetalleSerializer(PartidoListaSerializer):
    """Detalle de ficha: incluye vínculo API-Football y snapshot JSON crudo."""

    snapshot_api_football = serializers.SerializerMethodField()
    seleccion_local_api_football_team_id = serializers.IntegerField(
        source="seleccion_local.api_football_team_id",
        read_only=True,
        allow_null=True,
    )
    seleccion_visitante_api_football_team_id = serializers.IntegerField(
        source="seleccion_visitante.api_football_team_id",
        read_only=True,
        allow_null=True,
    )

    def get_snapshot_api_football(self, obj: Partido) -> dict | None:
        try:
            snap = obj.snapshot_api_football
        except ObjectDoesNotExist:
            return None
        return PartidoSnapshotApiFootballSerializer(snap).data

    class Meta(PartidoListaSerializer.Meta):
        fields = PartidoListaSerializer.Meta.fields + (
            "api_football_fixture_id",
            "api_football_ultima_sync",
            "api_football_sync_activa",
            "seleccion_local_api_football_team_id",
            "seleccion_visitante_api_football_team_id",
            "snapshot_api_football",
        )

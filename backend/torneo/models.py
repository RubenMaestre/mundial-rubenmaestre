"""Modelos de dominio del Mundial 2026."""

from __future__ import annotations

from django.db import models
from django.utils.text import slugify


class Pais(models.Model):
    """País anfitrión o sede del torneo."""

    nombre = models.CharField(max_length=120)
    slug = models.SlugField(max_length=120, unique=True)
    codigo_iso = models.CharField(max_length=3, verbose_name="código ISO")
    bandera = models.URLField(blank=True, verbose_name="URL bandera")
    zona_horaria_principal = models.CharField(
        max_length=64,
        blank=True,
        verbose_name="zona horaria principal",
    )

    class Meta:
        verbose_name = "país"
        verbose_name_plural = "países"
        ordering = ["nombre"]

    def __str__(self) -> str:
        return self.nombre

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.nombre)
        super().save(*args, **kwargs)


class Ciudad(models.Model):
    """Ciudad sede con coordenadas para mapa."""

    nombre = models.CharField(max_length=120)
    slug = models.SlugField(max_length=120, unique=True)
    pais = models.ForeignKey(
        Pais,
        on_delete=models.PROTECT,
        related_name="ciudades",
    )
    latitud = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    longitud = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    zona_horaria = models.CharField(max_length=64, blank=True)
    descripcion = models.TextField(blank=True)
    imagen = models.URLField(blank=True, verbose_name="URL imagen")

    class Meta:
        verbose_name = "ciudad"
        verbose_name_plural = "ciudades"
        ordering = ["nombre"]

    def __str__(self) -> str:
        return f"{self.nombre} ({self.pais.codigo_iso})"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.nombre)
        super().save(*args, **kwargs)


class Sede(models.Model):
    """
    Ciudad / región mundialista (contexto turístico, mapa, clima, visitante).
    En 2026 cada sede tiene un estadio principal; la relación es 1:N por flexibilidad.
    """

    nombre = models.CharField(
        max_length=200,
        help_text="Ej. Nueva York / Nueva Jersey, Ciudad de México, Los Ángeles",
    )
    slug = models.SlugField(max_length=200, unique=True)
    ciudad_principal = models.CharField(
        max_length=120,
        blank=True,
        help_text="Ej. Nueva York, Guadalajara, Toronto",
    )
    ciudad_estadio = models.CharField(
        max_length=120,
        blank=True,
        help_text="Municipio del recinto, ej. East Rutherford, Inglewood",
    )
    region_estado = models.CharField(
        max_length=120,
        blank=True,
        verbose_name="región / estado",
        help_text="Ej. New Jersey, Jalisco, California",
    )
    pais = models.ForeignKey(
        Pais,
        on_delete=models.PROTECT,
        related_name="sedes",
    )
    codigo_pais = models.CharField(
        max_length=3,
        verbose_name="código país ISO",
        help_text="Ej. US, MX, CA",
    )
    latitud = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
        help_text="Centro urbano / región para el mapa",
    )
    longitud = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    zona_horaria = models.CharField(
        max_length=64,
        blank=True,
        help_text="IANA, ej. America/New_York",
    )
    descripcion = models.TextField(
        blank=True,
        help_text="Contexto turístico y de la ciudad",
    )
    contexto_mundialista = models.TextField(
        blank=True,
        help_text="Por qué esta sede importa en el Mundial",
    )
    clima_general = models.TextField(blank=True)
    imagen_principal = models.URLField(
        blank=True,
        max_length=512,
        verbose_name="imagen principal",
        help_text="Imagen de ciudad / región",
    )
    activa = models.BooleanField(default=True)

    class Meta:
        verbose_name = "sede"
        verbose_name_plural = "sedes"
        ordering = ["nombre"]

    def __str__(self) -> str:
        return self.nombre

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.nombre)
        if self.pais_id and not self.codigo_pais:
            self.codigo_pais = self.pais.codigo_iso
        super().save(*args, **kwargs)


class Estadio(models.Model):
    """Recinto deportivo concreto; enlazado a una sede mundialista."""

    class FaseMaxima(models.TextChoices):
        GRUPOS = "grupos", "Grupos"
        DIECISEISAVOS = "dieciseisavos", "Dieciseisavos"
        OCTAVOS = "octavos", "Octavos"
        CUARTOS = "cuartos", "Cuartos"
        SEMIFINAL = "semifinal", "Semifinales"
        FINAL = "final", "Final"

    nombre = models.CharField(
        max_length=200,
        help_text="Nombre real, ej. MetLife Stadium, Estadio Azteca",
    )
    slug = models.SlugField(max_length=200, unique=True)
    nombre_fifa = models.CharField(
        max_length=200,
        blank=True,
        verbose_name="nombre FIFA (torneo)",
        help_text="Nombre neutro en el Mundial, ej. New York New Jersey Stadium",
    )
    sede = models.ForeignKey(
        Sede,
        on_delete=models.CASCADE,
        related_name="estadios",
    )
    ciudad = models.CharField(
        max_length=120,
        blank=True,
        help_text="Ciudad del recinto, ej. East Rutherford",
    )
    direccion = models.CharField(
        max_length=300,
        blank=True,
        help_text="Dirección postal del estadio",
    )
    capacidad = models.PositiveIntegerField(null=True, blank=True)
    latitud = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    longitud = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    anio_inauguracion = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        verbose_name="año de inauguración",
    )
    superficie = models.CharField(
        max_length=80,
        blank=True,
        help_text="Ej. césped natural, híbrido",
    )
    equipo_local = models.CharField(
        max_length=200,
        blank=True,
        help_text="Club(es) habituales",
    )
    imagen_principal = models.URLField(
        blank=True,
        max_length=512,
        verbose_name="imagen principal",
    )
    descripcion = models.TextField(blank=True)
    curiosidades = models.TextField(blank=True)
    es_sede_inaugural = models.BooleanField(
        default=False,
        verbose_name="estadio del partido inaugural",
    )
    es_sede_final = models.BooleanField(
        default=False,
        verbose_name="estadio de la final",
    )
    fase_maxima = models.CharField(
        max_length=20,
        choices=FaseMaxima.choices,
        default=FaseMaxima.GRUPOS,
        verbose_name="fase máxima albergada",
    )
    activo = models.BooleanField(default=True)

    class Meta:
        verbose_name = "estadio"
        verbose_name_plural = "estadios"
        ordering = ["nombre"]

    def __str__(self) -> str:
        return self.nombre

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.nombre)
        super().save(*args, **kwargs)


class Grupo(models.Model):
    """Grupo de la fase de grupos (formato 2026: hasta 12 grupos)."""

    nombre = models.CharField(max_length=32, help_text="Ej.: Grupo A")
    slug = models.SlugField(max_length=32, unique=True)
    orden = models.PositiveSmallIntegerField(default=1)

    class Meta:
        verbose_name = "grupo"
        verbose_name_plural = "grupos"
        ordering = ["orden", "nombre"]

    def __str__(self) -> str:
        return self.nombre

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.nombre)
        super().save(*args, **kwargs)


class Seleccion(models.Model):
    """Selección nacional participante."""

    nombre = models.CharField(max_length=120, help_text="Nombre habitual")
    slug = models.SlugField(max_length=120, unique=True)
    nombre_oficial = models.CharField(max_length=200, blank=True)
    codigo_fifa = models.CharField(max_length=8, blank=True, verbose_name="código FIFA")
    codigo_iso = models.CharField(
        max_length=8,
        verbose_name="código ISO",
        help_text="Ej.: es, us, gb-eng (coincide con /media/flags/{codigo}.png)",
    )
    confederacion = models.CharField(max_length=32, blank=True)
    continente = models.CharField(
        max_length=48,
        blank=True,
        help_text="Ej.: Europa, Sudamérica, África, Norteamérica, Oceanía",
    )
    bandera = models.URLField(blank=True, verbose_name="URL bandera")
    posicion_ranking_fifa = models.PositiveIntegerField(
        null=True,
        blank=True,
        verbose_name="posición ranking FIFA",
    )
    puntos_ranking_fifa = models.PositiveIntegerField(
        null=True,
        blank=True,
        verbose_name="puntos ranking FIFA",
        help_text="Puntos del ranking FIFA (varonil).",
    )
    valor_mercado_millones_eur = models.DecimalField(
        max_digits=14,
        decimal_places=3,
        null=True,
        blank=True,
        verbose_name="valor mercado plantilla (M€)",
        help_text="Valor estimado de la plantilla en millones de euros.",
    )
    entrenador = models.CharField(max_length=120, blank=True)
    grupo = models.ForeignKey(
        Grupo,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="selecciones",
    )
    clasificada = models.BooleanField(default=True)
    pais_anfitrion = models.BooleanField(
        default=False,
        verbose_name="país anfitrión",
        help_text="Marcar en Canadá, México y Estados Unidos",
    )
    color_primario = models.CharField(
        max_length=7,
        blank=True,
        help_text="Hex, ej. #C60B1E",
    )
    color_secundario = models.CharField(
        max_length=7,
        blank=True,
        help_text="Hex, ej. #FFC400",
    )
    descripcion = models.TextField(blank=True)
    historial_mundialista = models.TextField(blank=True)
    historial_mundial_stats = models.JSONField(
        null=True,
        blank=True,
        verbose_name="historial Mundial (estructurado)",
        help_text="JSON opcional: participaciones, títulos, etc., para la ficha pública.",
    )
    api_football_team_id = models.PositiveIntegerField(
        null=True,
        blank=True,
        unique=True,
        verbose_name="ID equipo API-Football",
        help_text="ID del equipo nacional en api-sports.io (GET players/squads?team=…).",
    )

    class Meta:
        verbose_name = "selección"
        verbose_name_plural = "selecciones"
        ordering = ["nombre"]

    def __str__(self) -> str:
        return self.nombre

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.nombre)
        super().save(*args, **kwargs)


class SeleccionUltimosExternosCache(models.Model):
    """
    Caché de GET /fixtures?team=&last= (API-Football) por selección.

    Evita golpear la API en cada visita a la ficha y permite rellenar las 48
    selecciones con un comando en cron.
    """

    seleccion = models.OneToOneField(
        Seleccion,
        on_delete=models.CASCADE,
        related_name="ultimos_externos_cache",
        verbose_name="selección",
    )
    items = models.JSONField(
        default=list,
        blank=True,
        verbose_name="partidos",
        help_text="Lista normalizada: rival, marcador, fecha/hora ISO, liga, amistoso/torneo.",
    )
    actualizado_en = models.DateTimeField(
        auto_now=True,
        verbose_name="actualizado en",
    )

    class Meta:
        verbose_name = "caché últimos partidos externos"
        verbose_name_plural = "cachés últimos partidos externos"

    def __str__(self) -> str:
        return f"Últimos externos — {self.seleccion_id}"


class Jugador(models.Model):
    """Jugador de una selección (datos importados desde API-Football u otros)."""

    seleccion = models.ForeignKey(
        Seleccion,
        on_delete=models.CASCADE,
        related_name="jugadores",
    )
    api_football_id = models.PositiveIntegerField(
        null=True,
        blank=True,
        unique=True,
        verbose_name="ID jugador API-Football",
    )
    nombre = models.CharField(max_length=150)
    edad = models.PositiveSmallIntegerField(null=True, blank=True)
    dorsal = models.PositiveSmallIntegerField(null=True, blank=True)
    posicion = models.CharField(max_length=40, blank=True)
    foto_url = models.URLField(blank=True)
    activo = models.BooleanField(default=True)
    es_capitan = models.BooleanField(
        default=False,
        verbose_name="es capitán",
    )
    caps = models.PositiveIntegerField(
        null=True,
        blank=True,
        verbose_name="internacionalidades (aprox.)",
    )
    perfil_ficha_json = models.JSONField(
        null=True,
        blank=True,
        verbose_name="perfil ficha (cache API)",
        help_text="Club, físico, nacionalidad, etc. desde API-Football /players (cache).",
    )

    class Meta:
        verbose_name = "jugador"
        verbose_name_plural = "jugadores"
        ordering = ["dorsal", "nombre"]

    def __str__(self) -> str:
        return self.nombre


class Partido(models.Model):
    """Partido del torneo."""

    class Fase(models.TextChoices):
        GRUPOS = "grupos", "Fase de grupos"
        DIECISEISAVOS = "dieciseisavos", "Dieciseisavos"
        OCTAVOS = "octavos", "Octavos"
        CUARTOS = "cuartos", "Cuartos"
        SEMIFINAL = "semifinal", "Semifinal"
        TERCER_PUESTO = "tercer_puesto", "Tercer puesto"
        FINAL = "final", "Final"

    class Estado(models.TextChoices):
        PROGRAMADO = "programado", "Sin comenzar"
        EN_DIRECTO = "en_directo", "En directo"
        FINALIZADO = "finalizado", "Finalizado"
        APLAZADO = "aplazado", "Aplazado"

    numero_partido = models.PositiveSmallIntegerField(
        unique=True,
        verbose_name="número de partido",
    )
    fase = models.CharField(max_length=20, choices=Fase.choices)
    grupo = models.ForeignKey(
        Grupo,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="partidos",
    )
    jornada = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        verbose_name="jornada (fase de grupos)",
        help_text="1, 2 o 3 en fase de grupos; vacío en eliminatorias.",
    )
    seleccion_local = models.ForeignKey(
        Seleccion,
        on_delete=models.PROTECT,
        related_name="partidos_como_local",
    )
    seleccion_visitante = models.ForeignKey(
        Seleccion,
        on_delete=models.PROTECT,
        related_name="partidos_como_visitante",
    )
    estadio = models.ForeignKey(
        Estadio,
        on_delete=models.PROTECT,
        related_name="partidos",
    )
    fecha_hora_local = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name="fecha y hora (hora local sede)",
    )
    fecha_hora_espana = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name="fecha y hora (España / Europe/Madrid)",
    )
    estado = models.CharField(
        max_length=20,
        choices=Estado.choices,
        default=Estado.PROGRAMADO,
    )
    goles_local = models.PositiveSmallIntegerField(null=True, blank=True)
    goles_visitante = models.PositiveSmallIntegerField(null=True, blank=True)
    hubo_prorroga = models.BooleanField(
        default=False,
        verbose_name="hubo prórroga",
        help_text="True si el partido llegó a la prórroga (90'+).",
    )
    penaltis_local = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        verbose_name="penaltis local",
        help_text="Goles en la tanda de penaltis (solo eliminatorias / desempate).",
    )
    penaltis_visitante = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        verbose_name="penaltis visitante",
        help_text="Goles en la tanda de penaltis (solo eliminatorias / desempate).",
    )
    tv_espana = models.CharField(
        max_length=120,
        blank=True,
        verbose_name="TV / plataforma en España",
    )
    tv_rtve_abierto = models.BooleanField(
        default=False,
        verbose_name="RTVE en abierto",
        help_text="Marcar si el partido se emite en abierto en RTVE (logo en ticker y ficha).",
    )
    notas = models.TextField(blank=True)
    api_football_fixture_id = models.PositiveIntegerField(
        null=True,
        blank=True,
        unique=True,
        verbose_name="ID fixture API-Football",
        help_text="Identificador del partido en API-Football (fixtures?id=…).",
    )
    api_football_ultima_sync = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name="última sync API-Football",
    )
    api_football_sync_activa = models.BooleanField(
        default=True,
        verbose_name="sincronización API-Football activa",
        help_text="Si es falso, el comando de sync no consulta la API (p. ej. tras cierre definitivo).",
    )

    class Meta:
        verbose_name = "partido"
        verbose_name_plural = "partidos"
        ordering = ["fecha_hora_espana", "numero_partido"]

    def __str__(self) -> str:
        marcador = ""
        if self.goles_local is not None and self.goles_visitante is not None:
            marcador = f" {self.goles_local}-{self.goles_visitante}"
        return (
            f"#{self.numero_partido} {self.seleccion_local} vs "
            f"{self.seleccion_visitante}{marcador}"
        )


class PartidoSnapshotApiFootball(models.Model):
    """
    Copia JSON cruda de los endpoints de fixture (API-Football v3).

    Se actualiza por ventanas de tiempo; la ficha del partido consume estos payloads
    (marcador, timeline, alineaciones, estadísticas y jugadores) sin tablas normalizadas.
    """

    partido = models.OneToOneField(
        Partido,
        on_delete=models.CASCADE,
        related_name="snapshot_api_football",
        verbose_name="partido",
    )
    fixture_id = models.PositiveIntegerField(verbose_name="fixture id (API)")
    payload_cabecera = models.JSONField(
        null=True,
        blank=True,
        verbose_name="payload fixtures (cabecera)",
    )
    payload_eventos = models.JSONField(
        null=True,
        blank=True,
        verbose_name="payload fixtures/events",
    )
    payload_alineaciones = models.JSONField(
        null=True,
        blank=True,
        verbose_name="payload fixtures/lineups",
    )
    payload_estadisticas = models.JSONField(
        null=True,
        blank=True,
        verbose_name="payload fixtures/statistics",
    )
    payload_jugadores = models.JSONField(
        null=True,
        blank=True,
        verbose_name="payload fixtures/players",
    )
    fetched_at = models.DateTimeField(
        auto_now=True,
        verbose_name="última actualización del snapshot",
    )
    estado_api = models.TextField(
        blank=True,
        verbose_name="estado última sync",
        help_text="Resumen de errores o «ok» por bloque.",
    )
    momento_fin_detectado = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name="momento fin (API)",
        help_text=(
            "Primera vez que la cabecera indicó partido terminado (FT, etc.); "
            "ancla ventanas post-partido y cierre a las 6 h. Si la API no devuelve FT, "
            "el comando puede fijarlo por tiempo máximo de juego."
        ),
    )

    class Meta:
        verbose_name = "snapshot API-Football (partido)"
        verbose_name_plural = "snapshots API-Football (partidos)"

    def __str__(self) -> str:
        return f"Snapshot fixture {self.fixture_id} → {self.partido_id}"


class ClasificacionGrupo(models.Model):
    """Fila de clasificación en un grupo (editable manualmente en Fase 1)."""

    grupo = models.ForeignKey(
        Grupo,
        on_delete=models.CASCADE,
        related_name="clasificaciones",
    )
    seleccion = models.ForeignKey(
        Seleccion,
        on_delete=models.CASCADE,
        related_name="clasificaciones_grupo",
    )
    partidos_jugados = models.PositiveSmallIntegerField(default=0)
    ganados = models.PositiveSmallIntegerField(default=0)
    empatados = models.PositiveSmallIntegerField(default=0)
    perdidos = models.PositiveSmallIntegerField(default=0)
    goles_favor = models.PositiveSmallIntegerField(default=0)
    goles_contra = models.PositiveSmallIntegerField(default=0)
    diferencia_goles = models.SmallIntegerField(default=0)
    puntos = models.PositiveSmallIntegerField(default=0)
    posicion = models.PositiveSmallIntegerField(default=0)
    fair_play_acumulado = models.PositiveSmallIntegerField(
        default=0,
        verbose_name="Fair Play (puntos disciplinarios)",
        help_text=(
            "Suma de sanciones FIFA (amarilla=1, doble amarilla=3, roja=4, amarilla+roja=5). "
            "En desempates: menor valor = mejor comportamiento."
        ),
    )

    class Meta:
        verbose_name = "clasificación de grupo"
        verbose_name_plural = "clasificaciones de grupo"
        ordering = ["grupo__orden", "posicion", "seleccion__nombre"]
        constraints = [
            models.UniqueConstraint(
                fields=["grupo", "seleccion"],
                name="unico_grupo_seleccion_clasificacion",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.grupo} — {self.seleccion} ({self.puntos} pts)"

    def save(self, *args, **kwargs):
        self.diferencia_goles = self.goles_favor - self.goles_contra
        super().save(*args, **kwargs)


class EsquemaCruceDieciseisavos(models.Model):
    """
    Cruce FIFA en dieciseisavos (R32) para un partido concreto (73–88).

    Los códigos ``slot_*`` describen el hueco; la asignación de los 8 mejores
    terceros a los huecos ``T:…`` requiere la matriz oficial FIFA (495
    combinaciones), no solo el ranking de terceros.
    """

    partido = models.OneToOneField(
        Partido,
        on_delete=models.CASCADE,
        related_name="esquema_dieciseisavos",
        verbose_name="partido",
    )
    slot_local = models.CharField(
        max_length=80,
        verbose_name="hueco local (código)",
        help_text="Ej.: P1:H, P2:J, T:AEHIJ (ver torneo.dieciseisavos_esquema).",
    )
    slot_visitante = models.CharField(
        max_length=80,
        verbose_name="hueco visitante (código)",
    )
    texto_calendario = models.TextField(
        blank=True,
        verbose_name="texto calendario (inglés / referencia)",
    )

    class Meta:
        verbose_name = "esquema cruce dieciseisavos"
        verbose_name_plural = "esquemas cruces dieciseisavos"

    def __str__(self) -> str:
        return f"M{self.partido.numero_partido}: {self.slot_local} vs {self.slot_visitante}"


class EsquemaCruceEliminatoria(models.Model):
    """
    Cruce FIFA en octavos y fases posteriores (M89–M104): huecos ``Wn`` / ``Ln``.

    ``Wn`` = ganador del partido n; ``Ln`` = perdedor del partido n (tercer puesto).
    """

    partido = models.OneToOneField(
        Partido,
        on_delete=models.CASCADE,
        related_name="esquema_eliminatoria",
        verbose_name="partido",
    )
    slot_local = models.CharField(
        max_length=80,
        verbose_name="hueco local (código)",
        help_text="Ej.: W74, L101 (ver torneo.eliminatorias_esquema).",
    )
    slot_visitante = models.CharField(
        max_length=80,
        verbose_name="hueco visitante (código)",
    )
    texto_calendario = models.TextField(
        blank=True,
        verbose_name="texto calendario (inglés / referencia)",
    )

    class Meta:
        verbose_name = "esquema cruce eliminatoria"
        verbose_name_plural = "esquemas cruces eliminatoria"

    def __str__(self) -> str:
        return f"M{self.partido.numero_partido}: {self.slot_local} vs {self.slot_visitante}"

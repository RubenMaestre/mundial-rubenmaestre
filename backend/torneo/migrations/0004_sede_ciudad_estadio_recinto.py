# Sede = región mundialista | Estadio = recinto (split desde modelo único)

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("torneo", "0003_sede_reemplaza_estadio"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="partido",
            name="sede",
        ),
        migrations.RemoveField(
            model_name="partido",
            name="ciudad",
        ),
        migrations.RenameModel(
            old_name="Sede",
            new_name="Estadio",
        ),
        migrations.RenameField(
            model_name="estadio",
            old_name="nombre_estadio",
            new_name="nombre",
        ),
        migrations.AlterModelOptions(
            name="estadio",
            options={
                "ordering": ["nombre"],
                "verbose_name": "estadio",
                "verbose_name_plural": "estadios",
            },
        ),
        migrations.CreateModel(
            name="Sede",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                (
                    "nombre",
                    models.CharField(
                        help_text="Ej. Nueva York / Nueva Jersey, Ciudad de México, Los Ángeles",
                        max_length=200,
                    ),
                ),
                ("slug", models.SlugField(max_length=200, unique=True)),
                (
                    "ciudad_principal",
                    models.CharField(
                        blank=True,
                        help_text="Ej. Nueva York, Guadalajara, Toronto",
                        max_length=120,
                    ),
                ),
                (
                    "ciudad_estadio",
                    models.CharField(
                        blank=True,
                        help_text="Municipio del recinto, ej. East Rutherford, Inglewood",
                        max_length=120,
                    ),
                ),
                (
                    "region_estado",
                    models.CharField(
                        blank=True,
                        help_text="Ej. New Jersey, Jalisco, California",
                        max_length=120,
                        verbose_name="región / estado",
                    ),
                ),
                (
                    "codigo_pais",
                    models.CharField(
                        help_text="Ej. US, MX, CA",
                        max_length=3,
                        verbose_name="código país ISO",
                    ),
                ),
                (
                    "latitud",
                    models.DecimalField(
                        blank=True,
                        decimal_places=6,
                        help_text="Centro urbano / región para el mapa",
                        max_digits=9,
                        null=True,
                    ),
                ),
                (
                    "longitud",
                    models.DecimalField(
                        blank=True,
                        decimal_places=6,
                        max_digits=9,
                        null=True,
                    ),
                ),
                (
                    "zona_horaria",
                    models.CharField(
                        blank=True,
                        help_text="IANA, ej. America/New_York",
                        max_length=64,
                    ),
                ),
                (
                    "descripcion",
                    models.TextField(
                        blank=True,
                        help_text="Contexto turístico y de la ciudad",
                    ),
                ),
                (
                    "contexto_mundialista",
                    models.TextField(
                        blank=True,
                        help_text="Por qué esta sede importa en el Mundial",
                    ),
                ),
                ("clima_general", models.TextField(blank=True)),
                (
                    "imagen_principal",
                    models.URLField(
                        blank=True,
                        help_text="Imagen de ciudad / región",
                        verbose_name="imagen principal",
                    ),
                ),
                ("activa", models.BooleanField(default=True)),
                (
                    "pais",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="sedes",
                        to="torneo.pais",
                    ),
                ),
            ],
            options={
                "verbose_name": "sede",
                "verbose_name_plural": "sedes",
                "ordering": ["nombre"],
            },
        ),
        migrations.AddField(
            model_name="estadio",
            name="sede",
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="estadios",
                to="torneo.sede",
            ),
        ),
        migrations.AddField(
            model_name="estadio",
            name="activo",
            field=models.BooleanField(default=True),
        ),
        migrations.RemoveField(
            model_name="estadio",
            name="ciudad",
        ),
        migrations.AddField(
            model_name="estadio",
            name="ciudad",
            field=models.CharField(
                blank=True,
                help_text="Ciudad del recinto, ej. East Rutherford",
                max_length=120,
            ),
        ),
        migrations.RemoveField(
            model_name="estadio",
            name="nombre_oficial",
        ),
        migrations.RemoveField(
            model_name="estadio",
            name="codigo_pais",
        ),
        migrations.RemoveField(
            model_name="estadio",
            name="region_estado",
        ),
        migrations.RemoveField(
            model_name="estadio",
            name="pais",
        ),
        migrations.RemoveField(
            model_name="estadio",
            name="clima_general",
        ),
        migrations.RemoveField(
            model_name="estadio",
            name="color_primario",
        ),
        migrations.RemoveField(
            model_name="estadio",
            name="color_secundario",
        ),
        migrations.RemoveField(
            model_name="estadio",
            name="propietario",
        ),
        migrations.RemoveField(
            model_name="estadio",
            name="numero_partidos_previstos",
        ),
        migrations.RemoveField(
            model_name="estadio",
            name="sede_activa",
        ),
        migrations.RemoveField(
            model_name="estadio",
            name="zona_horaria",
        ),
        migrations.AddField(
            model_name="partido",
            name="estadio",
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="partidos",
                to="torneo.estadio",
            ),
        ),
    ]

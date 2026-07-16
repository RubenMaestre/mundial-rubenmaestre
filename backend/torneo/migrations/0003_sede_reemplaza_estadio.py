# Generated manually — Estadio → Sede (BD vacía en mayo 2026)

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("torneo", "0002_seleccion_campos_visuales"),
    ]

    operations = [
        migrations.RenameModel(
            old_name="Estadio",
            new_name="Sede",
        ),
        migrations.RenameField(
            model_name="sede",
            old_name="nombre",
            new_name="nombre_estadio",
        ),
        migrations.RenameField(
            model_name="sede",
            old_name="imagen",
            new_name="imagen_principal",
        ),
        migrations.AlterField(
            model_name="sede",
            name="ciudad",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="sedes",
                to="torneo.ciudad",
            ),
        ),
        migrations.AlterField(
            model_name="sede",
            name="pais",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="sedes",
                to="torneo.pais",
            ),
        ),
        migrations.AddField(
            model_name="sede",
            name="codigo_pais",
            field=models.CharField(
                default="US",
                help_text="Ej. US, MX, CA — se rellena desde país si está vacío",
                max_length=3,
                verbose_name="código país ISO",
            ),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="sede",
            name="nombre_fifa",
            field=models.CharField(
                blank=True,
                help_text="Nombre neutro en el Mundial, ej. New York New Jersey Stadium",
                max_length=200,
                verbose_name="nombre FIFA (torneo)",
            ),
        ),
        migrations.AddField(
            model_name="sede",
            name="nombre_oficial",
            field=models.CharField(blank=True, max_length=200),
        ),
        migrations.AddField(
            model_name="sede",
            name="region_estado",
            field=models.CharField(
                blank=True,
                help_text="Ej. New Jersey, Jalisco, California",
                max_length=120,
                verbose_name="región / estado",
            ),
        ),
        migrations.AddField(
            model_name="sede",
            name="direccion",
            field=models.CharField(
                blank=True,
                help_text="Dirección postal para geocodificar lat/lng",
                max_length=300,
            ),
        ),
        migrations.AddField(
            model_name="sede",
            name="color_primario",
            field=models.CharField(
                blank=True,
                help_text="Hex, ej. #003366",
                max_length=7,
            ),
        ),
        migrations.AddField(
            model_name="sede",
            name="color_secundario",
            field=models.CharField(
                blank=True,
                help_text="Hex, ej. #C8102E",
                max_length=7,
            ),
        ),
        migrations.AddField(
            model_name="sede",
            name="clima_general",
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name="sede",
            name="anio_inauguracion",
            field=models.PositiveSmallIntegerField(
                blank=True,
                null=True,
                verbose_name="año de inauguración",
            ),
        ),
        migrations.AddField(
            model_name="sede",
            name="superficie",
            field=models.CharField(
                blank=True,
                help_text="Ej. césped natural, híbrido",
                max_length=80,
            ),
        ),
        migrations.AddField(
            model_name="sede",
            name="propietario",
            field=models.CharField(blank=True, max_length=200),
        ),
        migrations.AddField(
            model_name="sede",
            name="equipo_local",
            field=models.CharField(
                blank=True,
                help_text="Club(es) habituales, referencia histórica",
                max_length=200,
            ),
        ),
        migrations.AddField(
            model_name="sede",
            name="es_sede_inaugural",
            field=models.BooleanField(default=False, verbose_name="sede inaugural"),
        ),
        migrations.AddField(
            model_name="sede",
            name="es_sede_final",
            field=models.BooleanField(default=False, verbose_name="sede de la final"),
        ),
        migrations.AddField(
            model_name="sede",
            name="fase_maxima",
            field=models.CharField(
                choices=[
                    ("grupos", "Grupos"),
                    ("dieciseisavos", "Dieciseisavos"),
                    ("octavos", "Octavos"),
                    ("cuartos", "Cuartos"),
                    ("semifinal", "Semifinales"),
                    ("final", "Final"),
                ],
                default="grupos",
                max_length=20,
                verbose_name="fase máxima albergada",
            ),
        ),
        migrations.AddField(
            model_name="sede",
            name="numero_partidos_previstos",
            field=models.PositiveSmallIntegerField(
                blank=True,
                help_text="Resumen; el detalle está en Partido",
                null=True,
                verbose_name="nº partidos previstos",
            ),
        ),
        migrations.AddField(
            model_name="sede",
            name="sede_activa",
            field=models.BooleanField(default=True, verbose_name="sede activa"),
        ),
        migrations.AlterModelOptions(
            name="sede",
            options={
                "ordering": ["nombre_estadio"],
                "verbose_name": "sede",
                "verbose_name_plural": "sedes",
            },
        ),
        migrations.RenameField(
            model_name="partido",
            old_name="estadio",
            new_name="sede",
        ),
        migrations.AlterField(
            model_name="partido",
            name="ciudad",
            field=models.ForeignKey(
                blank=True,
                help_text="Opcional si se deduce de la sede; útil en listados.",
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="partidos",
                to="torneo.ciudad",
            ),
        ),
        migrations.AlterField(
            model_name="sede",
            name="nombre_estadio",
            field=models.CharField(
                help_text="Nombre real del estadio, ej. MetLife Stadium",
                max_length=200,
            ),
        ),
        migrations.AlterField(
            model_name="sede",
            name="imagen_principal",
            field=models.URLField(blank=True, verbose_name="imagen principal"),
        ),
        migrations.AlterField(
            model_name="sede",
            name="zona_horaria",
            field=models.CharField(
                blank=True,
                help_text="IANA, ej. America/New_York",
                max_length=64,
            ),
        ),
    ]

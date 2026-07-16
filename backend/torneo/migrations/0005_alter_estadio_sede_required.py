# Alinea help_text/verbose_name y FK obligatorias (sede en estadio, estadio en partido).
# BD mayo 2026: 16 estadios con sede; 0 partidos.

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("torneo", "0004_sede_ciudad_estadio_recinto"),
    ]

    operations = [
        migrations.AlterField(
            model_name="estadio",
            name="direccion",
            field=models.CharField(
                blank=True,
                help_text="Dirección postal del estadio",
                max_length=300,
            ),
        ),
        migrations.AlterField(
            model_name="estadio",
            name="equipo_local",
            field=models.CharField(
                blank=True,
                help_text="Club(es) habituales",
                max_length=200,
            ),
        ),
        migrations.AlterField(
            model_name="estadio",
            name="es_sede_final",
            field=models.BooleanField(
                default=False,
                verbose_name="estadio de la final",
            ),
        ),
        migrations.AlterField(
            model_name="estadio",
            name="es_sede_inaugural",
            field=models.BooleanField(
                default=False,
                verbose_name="estadio del partido inaugural",
            ),
        ),
        migrations.AlterField(
            model_name="estadio",
            name="nombre",
            field=models.CharField(
                help_text="Nombre real, ej. MetLife Stadium, Estadio Azteca",
                max_length=200,
            ),
        ),
        migrations.AlterField(
            model_name="estadio",
            name="sede",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name="estadios",
                to="torneo.sede",
            ),
        ),
        migrations.AlterField(
            model_name="partido",
            name="estadio",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="partidos",
                to="torneo.estadio",
            ),
        ),
    ]

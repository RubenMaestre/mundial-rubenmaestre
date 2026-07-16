# Generated manually for últimos partidos API-Football cache

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("torneo", "0018_alter_jugador_caps_historial_stats"),
    ]

    operations = [
        migrations.CreateModel(
            name="SeleccionUltimosExternosCache",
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
                    "items",
                    models.JSONField(
                        default=list,
                        help_text="Lista normalizada de últimos partidos (API-Football).",
                        verbose_name="partidos",
                    ),
                ),
                (
                    "actualizado_en",
                    models.DateTimeField(
                        auto_now=True,
                        verbose_name="actualizado en",
                    ),
                ),
                (
                    "seleccion",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="ultimos_externos_cache",
                        to="torneo.seleccion",
                        verbose_name="selección",
                    ),
                ),
            ],
            options={
                "verbose_name": "caché últimos partidos externos",
                "verbose_name_plural": "cachés últimos partidos externos",
            },
        ),
    ]

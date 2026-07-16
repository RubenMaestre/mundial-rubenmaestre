# Generated manually for ficha selección ampliada.

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("torneo", "0016_alter_partido_estado"),
    ]

    operations = [
        migrations.AddField(
            model_name="seleccion",
            name="historial_mundial_stats",
            field=models.JSONField(
                blank=True,
                null=True,
                verbose_name="historial Mundial (estructurado)",
                help_text="JSON opcional: participaciones, títulos, subcampeonatos, semifinales, última participación, mejor resultado.",
            ),
        ),
        migrations.AddField(
            model_name="jugador",
            name="es_capitan",
            field=models.BooleanField(default=False, verbose_name="es capitán"),
        ),
        migrations.AddField(
            model_name="jugador",
            name="caps",
            field=models.PositiveIntegerField(
                blank=True,
                null=True,
                verbose_name="internacionalidades (aprox.)",
                help_text="Opcional; rellenable en admin o importación.",
            ),
        ),
    ]

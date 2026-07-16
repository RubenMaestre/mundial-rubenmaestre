from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("torneo", "0022_alter_jugador_perfil_ficha_json"),
    ]

    operations = [
        migrations.AddField(
            model_name="partido",
            name="hubo_prorroga",
            field=models.BooleanField(
                default=False,
                help_text="True si el partido llegó a la prórroga (90'+).",
                verbose_name="hubo prórroga",
            ),
        ),
        migrations.AddField(
            model_name="partido",
            name="penaltis_local",
            field=models.PositiveSmallIntegerField(
                blank=True,
                help_text="Goles en la tanda de penaltis (solo eliminatorias / desempate).",
                null=True,
                verbose_name="penaltis local",
            ),
        ),
        migrations.AddField(
            model_name="partido",
            name="penaltis_visitante",
            field=models.PositiveSmallIntegerField(
                blank=True,
                help_text="Goles en la tanda de penaltis (solo eliminatorias / desempate).",
                null=True,
                verbose_name="penaltis visitante",
            ),
        ),
    ]

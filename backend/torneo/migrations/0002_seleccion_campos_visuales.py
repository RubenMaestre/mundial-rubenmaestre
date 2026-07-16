# Generated manually — campos visuales y rename ranking FIFA

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("torneo", "0001_initial"),
    ]

    operations = [
        migrations.RenameField(
            model_name="seleccion",
            old_name="ranking_fifa",
            new_name="posicion_ranking_fifa",
        ),
        migrations.AlterField(
            model_name="seleccion",
            name="codigo_iso",
            field=models.CharField(
                help_text="Ej.: es, us, gb-eng (coincide con /media/flags/{codigo}.png)",
                max_length=8,
                verbose_name="código ISO",
            ),
        ),
        migrations.AddField(
            model_name="seleccion",
            name="continente",
            field=models.CharField(
                blank=True,
                help_text="Ej.: Europa, Sudamérica, África, Norteamérica, Oceanía",
                max_length=48,
            ),
        ),
        migrations.AddField(
            model_name="seleccion",
            name="pais_anfitrion",
            field=models.BooleanField(
                default=False,
                help_text="Marcar en Canadá, México y Estados Unidos",
                verbose_name="país anfitrión",
            ),
        ),
        migrations.AddField(
            model_name="seleccion",
            name="color_primario",
            field=models.CharField(
                blank=True,
                help_text="Hex, ej. #C60B1E",
                max_length=7,
            ),
        ),
        migrations.AddField(
            model_name="seleccion",
            name="color_secundario",
            field=models.CharField(
                blank=True,
                help_text="Hex, ej. #FFC400",
                max_length=7,
            ),
        ),
        migrations.AlterField(
            model_name="seleccion",
            name="posicion_ranking_fifa",
            field=models.PositiveIntegerField(
                blank=True,
                null=True,
                verbose_name="posición ranking FIFA",
            ),
        ),
    ]

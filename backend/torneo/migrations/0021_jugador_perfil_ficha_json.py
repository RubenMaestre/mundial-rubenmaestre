# Generated manually for jugador perfil cache

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("torneo", "0020_alter_seleccionultimosexternoscache_items"),
    ]

    operations = [
        migrations.AddField(
            model_name="jugador",
            name="perfil_ficha_json",
            field=models.JSONField(
                blank=True,
                null=True,
                verbose_name="perfil ficha (cache API)",
                help_text="Club, físico, nacionalidad, etc. desde API-Football /players.",
            ),
        ),
    ]

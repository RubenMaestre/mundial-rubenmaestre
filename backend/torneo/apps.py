from django.apps import AppConfig


class TorneoConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "torneo"
    verbose_name = "Mundial 2026 — Torneo"

    def ready(self) -> None:
        import torneo.signals  # noqa: F401

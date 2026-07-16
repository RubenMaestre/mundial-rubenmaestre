"""Rutas URL raíz del proyecto."""

from django.contrib import admin
from django.urls import include, path

from . import vistas

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/salud/", vistas.vista_salud, name="api_salud"),
    path("api/", include("torneo.urls")),
]

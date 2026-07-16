"""Vistas HTTP de uso general (salud, utilidades)."""

from __future__ import annotations

from django.http import JsonResponse


def vista_salud(_solicitud):
    """Comprobación rápida para balanceadores y scripts de deploy."""
    return JsonResponse(
        {
            "estado": "correcto",
            "servicio": "mundial2026-backend",
        }
    )

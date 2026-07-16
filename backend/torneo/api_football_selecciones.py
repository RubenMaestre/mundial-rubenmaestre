"""
Nombres de equipo nacional tal como los entiende `GET /teams?name=...` en API-Football v3.

Incluye casos especiales (Bosnia, Turquía «Türkiye», Cabo Verde «Cape Verde Islands»).
"""

from __future__ import annotations

# 47 slugs con resolución por nombre exacto; Bosnia se resuelve aparte (search).
SLUG_A_NOMBRE_EQUIPO_API: dict[str, str] = {
    "alemania": "Germany",
    "austria": "Austria",
    "belgica": "Belgium",
    "croacia": "Croatia",
    "espana": "Spain",
    "escocia": "Scotland",
    "francia": "France",
    "inglaterra": "England",
    "noruega": "Norway",
    "paises-bajos": "Netherlands",
    "portugal": "Portugal",
    "republica-checa": "Czech Republic",
    "suecia": "Sweden",
    "suiza": "Switzerland",
    "turquia": "Türkiye",
    "argentina": "Argentina",
    "brasil": "Brazil",
    "colombia": "Colombia",
    "ecuador": "Ecuador",
    "paraguay": "Paraguay",
    "uruguay": "Uruguay",
    "argelia": "Algeria",
    "cabo-verde": "Cape Verde Islands",
    "costa-de-marfil": "Ivory Coast",
    "egipto": "Egypt",
    "ghana": "Ghana",
    "marruecos": "Morocco",
    "republica-democratica-del-congo": "Congo DR",
    "senegal": "Senegal",
    "sudafrica": "South Africa",
    "tunez": "Tunisia",
    "arabia-saudi": "Saudi Arabia",
    "australia": "Australia",
    "catar": "Qatar",
    "corea-del-sur": "South Korea",
    "irak": "Iraq",
    "iran": "Iran",
    "japon": "Japan",
    "jordania": "Jordan",
    "uzbekistan": "Uzbekistan",
    "canada": "Canada",
    "curazao": "Curaçao",
    "estados-unidos": "USA",
    "haiti": "Haiti",
    "mexico": "Mexico",
    "panama": "Panama",
    "nueva-zelanda": "New Zealand",
}

SLUG_BOSNIA = "bosnia-y-herzegovina"
CODIGO_FIFA_BOSNIA = "BIH"

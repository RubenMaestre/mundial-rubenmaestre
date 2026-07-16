# StadiumDB — análisis scraping Mundial 2026

**Fuente:** https://stadiumdb.com/tournaments/world_cup/2026  
**Fecha revisión:** mayo 2026

## Veredicto

| Aspecto | Valoración |
|---------|------------|
| **Viabilidad técnica** | ✅ Alta (HTML estable, tablas parseables) |
| **robots.txt** | ✅ Solo bloquea `/lay-gfx/` |
| **Utilidad para nuestro proyecto** | ✅ Muy alta (16 sedes + calendario completo) |
| **Riesgo legal / ToS** | ⚠️ Revisar términos; sitio comercial (afiliados entradas) |
| **Coordenadas GPS** | ⚠️ No vienen en tabla; hay que geocodificar (Nominatim / manual) |

## Qué ofrece la página

### 1. Tabla de 16 estadios (índice)

Columnas: nombre torneo FIFA, ciudad, país, capacidad mundial.

Ejemplos de nombres FIFA vs reales:

| FIFA (torneo) | Ciudad | Perfil StadiumDB |
|---------------|--------|------------------|
| Mexico City Stadium | Mexico City | `/stadiums/mex/estadio_azteca` |
| Dallas Stadium | Arlington | `/stadiums/usa/cowboys_stadium` |
| Toronto Stadium | Toronto | `/stadiums/can/bmo_field` |

### 2. Ficha torneo por estadio

URL: `/tournaments/world_cup/2026/{slug}`

- Capacidad torneo, país, ciudad
- Partidos asignados (fase, fecha local, rival)
- Texto descriptivo (bueno para `descripcion` / `curiosidades`)

### 3. Ficha permanente del estadio

URL: `/stadiums/{usa|mex|can}/{slug}`

- Nombre real, capacidad habitual, dirección
- Clubes, inauguración, arquitecto
- Galería de imágenes (`/pictures/stadiums/...`)

### 4. Calendario completo (104 partidos)

En la misma página hay tablas por grupo (A–L) con:

- Estadio (enlace)
- Partido (equipos)
- Fecha y hora local (con offset UTC)
- Enlace afiliado a entradas (ignorar en scrape)

**Muy útil para la fase calendario**, en un segundo script o import aparte.

## Estrategia recomendada (sin depender solo del scrape)

1. **JSON manual + comando Django** (como `mundial2026.json` de selecciones)  
   Datos base: país → ciudad → estadio. Coordenadas desde Wikipedia / OSM una vez.

2. **Script `probe_stadiumdb.py`**  
   Extrae listado de 16 sedes + URLs → JSON de referencia para contrastar.

3. **Scrape puntual opcional**  
   - 1 request índice + 16 fichas torneo + 16 perfiles (≈33 peticiones)  
   - Pausa 1–2 s entre peticiones  
   - User-Agent identificable con contacto del sitio

4. **Geocodificación**  
   Dirección o «ciudad + estadio» vía Nominatim (OSM), no desde StadiumDB.

5. **Calendario**  
   Segundo JSON o scrape de tablas de grupos cuando toque cargar `Partido`.

## Legal / buenas prácticas

- No republicar textos largos ni fotos de StadiumDB sin permiso.
- Usar datos **fácticos** (nombre, ciudad, capacidad, fechas) con atribución en docs internas si hace falta.
- No automatizar re-scraping agresivo (Cloudflare delante).
- Alternativa oficial: press kits FIFA / host cities (más lentos de parsear).

## Scripts en esta carpeta

| Script | Uso |
|--------|-----|
| `probe_stadiumdb.py` | Prueba: extrae 16 estadios → `salida/estadios_indice.json` |
| `verificar_tabla_estadios.py` | Localiza la tabla, compara 16 filas y comprueba HTTP de cada enlace |
| `requirements-scraping.txt` | `beautifulsoup4`, `requests` (opcional, venv aparte) |

### Verificación (mayo 2026)

- Tabla = **primera `<table>`** de la página índice (`Tournament name | City | Country | Tournament capacity`).
- **16/16** filas coinciden con el listado FIFA.
- **16/16** enlaces de la columna nombre → `/tournaments/world_cup/2026/{slug}` responden **200**.
- **16/16** tienen perfil permanente `/stadiums/{usa|mex|can}/{slug}` (ej. Guadalajara → `/stadiums/mex/estadio_omnilife`).
- Informe detallado: `salida/verificacion_tabla.json`.

```bash
cd backend/torneo/management/estadios/scraping
pip install -r requirements-scraping.txt
python probe_stadiumdb.py
```

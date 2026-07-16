# JSON de selecciones — Mundial 2026

Datos de importación para el modelo `torneo.Seleccion`.

## Archivos

| Archivo | Uso |
|---------|-----|
| `ejemplo.json` | Contrato de campos + registro de referencia con **todos** los campos rellenados |
| `mundial2026.json` | Las **48** selecciones + bloque `grupos` (A–L) y `grupo_slug` por equipo |

## Campos

### Obligatorios en BD

- `nombre`
- `codigo_iso`

### Recomendados en el JSON

- `slug` — si falta, Django lo genera en `save()` desde `nombre`

### Opcionales (modelo)

| Campo | Tipo JSON | Notas |
|-------|-----------|--------|
| `nombre_oficial` | string | |
| `codigo_fifa` | string | ESP, USA, ENG… |
| `confederacion` | string | UEFA, CONMEBOL, CAF, AFC, CONCACAF, OFC |
| `continente` | string | Europa, Sudamérica, África, Asia, Norteamérica, Oceanía |
| `bandera` | string | URL pública: `https://mundial.rubenmaestre.com/media/flags/{codigo_iso}.png` |
| `posicion_ranking_fifa` | number \| null | Posición en el ranking (no puntos) |
| `entrenador` | string | |
| `grupo_slug` | string \| null | **Solo importación:** slug de `Grupo` ya existente en BD |
| `clasificada` | boolean | default `true` |
| `pais_anfitrion` | boolean | `true` en `ca`, `mx`, `us` |
| `color_primario` | string | Hex `#RRGGBB` |
| `color_secundario` | string | Hex `#RRGGBB` |
| `descripcion` | string | |
| `historial_mundialista` | string | |

`grupo_slug` no es un campo del modelo; el comando de carga debe resolverlo a `grupo_id`.

## Banderas locales

Con `bandera` vacío, el sitio sirve:

`/media/flags/{codigo_iso}.png`

Casos especiales: `gb-eng`, `gb-sct`.

---

## Rellenar con OpenAI (`rellenar_con_openai.py`)

Script que completa `mundial2026.json` **una selección por llamada**, usando búsqueda web de OpenAI para contrastar datos (entrenador, ranking, colores, textos).

### Requisitos

- Clave en `.env` del proyecto: `OPENAI` o `OPENAI_API_KEY`
- Dependencias: `pip install openai python-dotenv` (ya en `backend/requirements.txt`)

### Uso

Desde `backend/`:

```bash
source ../.venv/bin/activate   # o tu venv
pip install -r requirements.txt

# Probar una selección
python torneo/management/selecciones/rellenar_con_openai.py --slug espana

# Ver qué procesaría sin gastar API
python torneo/management/selecciones/rellenar_con_openai.py --solo-vacias --dry-run

# Todas las que falten (guarda tras cada una)
python torneo/management/selecciones/rellenar_con_openai.py --solo-vacias

# Reintentar solo errores / forzar una
python torneo/management/selecciones/rellenar_con_openai.py --slug alemania --forzar
```

Opciones útiles: `--limite 5`, `--pausa 3`, `--model gpt-4o`, `--forzar`.

El progreso queda en `.progreso_openai.json` (slugs completados y errores). El JSON principal se actualiza **después de cada selección** para no perder trabajo si se corta.

### Campos que rellena la IA

`nombre_oficial`, `posicion_ranking_fifa`, `entrenador`, `color_primario`, `color_secundario`, `descripcion`, `historial_mundialista`.

No toca: `codigo_iso`, `codigo_fifa`, `slug`, `confederacion`, `continente`, `bandera` (vacío), `grupo_slug` (null hasta sorteo), `pais_anfitrion` (se fuerza por ISO: `ca`, `mx`, `us`).

---

## Cargar en Django / MySQL

Desde `backend/`:

```bash
python manage.py cargar_selecciones --dry-run
python manage.py cargar_selecciones
```

Importa los 12 `Grupo` y las 48 `Seleccion` desde `mundial2026.json` (idempotente: `update_or_create` por `slug`).

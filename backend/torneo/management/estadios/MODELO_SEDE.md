# Sedes y estadios — modelo de datos

## Dos capas

### `Sede` — ciudad / región mundialista

Contexto turístico, mapa, clima, visitante. **16 sedes** en el Mundial 2026.

| Campo | Ejemplo |
|-------|---------|
| `nombre` | Nueva York / Nueva Jersey |
| `slug` | nueva-york-nueva-jersey |
| `ciudad_principal` | Nueva York |
| `ciudad_estadio` | East Rutherford |
| `region_estado` | New Jersey |
| `pais` | FK → `Pais` |
| `codigo_pais` | US |
| `latitud` / `longitud` | Centro urbano (mapa) |
| `zona_horaria` | America/New_York |
| `descripcion` | Texto turístico |
| `contexto_mundialista` | Por qué importa en el Mundial |
| `clima_general` | Verano caluroso… |
| `imagen_principal` | Foto ciudad |
| `activa` | True |

### `Estadio` — recinto deportivo

Capacidad, superficie, partidos, ficha deportiva. **FK `sede`** (1 sede → N estadios; en 2026 suele ser 1:1).

| Campo | Ejemplo |
|-------|---------|
| `nombre` | MetLife Stadium |
| `slug` | metlife-stadium |
| `nombre_fifa` | New York New Jersey Stadium |
| `sede` | FK → `Sede` |
| `ciudad` | East Rutherford |
| `capacidad` | 82500 |
| `latitud` / `longitud` | Recinto (opcional, distinto de la sede) |
| `anio_inauguracion` | 2010 |
| `superficie` | Césped natural |
| `equipo_local` | Giants / Jets |
| `imagen_principal` | Foto estadio |
| `descripcion` / `curiosidades` | Ficha |
| `es_sede_inaugural` / `es_sede_final` | Mundial 2026 |
| `fase_maxima` | final |
| `activo` | True |

### `Partido`

- FK **`estadio`** (no a `Sede` directamente)
- Sede del partido: `partido.estadio.sede`

## API

| Ruta | Uso |
|------|-----|
| `GET /api/sedes/` | Mapa y listado de sedes |
| `GET /api/sedes/<slug>/` | Ficha sede |
| `GET /api/estadios/` | Listado recintos |
| `GET /api/estadios/<slug>/` | Ficha estadio + sede anidada |

## `Ciudad` (legacy)

Modelo `Ciudad` sigue existiendo por si se reutiliza; sedes y estadios usan campos de texto + FK `Pais`.

## Datos scrapeados

JSON en `datos/{slug}/` — al cargar: crear **Sede** + **Estadio** por cada una de las 16.

# Análisis ficha de estadio — StadiumDB (ejemplo MetLife)

**Ejemplo:** [New York New Jersey Stadium (torneo)](https://stadiumdb.com/tournaments/world_cup/2026/meadowlands_stadium)  
**Perfil:** [MetLife Stadium](https://stadiumdb.com/stadiums/usa/meadowlands_stadium)

## Acceso técnico

| Recurso | HTTP | Accesible |
|---------|------|-----------|
| Ficha torneo `/tournaments/world_cup/2026/{slug}` | 200 | ✅ |
| Perfil `/stadiums/{usa\|mex\|can}/{slug}` | 200 | ✅ |
| Imágenes `/pictures/stadiums/.../*.jpg` | 200 (image/jpeg) | ✅ |

## Datos extraíbles — ficha torneo 2026

| Campo nuestro | Fuente en página |
|---------------|------------------|
| `nombre` (FIFA) | H1: «New York New Jersey Stadium» |
| `capacidad` (torneo) | Tabla: Tournament capacity → 82 500 |
| `ciudad` | Tabla: City → East Rutherford |
| `pais` | Tabla: Country → United States of America |
| `descripcion` / `curiosidades` | Texto bajo «tournament stadium description» |
| Nombre real | Texto: «MetLife Stadium» (no solo tabla) |
| Partidos en este estadio | Tabla Fixture / Date / Phase (ej. 8 en MetLife) |
| `url` perfil | Enlace a `/stadiums/usa/meadowlands_stadium` |

## Datos extraíbles — perfil permanente

| Campo | Ejemplo MetLife |
|-------|----------------|
| Nombre oficial | MetLife Stadium (New Meadowlands Stadium) |
| Capacidad habitual | 82 500 |
| Inauguración | 10.04.2010 |
| Construcción / coste | 2007–2010, 1,6 mld $ |
| Arquitectura | Ewing Cole, Skanska AB, 360 Architecture |
| **Dirección** | 50 State Highway 120, East Rutherford, NJ 07073 |
| Clubes | NY Jets, NY Giants |

La **dirección** es clave para geocodificar lat/lng (Nominatim).

## Imágenes

- Ruta: `https://stadiumdb.com/pictures/stadiums/{usa|mex|can}/{slug}/{slug}NNm.jpg`
- En MetLife: **~36 URLs** por estadio (torneo + perfil comparten galería).
- Descarga directa funciona (sin login).

### ⚠️ Copyright imágenes

Muchas fotos son de **terceros con licencia Creative Commons** (ej. «© Anthony Quintano (CC BY 2.0)»).  
**No conviene** copiarlas al servidor sin:

1. Revisar licencia de cada imagen.
2. Atribución correcta, o
3. Usar solo **una imagen propia / Wikipedia Commons / press FIFA**, o
4. Enlazar a StadiumDB sin hotlink masivo en producción.

Para MVP: guardar **1 URL externa** en `imagen` o descargar solo si licencia clara.

## Qué NO viene listo

- Latitud / longitud (hay que geocodificar dirección).
- Slug Django (lo generamos nosotros).
- Zona horaria (inferir de ciudad/estado).

## Conclusión

**Sí, todo es accesible técnicamente** para scrape educado (pausa entre requests).  
Para producto: datos factuales + textos propios o resumidos; imágenes con cuidado legal.

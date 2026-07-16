# Estadios Mundial 2026 — datos scrapeados

Datos extraídos de [StadiumDB](https://stadiumdb.com/tournaments/world_cup/2026) para revisión manual antes de cargar en Django.

## Estructura

```
estadios/
  scrape_stadiumdb.py      # script principal
  datos/
    _manifest.json         # resumen de la última ejecución
    meadowlands_stadium/
      meadowlands_stadium.json
      imagenes/*.jpg
    estadio_azteca/
      ...
```

## Uso

### 1. Scrape StadiumDB (referencia)

```bash
cd backend/torneo/management/estadios
pip install -r scraping/requirements-scraping.txt
python scrape_stadiumdb.py
```

### 2. OpenAI → sede + estadio (español, 1:1)

```bash
cd backend
pip install openai python-dotenv
python torneo/management/estadios/rellenar_con_openai.py --dry-run
python torneo/management/estadios/rellenar_con_openai.py --slug meadowlands_stadium
python torneo/management/estadios/rellenar_con_openai.py --solo-vacias
python torneo/management/estadios/rellenar_con_openai.py   # las 16
```

Salida:

```
sedes/nueva-york-nueva-jersey.json
estadios/metlife-stadium.json
```

Contrato: `ejemplo.json`. No envía partidos, fotos ni noticias a OpenAI.

### 3. Publicar imágenes en el frontend

```bash
python torneo/management/estadios/publicar_imagenes_estadios.py
```

Copia `datos/*/imagenes/*NN.jpg` → `frontend/public/estadios/{nombre}.jpg` y actualiza `imagen_principal` en los JSON de estadio.

### 4. Cargar en Django

```bash
python manage.py cargar_sedes
python manage.py cargar_sedes --dry-run
```

## Contenido de cada JSON

- Datos del **índice** (nombre FIFA, ciudad, capacidad torneo)
- Ficha **torneo**: tabla resumen, partidos en ese estadio, secciones Q&A con descripciones
- Ficha **perfil permanente**: nombre real, dirección, construcción, secciones descriptivas
- Lista de **imágenes** (URL, atribución CC si aparece, ruta local)
- **Noticias** relacionadas (títulos + enlaces)

## Legal

Uso interno / selección de una foto con licencia revisada. No publicar textos ni galerías completas sin permiso.

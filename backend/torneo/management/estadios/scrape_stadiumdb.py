#!/usr/bin/env python3
"""
Descarga datos e imágenes de StadiumDB (Mundial 2026) — un JSON + carpeta de fotos por estadio.

No escribe en Django. Salida en:
  backend/torneo/management/estadios/datos/{slug_torneo}/
    {slug_torneo}.json
    imagenes/*.jpg

Uso:
  cd backend/torneo/management/estadios
  pip install -r scraping/requirements-scraping.txt
  python scrape_stadiumdb.py
  python scrape_stadiumdb.py --slug meadowlands_stadium   # solo uno
  python scrape_stadiumdb.py --sin-imagenes               # solo JSON
"""

from __future__ import annotations

import argparse
import json
import re
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup, Tag

BASE = "https://stadiumdb.com"
INDEX_URL = f"{BASE}/tournaments/world_cup/2026"
ROOT_DIR = Path(__file__).resolve().parent
DATOS_DIR = ROOT_DIR / "datos"

HEADERS = {
    "User-Agent": (
        "Mundial2026-DataResearch/1.0 "
        "(+https://mundial.rubenmaestre.com; contacto: data@rubenmaestre.com)"
    ),
    "Accept-Language": "en-US,en;q=0.9",
}

PAIS_FLAG = {
    "usa": "us",
    "us": "us",
    "mex": "mx",
    "can": "ca",
}


def fetch(url: str, session: requests.Session) -> str:
    r = session.get(url, headers=HEADERS, timeout=45)
    r.raise_for_status()
    return r.text


def download_file(url: str, dest: Path, session: requests.Session) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.is_file() and dest.stat().st_size > 0:
        return
    r = session.get(url, headers=HEADERS, timeout=60, stream=True)
    r.raise_for_status()
    with dest.open("wb") as f:
        for chunk in r.iter_content(chunk_size=65536):
            if chunk:
                f.write(chunk)


def normalizar_clave(texto: str) -> str:
    t = texto.strip().lower()
    t = re.sub(r"[^\w\s]", "", t)
    return re.sub(r"\s+", "_", t)


def parse_numero_capacidad(texto: str) -> int | str:
    limpio = re.sub(r"\s+", "", texto)
    if limpio.isdigit():
        return int(limpio)
    solo_digitos = re.sub(r"[^\d]", "", limpio)
    return int(solo_digitos) if solo_digitos else texto.strip()


def parse_tabla_clave_valor(table: Tag) -> dict[str, str]:
    datos: dict[str, str] = {}
    for tr in table.find_all("tr"):
        cells = tr.find_all(["th", "td"])
        if len(cells) < 2:
            continue
        k = cells[0].get_text(strip=True)
        v = cells[1].get_text(" ", strip=True)
        if not k:
            if datos:
                ultima = list(datos.keys())[-1]
                datos[f"{ultima}_detalle"] = v
            continue
        datos[normalizar_clave(k)] = v
    return datos


def parse_tabla_partidos(table: Tag) -> list[dict]:
    headers = [th.get_text(strip=True) for th in table.find_all("th")]
    if not headers or "fixture" not in headers[0].lower():
        return []
    filas = []
    for tr in table.find_all("tr")[1:]:
        tds = tr.find_all("td")
        if len(tds) < 3:
            continue
        fila = {
            "fixture": tds[0].get_text(strip=True),
            "asistencia": tds[1].get_text(strip=True) if len(tds) > 1 else "",
            "fecha_local": tds[2].get_text(strip=True) if len(tds) > 2 else "",
            "fase": tds[3].get_text(strip=True) if len(tds) > 3 else "",
        }
        ticket_a = tr.find("a", href=True)
        if ticket_a and "ticket" in ticket_a.get("href", "").lower():
            fila["url_entradas"] = urljoin(BASE, ticket_a["href"])
        filas.append(fila)
    return filas


def parse_secciones_desde(soup: BeautifulSoup, inicio: Tag, parar_en: set[str]) -> list[dict]:
    """Recoge bloques h3 + párrafos hasta encontrar un h2 de parada."""
    secciones: list[dict] = []
    titulo_bloque = ""
    h2 = inicio if inicio.name == "h2" else None
    if h2:
        titulo_bloque = h2.get_text(" ", strip=True)

    cursor: Tag | None = inicio.find_next_sibling() if h2 else inicio
    while cursor:
        if cursor.name == "h2":
            texto = cursor.get_text(" ", strip=True).lower()
            if any(p in texto for p in parar_en):
                break
        if cursor.name == "h3":
            titulo = cursor.get_text(" ", strip=True)
            parrafos: list[str] = []
            sib = cursor.find_next_sibling()
            while sib and sib.name not in ("h2", "h3"):
                if sib.name == "p":
                    t = sib.get_text(" ", strip=True)
                    if t:
                        parrafos.append(t)
                sib = sib.find_next_sibling()
            if titulo or parrafos:
                secciones.append({"titulo": titulo, "parrafos": parrafos})
        cursor = cursor.find_next_sibling()
    if titulo_bloque and secciones:
        secciones[0]["bloque_h2"] = titulo_bloque
    return secciones


def encontrar_h2(soup: BeautifulSoup, *fragmentos: str) -> Tag | None:
    frag = [f.lower() for f in fragmentos]
    for h2 in soup.find_all("h2"):
        t = h2.get_text(" ", strip=True).lower()
        if all(f in t for f in frag):
            return h2
    return None


def parse_pagina_torneo(html: str, url: str) -> dict:
    soup = BeautifulSoup(html, "html.parser")
    h1 = soup.find("h1")
    nombre = ""
    if h1:
        nombre = h1.get_text(" ", strip=True)
        if "stadium database" in nombre.lower():
            for tag in soup.find_all("h1"):
                t = tag.get_text(" ", strip=True)
                if "stadium database" not in t.lower():
                    nombre = t
                    break

    resumen: dict[str, str] = {}
    partidos: list[dict] = []
    for table in soup.find_all("table"):
        ths = [th.get_text(strip=True).lower() for th in table.find_all("th")]
        if ths and "fixture" in ths[0]:
            partidos = parse_tabla_partidos(table)
        elif ths and ("tournament capacity" in " ".join(ths) or "capacity" in ths[0]):
            resumen = parse_tabla_clave_valor(table)
        elif not resumen and table.find("th"):
            kv = parse_tabla_clave_valor(table)
            if kv.get("country") or kv.get("tournament_capacity"):
                resumen = kv

    url_perfil = ""
    nombre_real = ""
    for a in soup.find_all("a", href=True):
        h = a["href"]
        if "/stadiums/" in h and "/pictures/" not in h:
            url_perfil = h if h.startswith("http") else urljoin(BASE, h)
            texto = a.get_text(strip=True)
            if texto and len(texto) > 3 and "learn more" not in texto.lower():
                nombre_real = texto[:200]
            break

    h2_desc = encontrar_h2(soup, "tournament stadium description") or encontrar_h2(
        soup, "stadium description"
    )
    secciones: list[dict] = []
    if h2_desc:
        secciones = parse_secciones_desde(
            soup,
            h2_desc,
            {"non-tournament", "related news", "pictures"},
        )

    parrafos_intro: list[str] = []
    if h2_desc:
        sib = h2_desc.find_next_sibling()
        while sib and sib.name not in ("h3", "h2", "table"):
            if sib.name == "p":
                t = sib.get_text(" ", strip=True)
                if t:
                    parrafos_intro.append(t)
            sib = sib.find_next_sibling()

    return {
        "url": url,
        "nombre_fifa": nombre,
        "nombre_real_hint": nombre_real,
        "url_perfil": url_perfil,
        "resumen_tabla": resumen,
        "partidos_en_estadio": partidos,
        "introduccion": parrafos_intro,
        "secciones": secciones,
    }


def parse_pagina_perfil(html: str, url: str) -> dict:
    soup = BeautifulSoup(html, "html.parser")
    h1 = soup.find("h1")
    nombre = ""
    for tag in soup.find_all("h1"):
        t = tag.get_text(" ", strip=True)
        if "stadium database" not in t.lower():
            nombre = t
            break

    resumen: dict[str, str] = {}
    for table in soup.find_all("table"):
        kv = parse_tabla_clave_valor(table)
        if kv.get("capacity") or kv.get("country") or kv.get("city"):
            resumen = kv
            break

    h2_desc = encontrar_h2(soup, "stadium description")
    secciones: list[dict] = []
    if h2_desc:
        secciones = parse_secciones_desde(
            soup, h2_desc, {"pictures", "related news", "non-tournament"}
        )

    return {
        "url": url,
        "nombre": nombre,
        "resumen_tabla": resumen,
        "secciones": secciones,
    }


def parse_galeria_li(soup: BeautifulSoup) -> list[dict]:
    items: list[dict] = []
    for ul in soup.find_all("ul"):
        for li in ul.find_all("li", recursive=False):
            texto = li.get_text(" ", strip=True)
            a = li.find("a", href=True)
            if not a or "/pictures/" not in a["href"]:
                continue
            url_img = urljoin(BASE, a["href"])
            fecha = ""
            autor_licencia = texto
            m = re.match(r"^(\d{2}\.\d{2}\.\d{4})\s*(.*)$", texto)
            if m:
                fecha = m.group(1)
                autor_licencia = m.group(2).strip()
            items.append(
                {
                    "url": url_img,
                    "fecha": fecha,
                    "atribucion": autor_licencia,
                    "alt": a.get("title") or "",
                }
            )
    return items


def recoger_urls_imagen(soup: BeautifulSoup) -> list[str]:
    urls: list[str] = []
    visto: set[str] = set()
    for tag in soup.find_all(["a", "img"]):
        href = tag.get("href") or tag.get("src") or ""
        if "/pictures/stadiums/" not in href:
            continue
        if not re.search(r"\.(jpg|jpeg|png|webp)(\?|$)", href, re.I):
            continue
        full = urljoin(BASE, href)
        if full not in visto:
            visto.add(full)
            urls.append(full)
    return urls


def parse_noticias(soup: BeautifulSoup) -> list[dict]:
    noticias: list[dict] = []
    h2_news = encontrar_h2(soup, "related news")
    if not h2_news:
        return noticias
    cursor = h2_news.find_next_sibling()
    while cursor:
        if cursor.name == "h2" and "related" not in cursor.get_text().lower():
            break
        if cursor.name in ("h2", "h3"):
            a = cursor.find("a", href=True)
            titulo = cursor.get_text(" ", strip=True)
            if len(titulo) > 15:
                noticias.append(
                    {
                        "titulo": titulo[:300],
                        "url": urljoin(BASE, a["href"]) if a else "",
                    }
                )
        cursor = cursor.find_next_sibling()
        if len(noticias) >= 25:
            break
    return noticias


def parse_indice(html: str) -> list[dict]:
    soup = BeautifulSoup(html, "html.parser")
    for table in soup.find_all("table"):
        headers = [th.get_text(strip=True).lower() for th in table.find_all("th")]
        if "tournament" in " ".join(headers) and "capacity" in " ".join(headers):
            filas = []
            for tr in table.find_all("tr")[1:]:
                tds = tr.find_all("td")
                if len(tds) < 4:
                    continue
                a = tds[0].find("a", href=True)
                if not a:
                    continue
                href = a["href"]
                url_torneo = href if href.startswith("http") else urljoin(BASE, href)
                slug = href.rstrip("/").split("/")[-1]
                flag_img = tds[2].find("img", src=True)
                codigo_pais = ""
                if flag_img:
                    m = re.search(r"/flags/(\w+)\.png", flag_img["src"])
                    if m:
                        codigo_pais = PAIS_FLAG.get(m.group(1), m.group(1))
                cap_text = tds[3].get_text(strip=True)
                filas.append(
                    {
                        "nombre_torneo": a.get_text(strip=True),
                        "slug_torneo": slug,
                        "url_torneo": url_torneo,
                        "ciudad": tds[1].get_text(strip=True),
                        "pais_tabla": tds[2].get_text(strip=True),
                        "codigo_pais_iso": codigo_pais,
                        "capacidad_torneo": parse_numero_capacidad(cap_text),
                    }
                )
            return filas
    raise RuntimeError("No se encontró la tabla de 16 estadios en el índice")


def slug_pais_imagenes(url_perfil: str, urls: list[str]) -> str:
    m = re.search(r"/stadiums/(usa|mex|can)/", url_perfil)
    if m:
        return m.group(1)
    for u in urls:
        m2 = re.search(r"/pictures/stadiums/(usa|mex|can)/", u)
        if m2:
            return m2.group(1)
    return "usa"


def scrape_estadio(
    indice: dict,
    session: requests.Session,
    *,
    descargar_imagenes: bool,
    pausa: float,
) -> dict:
    slug = indice["slug_torneo"]
    print(f"  → {indice['nombre_torneo']} ({slug})")

    html_torneo = fetch(indice["url_torneo"], session)
    time.sleep(pausa)
    torneo = parse_pagina_torneo(html_torneo, indice["url_torneo"])

    perfil: dict | None = None
    url_perfil = torneo.get("url_perfil") or ""
    if url_perfil:
        html_perfil = fetch(url_perfil, session)
        time.sleep(pausa)
        perfil = parse_pagina_perfil(html_perfil, url_perfil)
        soup_perfil = BeautifulSoup(html_perfil, "html.parser")
        soup_torneo = BeautifulSoup(html_torneo, "html.parser")
    else:
        soup_perfil = BeautifulSoup("", "html.parser")
        soup_torneo = BeautifulSoup(html_torneo, "html.parser")

    galeria = parse_galeria_li(soup_torneo) + parse_galeria_li(soup_perfil)
    urls_img = recoger_urls_imagen(soup_torneo) + recoger_urls_imagen(soup_perfil)
    for g in galeria:
        if g["url"] not in urls_img:
            urls_img.append(g["url"])

    # dedupe galeria by url
    galeria_map = {g["url"]: g for g in galeria}
    galeria = list(galeria_map.values())

    noticias = parse_noticias(soup_torneo) + parse_noticias(soup_perfil)
    noticias_map = {n["titulo"]: n for n in noticias if n.get("titulo")}
    noticias = list(noticias_map.values())[:30]

    estadio_dir = DATOS_DIR / slug
    img_dir = estadio_dir / "imagenes"
    imagenes_out: list[dict] = []

    if descargar_imagenes and urls_img:
        img_dir.mkdir(parents=True, exist_ok=True)

    vistos_archivo: set[str] = set()
    for url_img in urls_img:
        nombre_archivo = urlparse(url_img).path.split("/")[-1]
        if nombre_archivo in vistos_archivo:
            continue
        vistos_archivo.add(nombre_archivo)
        meta = galeria_map.get(url_img, {})
        entrada = {
            "url": url_img,
            "archivo": f"imagenes/{nombre_archivo}",
            "fecha": meta.get("fecha", ""),
            "atribucion": meta.get("atribucion", ""),
            "alt": meta.get("alt", ""),
        }
        if descargar_imagenes:
            try:
                download_file(url_img, estadio_dir / "imagenes" / nombre_archivo, session)
                entrada["descargada"] = True
            except Exception as exc:
                entrada["descargada"] = False
                entrada["error_descarga"] = str(exc)
        imagenes_out.append(entrada)

    payload = {
        "version": 1,
        "scraped_at": datetime.now(timezone.utc).isoformat(),
        "fuente": {
            "sitio": "stadiumdb.com",
            "indice": INDEX_URL,
            "torneo": indice["url_torneo"],
            "perfil": url_perfil,
        },
        "slug": slug,
        "pais_imagenes_stadiumdb": slug_pais_imagenes(url_perfil, urls_img),
        "indice": indice,
        "torneo": torneo,
        "perfil": perfil,
        "imagenes": imagenes_out,
        "total_imagenes": len(imagenes_out),
        "noticias_relacionadas": noticias,
        "notas_legales": (
            "Textos e imágenes © sus autores / StadiumDB. "
            "Revisar licencias antes de publicar. Solo archivo de trabajo interno."
        ),
    }

    json_path = estadio_dir / f"{slug}.json"
    estadio_dir.mkdir(parents=True, exist_ok=True)
    with json_path.open("w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"     JSON: {json_path} ({len(imagenes_out)} imágenes)")
    return payload


def main() -> None:
    parser = argparse.ArgumentParser(description="Scrape StadiumDB → JSON + fotos por estadio")
    parser.add_argument("--slug", help="Solo un slug_torneo (ej. meadowlands_stadium)")
    parser.add_argument("--sin-imagenes", action="store_true", help="No descargar JPG")
    parser.add_argument("--pausa", type=float, default=1.2, help="Segundos entre peticiones HTML")
    args = parser.parse_args()

    session = requests.Session()
    DATOS_DIR.mkdir(parents=True, exist_ok=True)

    print(f"GET índice: {INDEX_URL}")
    estadios = parse_indice(fetch(INDEX_URL, session))
    print(f"  {len(estadios)} estadios en índice")

    if args.slug:
        estadios = [e for e in estadios if e["slug_torneo"] == args.slug]
        if not estadios:
            raise SystemExit(f"Slug no encontrado: {args.slug}")

    resumen: list[dict] = []
    for i, est in enumerate(estadios):
        print(f"[{i + 1}/{len(estadios)}]")
        try:
            payload = scrape_estadio(
                est,
                session,
                descargar_imagenes=not args.sin_imagenes,
                pausa=args.pausa,
            )
            resumen.append(
                {
                    "slug": est["slug_torneo"],
                    "nombre": est["nombre_torneo"],
                    "imagenes": payload["total_imagenes"],
                    "partidos": len(payload["torneo"].get("partidos_en_estadio", [])),
                    "ok": True,
                }
            )
        except Exception as exc:
            print(f"     ERROR: {exc}")
            resumen.append(
                {
                    "slug": est["slug_torneo"],
                    "nombre": est["nombre_torneo"],
                    "ok": False,
                    "error": str(exc),
                }
            )
        time.sleep(args.pausa)

    manifest = {
        "scraped_at": datetime.now(timezone.utc).isoformat(),
        "total": len(resumen),
        "estadios": resumen,
    }
    manifest_path = DATOS_DIR / "_manifest.json"
    with manifest_path.open("w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"\nManifiesto: {manifest_path}")
    ok = sum(1 for r in resumen if r.get("ok"))
    print(f"Completados: {ok}/{len(resumen)}")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
Prueba de extracción desde StadiumDB — Mundial 2026.
No escribe en Django; genera JSON de referencia en salida/.

Uso:
  python probe_stadiumdb.py
  python probe_stadiumdb.py --perfiles   # + 1 request por estadio (lento, educado)
"""

from __future__ import annotations

import argparse
import json
import re
import time
from pathlib import Path

import requests
from bs4 import BeautifulSoup

BASE = "https://stadiumdb.com"
INDEX_URL = f"{BASE}/tournaments/world_cup/2026"
SALIDA_DIR = Path(__file__).resolve().parent / "salida"

HEADERS = {
    "User-Agent": (
        "Mundial2026-DataResearch/1.0 "
        "(+https://mundial.rubenmaestre.com; contacto: data@rubenmaestre.com)"
    ),
    "Accept-Language": "en-US,en;q=0.9",
}

PAIS_FLAG = {
    "usa": ("us", "Estados Unidos"),
    "us": ("us", "Estados Unidos"),
    "mex": ("mx", "México"),
    "can": ("ca", "Canadá"),
}


def fetch(url: str, session: requests.Session) -> str:
    r = session.get(url, headers=HEADERS, timeout=30)
    r.raise_for_status()
    return r.text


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
                url_torneo = href if href.startswith("http") else BASE + href
                slug = href.rstrip("/").split("/")[-1]
                flag_img = tds[2].find("img", src=True)
                codigo_pais = ""
                if flag_img:
                    m = re.search(r"/flags/(\w+)\.png", flag_img["src"])
                    if m:
                        codigo_pais = PAIS_FLAG.get(m.group(1), (m.group(1), ""))[0]
                cap = re.sub(r"\s+", "", tds[3].get_text(strip=True))
                filas.append(
                    {
                        "nombre_torneo": a.get_text(strip=True),
                        "slug_torneo": slug,
                        "url_torneo": url_torneo,
                        "ciudad": tds[1].get_text(strip=True),
                        "codigo_pais_iso": codigo_pais,
                        "capacidad_torneo": int(cap) if cap.isdigit() else cap,
                    }
                )
            return filas
    raise RuntimeError("No se encontró la tabla de 16 estadios")


def parse_perfil_torneo(html: str) -> dict:
    soup = BeautifulSoup(html, "html.parser")
    out: dict = {}
    for tr in soup.find_all("tr"):
        cells = tr.find_all(["th", "td"])
        if len(cells) >= 2:
            k = cells[0].get_text(strip=True).lower()
            v = cells[1].get_text(strip=True)
            if k:
                out[k] = v
    # enlace al perfil permanente /stadiums/xx/slug
    for a in soup.find_all("a", href=True):
        h = a["href"]
        if "/pictures/" in h:
            continue
        if "/stadiums/" in h:
            out["url_perfil"] = h if h.startswith("http") else BASE + h
            texto = a.get_text(strip=True)
            if texto and len(texto) > 3 and "learn more" not in texto.lower():
                out["nombre_real_hint"] = texto[:120]
            break
    return out


def parse_perfil_estadio(html: str) -> dict:
    soup = BeautifulSoup(html, "html.parser")
    datos: dict = {}
    for tr in soup.find_all("tr"):
        cells = tr.find_all(["th", "td"])
        if len(cells) >= 2:
            k = cells[0].get_text(strip=True)
            v = cells[1].get_text(strip=True)
            if k:
                datos[k] = v
    return datos


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--perfiles",
        action="store_true",
        help="Visitar cada ficha torneo (+ perfil permanente si existe)",
    )
    parser.add_argument("--pausa", type=float, default=1.5)
    args = parser.parse_args()

    SALIDA_DIR.mkdir(parents=True, exist_ok=True)
    session = requests.Session()

    print(f"GET {INDEX_URL}")
    estadios = parse_indice(fetch(INDEX_URL, session))
    print(f"  → {len(estadios)} estadios")

    if args.perfiles:
        for i, est in enumerate(estadios):
            print(f"[{i + 1}/{len(estadios)}] {est['nombre_torneo']}")
            try:
                html_t = fetch(est["url_torneo"], session)
                est["meta_torneo"] = parse_perfil_torneo(html_t)
                url_p = est.get("meta_torneo", {}).get("url_perfil")
                if url_p:
                    time.sleep(args.pausa)
                    est["meta_perfil"] = parse_perfil_estadio(
                        fetch(url_p, session)
                    )
            except Exception as exc:
                est["error"] = str(exc)
            time.sleep(args.pausa)

    out_path = SALIDA_DIR / "estadios_indice.json"
    payload = {
        "fuente": INDEX_URL,
        "total": len(estadios),
        "notas": "Solo referencia; no importar textos con copyright sin revisar.",
        "estadios": estadios,
    }
    with out_path.open("w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"Guardado: {out_path}")


if __name__ == "__main__":
    main()

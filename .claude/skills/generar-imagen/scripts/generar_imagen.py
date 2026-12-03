#!/usr/bin/env python3
"""Genera o edita imágenes con la API de Gemini (Google AI Studio) y guarda un PNG.

Uso:
    generar_imagen.py "prompt" salida.png
    generar_imagen.py --formato 9:16 "prompt" salida.png
    generar_imagen.py --ref foto.jpg "pon este anillo sobre mármol blanco" salida.png
    generar_imagen.py --n 3 "prompt" salida.png          # 3 variantes: salida-01.png, ...

Clave: variable de entorno GEMINI_API_KEY (o GOOGLE_API_KEY).
Sin dependencias externas: solo la biblioteca estándar de Python.
"""
from __future__ import annotations

import argparse
import base64
import json
import mimetypes
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

MODELO_POR_DEFECTO = os.environ.get("GEMINI_IMAGE_MODEL", "gemini-2.5-flash-image")
API = "https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent"
FORMATOS = ("1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9")

# Estilo de la casa: se añade al prompt salvo con --sin-estilo.
ESTILO_MARCA = (
    "Fotografía profesional de joyería artesanal, estilo editorial elegante y cálido, "
    "luz natural suave, enfoque nítido en la pieza, metales con brillo realista, "
    "piedras con reflejos naturales, composición limpia, sin texto ni marcas de agua."
)


def leer_clave() -> str:
    clave = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if clave:
        return clave
    # En los entornos cloud de Claude Code el proxy inyecta la clave real en la
    # cabecera; basta con un valor de relleno.
    if os.environ.get("CLAUDE_CODE_REMOTE"):
        return "inyectada-por-el-proxy"
    print("Error: falta la clave. Define GEMINI_API_KEY (consíguela en aistudio.google.com).",
          file=sys.stderr)
    sys.exit(1)


def parte_imagen(ruta: str) -> dict:
    p = Path(ruta)
    if not p.is_file():
        print(f"Error: no encuentro la imagen {ruta}", file=sys.stderr)
        sys.exit(1)
    mime = mimetypes.guess_type(p.name)[0] or "image/png"
    return {"inline_data": {"mime_type": mime, "data": base64.b64encode(p.read_bytes()).decode()}}


def llamar_api(modelo: str, clave: str, prompt: str, refs: list[str], formato: str | None) -> tuple[list[bytes], str]:
    partes: list[dict] = [{"text": prompt}] + [parte_imagen(r) for r in refs]
    config: dict = {"responseModalities": ["TEXT", "IMAGE"]}
    if formato:
        config["imageConfig"] = {"aspectRatio": formato}
    cuerpo = json.dumps({"contents": [{"parts": partes}], "generationConfig": config}).encode()
    req = urllib.request.Request(
        API.format(modelo=modelo), data=cuerpo, method="POST",
        headers={"Content-Type": "application/json", "x-goog-api-key": clave},
    )
    for intento in range(4):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                datos = json.loads(r.read())
            break
        except urllib.error.HTTPError as e:
            detalle = e.read().decode(errors="replace")
            if e.code in (429, 500, 502, 503) and intento < 3:
                espera = 2 ** (intento + 2)
                print(f"Error {e.code} (límite o servidor ocupado), reintento en {espera}s...", file=sys.stderr)
                time.sleep(espera)
                continue
            if e.code == 429:
                print("Límite de la cuota gratuita alcanzado (por minuto o por día). "
                      "Espera un poco o mañana se renueva.", file=sys.stderr)
            print(f"Error {e.code}: {detalle}", file=sys.stderr)
            sys.exit(1)
        except urllib.error.URLError as e:
            if intento < 3:
                time.sleep(2 ** (intento + 1))
                continue
            print(f"Error de red: {e.reason}", file=sys.stderr)
            sys.exit(1)

    imagenes: list[bytes] = []
    textos: list[str] = []
    for cand in datos.get("candidates", []):
        for parte in (cand.get("content") or {}).get("parts", []):
            inline = parte.get("inlineData") or parte.get("inline_data")
            if inline and inline.get("data"):
                imagenes.append(base64.b64decode(inline["data"]))
            elif parte.get("text"):
                textos.append(parte["text"])
    if not imagenes:
        motivo = datos.get("promptFeedback") or [c.get("finishReason") for c in datos.get("candidates", [])]
        print(f"La API no devolvió imagen. Motivo: {motivo}\n{' '.join(textos)}", file=sys.stderr)
        sys.exit(1)
    return imagenes, " ".join(textos).strip()


def main() -> None:
    ap = argparse.ArgumentParser(description="Genera imágenes con Gemini (Google AI Studio).")
    ap.add_argument("prompt", help="Descripción de la imagen")
    ap.add_argument("salida", nargs="?", help="Ruta del PNG (por defecto: imagenes-generadas/<fecha>.png)")
    ap.add_argument("--ref", action="append", default=[], help="Imagen de referencia o a editar (repetible)")
    ap.add_argument("--formato", choices=FORMATOS, help="Proporción: 1:1, 4:5 (feed IG), 9:16 (stories/reels), 16:9 ...")
    ap.add_argument("--n", type=int, default=1, help="Número de variantes (1-4)")
    ap.add_argument("--modelo", default=MODELO_POR_DEFECTO, help=f"Modelo (por defecto {MODELO_POR_DEFECTO})")
    ap.add_argument("--sin-estilo", action="store_true", help="No añadir el estilo de marca al prompt")
    ap.add_argument("--dry-run", action="store_true", help="Muestra el prompt final sin llamar a la API")
    a = ap.parse_args()

    if not 1 <= a.n <= 4:
        sys.exit("Error: --n debe estar entre 1 y 4")
    prompt = a.prompt if a.sin_estilo else f"{a.prompt}\n\nEstilo: {ESTILO_MARCA}"
    salida = Path(a.salida) if a.salida else Path("imagenes-generadas") / time.strftime("%Y%m%d-%H%M%S.png")
    if salida.suffix.lower() != ".png":
        salida = salida.with_suffix(".png")

    if a.dry_run:
        print(f"Modelo:  {a.modelo}\nFormato: {a.formato or 'por defecto'}\nRefs:    {a.ref or '-'}\n"
              f"Salida:  {salida}\nPrompt:\n{prompt}")
        return

    clave = leer_clave()
    salida.parent.mkdir(parents=True, exist_ok=True)
    guardadas: list[Path] = []
    for i in range(a.n):
        imgs, texto = llamar_api(a.modelo, clave, prompt, a.ref, a.formato)
        destino = salida if a.n == 1 else salida.with_name(f"{salida.stem}-{i + 1:02d}.png")
        destino.write_bytes(imgs[0])
        guardadas.append(destino)
        print(f"✅ {destino}")
        if texto:
            print(f"   Nota del modelo: {texto[:300]}")
    (salida.with_suffix(".json")).write_text(json.dumps(
        {"prompt": a.prompt, "modelo": a.modelo, "formato": a.formato, "refs": a.ref,
         "archivos": [str(p) for p in guardadas], "fecha": time.strftime("%Y-%m-%d %H:%M:%S")},
        ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

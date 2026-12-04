---
name: generar-imagen
description: Genera o edita imágenes (PNG) con la API de Gemini de Google AI Studio, con el estilo de fotografía de joyería de Moreno Santos Joiers. Úsala cuando se pida crear una imagen, una foto de producto, un fondo, una imagen para Instagram/stories/web, variantes de una imagen, o editar una foto de una joya (cambiar fondo, ambientar, poner en una modelo).
---

# Generar imagen (Gemini / Google AI Studio)

Script: `scripts/generar_imagen.py` (Python estándar, sin dependencias).
Clave: `GEMINI_API_KEY` (gratis en https://aistudio.google.com → "Get API key").
En las sesiones cloud de Claude Code la clave la inyecta el proxy: no hace falta la variable.

## Flujo

1. **Entender el encargo.** Si falta algo importante, pregunta (una sola vez, todo junto):
   - Qué pieza o escena (anillo, pendientes, collar, alianzas de boda, taller...).
   - Dónde se usará → formato:
     | Uso | `--formato` |
     |---|---|
     | Feed Instagram | `4:5` |
     | Cuadrado | `1:1` |
     | Stories / Reels / TikTok | `9:16` |
     | Web (hero) / YouTube | `16:9` |
   - Si hay una foto real de la pieza → pásala con `--ref` (editar mejor que inventar la joya).
   Si el encargo ya es claro, no preguntes: genera.

2. **Escribir el prompt** (en inglés o castellano, ambos funcionan). Estructura:
   pieza → material y detalles → superficie/fondo → luz → encuadre.
   Ej.: "Anillo de oro amarillo con un diamante solitario, apoyado sobre mármol blanco
   con vetas grises, luz natural lateral de ventana, primer plano macro, fondo desenfocado".
   El script añade automáticamente el estilo de marca (`--sin-estilo` para quitarlo).

3. **Generar:**
   ```bash
   python3 .claude/skills/generar-imagen/scripts/generar_imagen.py --formato 4:5 "prompt" imagenes-generadas/nombre.png
   ```
   - Variantes: `--n 3` (crea `nombre-01.png`, `nombre-02.png`...).
   - Editar una foto: `--ref foto.jpg "cambia el fondo por terciopelo verde oscuro"`.
   - Comprobar el prompt sin gastar cuota: `--dry-run`.
   - Otro modelo: `--modelo <id>` o variable `GEMINI_IMAGE_MODEL`.

4. **Mostrar el resultado** con la herramienta Read sobre el PNG y ofrecer:
   (a) variantes, (b) ajustar el prompt, (c) otro formato, (d) listo.

## Reglas

**Antes de nada, lee `marca/Moreno_Santos_Joiers_Base_Contenido_v1.md`** (base editorial de la marca)
y respeta su dirección fotográfica, paleta (chocolate, negro, tonos piel en foto; lila solo en gráfica)
y, sobre todo, la sección 10 «Veracidad del producto, IA y derechos», que manda sobre lo de abajo.

- **No inventar joyas que se vendan como reales.** Si la imagen es para vender una pieza
  concreta, parte de la foto real con `--ref` y no cambies la pieza (forma, piedras, metal),
  solo el fondo, la luz o el ambiente.
- Si se retoca con IA una foto de producto, el texto de la publicación debe incluir:
  «Imágenes retocadas con IA; el tono del metal puede variar, consulta en tienda».
- Las imágenes generadas son propuestas editoriales, nunca fotos documentales ni producto real.
- Las imágenes se guardan en `imagenes-generadas/` (ignorada por git) salvo que se indique otra ruta.
- Las imágenes de Gemini llevan una marca de agua invisible (SynthID); no intentes quitarla.
- **Error 429** = cuota gratuita agotada (por minuto o por día): espera y reintenta, no insistas en bucle.
- Error 400/403 de clave = la clave no es válida o no está configurada.

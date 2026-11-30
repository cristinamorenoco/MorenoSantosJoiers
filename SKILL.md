# Skill: Editor de Reels Verticales

## Especificaciones Técnicas
- Formato: 1080x1920 px (9:16), 30 o 60 fps, exportación MP4 (H.264).
- Audio: Normalizar voz a -14 LUFS; música de fondo al 12% de volumen máximo.

## Flujo de Edición
1. **Corte de ritmo:** Eliminar silencios superiores a 0.35 segundos y tomas falsas usando FFmpeg.
2. **Subtítulos dinámicos:** Transcribir con Whisper en español. Mostrar bloques cortos (2-4 palabras), fuente sans-serif gruesa, color blanco con borde negro y palabra activa resaltada en amarillo (#FFD700).
3. **Retención visual:** Añadir zoom suave (105%) cada 4-6 segundos y gráficos animados con Remotion en los puntos clave.
4. **Referencias:** Antes de editar, revisar los vídeos de `/referencias` para imitar su ritmo de corte sin copiar el contenido.

## Carpetas del proyecto
- `brutos/`: grabaciones originales (no se modifican nunca).
- `referencias/`: Reels de referencia para estudiar el ritmo.
- `marca/`: logotipo, tipografías, colores y música de la marca.
- `exportados/`: Reels terminados, listos para publicar.
- `remotion/`: proyecto Remotion para gráficos animados (`npm run studio` / `npx remotion render`).

## Herramientas instaladas
- FFmpeg / ffprobe: cortes, normalización de audio (`loudnorm=I=-14`), zoom, subtítulos quemados.
- Whisper: `faster-whisper` (modelo `small`, CPU, int8) en el entorno virtual `.venv` (`source .venv/bin/activate`). Usar `language="es"` y `word_timestamps=True` para resaltar la palabra activa.
- yt-dlp: descargar referencias a `referencias/` (dentro de `.venv`).
- Remotion 4 + React 18: composición base `TituloReel` (1080x1920, 30 fps) en `remotion/src/`.
- Voz en off de la marca (si no se graba voz propia): **voz de mujer de Piper** (`marca/voces/es_ES-sharvard-medium.onnx`, hablante `-s 1`). Generar siempre con `scripts/voz.sh "texto o guion.txt" brutos/voz.wav`, que ya normaliza a -14 LUFS. No usar otras voces salvo que se pida.

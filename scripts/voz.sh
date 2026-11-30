#!/usr/bin/env bash
# Genera la voz en off de la marca (Piper, voz de mujer es_ES), normalizada a -14 LUFS.
# Uso: scripts/voz.sh "Texto del Reel" brutos/voz.wav
#      scripts/voz.sh guion.txt brutos/voz.wav
set -e
cd "$(dirname "$0")/.."
TEXTO="$1"; SALIDA="${2:-brutos/voz.wav}"
[ -f "$TEXTO" ] && TEXTO="$(cat "$TEXTO")"
TMP="$(mktemp --suffix .wav)"
echo "$TEXTO" | .venv/bin/piper -m marca/voces/es_ES-sharvard-medium.onnx -s 1 -f "$TMP" 2>/dev/null
ffmpeg -y -loglevel error -i "$TMP" -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 "$SALIDA"
rm -f "$TMP"
echo "Voz guardada en $SALIDA"

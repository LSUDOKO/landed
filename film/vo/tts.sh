#!/usr/bin/env bash
# Narration: one wav per line of lines.txt, offline with Piper (voice en_US-ryan-high from rhasspy/piper-voices).
set -euo pipefail
cd "$(dirname "$0")"
while IFS='|' read -r n t; do
  echo "$t" | uvx --from piper-tts piper -m piper/en_US-ryan-high.onnx --length-scale 1.05 --sentence-silence 0.25 -f "$n.wav"
done < lines.txt

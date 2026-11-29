#!/bin/bash
# Converte as fotos SVG em WebP (site) e JPG 1200px (Mercado Livre). Requer rsvg-convert e Python Pillow.
set -e
cd "$(dirname "$0")/.."
for f in public/produtos/*.svg; do
  rsvg-convert -w 1000 -h 1000 "$f" -o "${f%.svg}.png"
done
for f in marketing/fotos-mercado-livre/*.svg; do
  rsvg-convert -w 1200 -h 1200 -b white "$f" -o "${f%.svg}.png"
done
python3 - <<'PY'
from PIL import Image
import glob, os
for f in glob.glob("public/produtos/*.png"):
    Image.open(f).convert("RGB").save(f[:-4] + ".webp", "WEBP", quality=86, method=6); os.remove(f)
for f in glob.glob("marketing/fotos-mercado-livre/*.png"):
    Image.open(f).convert("RGB").save(f[:-4] + ".jpg", "JPEG", quality=90, optimize=True); os.remove(f)
PY
rm -f public/produtos/*.svg marketing/fotos-mercado-livre/*.svg
echo "ok: $(ls public/produtos/*.webp | wc -l) webp, $(ls marketing/fotos-mercado-livre/*.jpg | wc -l) jpg"

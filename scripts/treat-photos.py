# Trata fotos reais enviadas pelo Moshe: recorte quadrado, 1000 px, leve nitidez, selo da loja e "FOTO ILUSTRATIVA".
# Uso: python3 scripts/treat-photos.py  (lê assets/fotos-originais/<nome>.png e os produtos com art "foto:<nome>")
import json, subprocess, io
from PIL import Image, ImageFilter, ImageEnhance
OVERLAY = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="1000" height="1000">
<g transform="translate(16 16)"><rect width="136" height="28" rx="14" fill="#0E2354"/><path d="M14 19 L16 9 L21 14 L25 7 L29 14 L34 9 L36 19 Z" fill="#FFC20E"/><text x="44" y="19" font-family="Arial Black,Arial" font-weight="900" font-size="11" fill="#FFFFFF">Lojão do Davi</text></g>
<g transform="translate(200 372)"><rect x="-74" y="-13" width="148" height="26" rx="13" fill="#0E2354" opacity=".88"/><text x="0" y="4.5" font-family="Arial Black,Arial" font-weight="900" font-size="11.5" letter-spacing=".6" fill="#FFFFFF" text-anchor="middle">FOTO ILUSTRATIVA</text></g></svg>'''
overlay = Image.open(io.BytesIO(subprocess.run(["rsvg-convert"], input=OVERLAY.encode(), capture_output=True, check=True).stdout)).convert("RGBA")
CROP = {"squish-cubo-gelo": (35, 80, 312, 357)}  # tira o texto em inglês do topo
cat = json.load(open("src/data/catalog.json"))
for p in cat["products"]:
    if not p["art"].startswith("foto:"): continue
    src = Image.open(f"assets/fotos-originais/{p['art'][5:]}.png").convert("RGB")
    w, h = src.size; s = min(w, h)
    box = CROP.get(p['art'][5:], ((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
    sq = src.crop(box).resize((1000, 1000), Image.LANCZOS)
    sq = sq.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    sq = ImageEnhance.Color(sq).enhance(1.06)
    sq.save(f"marketing/fotos-mercado-livre/{p['slug']}.jpg", "JPEG", quality=90)
    site = sq.convert("RGBA"); site.alpha_composite(overlay)
    site.convert("RGB").save(f"public/produtos/{p['slug']}.webp", "WEBP", quality=88, method=6)
    print("ok", p["slug"])

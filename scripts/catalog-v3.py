# v3: troca itens de margem baixa (licenciados e laboratório), inclui imposto e nota no preço e adiciona dados fiscais (NCM, origem).
import json, math, re, unicodedata

FEE = 0.0499   # Mercado Pago cartão (Pix é 0,99%: sobra mais margem)
TAX = 0.04     # provisão de imposto: Simples Nacional Anexo I, 1ª faixa (MEI paga DAS fixo; a provisão cobre o DAS e a mudança para ME)
PACK = 3.00    # embalagem por item
NF = 0.50      # custo de emissão de nota por item (sistema emissor)
TARGET = 0.40  # margem líquida alvo, depois de tudo
MIN_PRICE = 39.9

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()[:70].strip("-")

def ends(x, up=True):
    b = (math.ceil if up else math.floor)((x + 0.1) / 5) * 5
    return round(b - 0.1, 2)

def price_for(cost, retail):
    target = (cost + PACK + NF) / (1 - FEE - TAX - TARGET)
    p = max(MIN_PRICE, ends(target))
    cap = retail * 0.92
    if p > cap:
        p = max(MIN_PRICE, ends(cap, up=False))
    return p

def net(price, cost):
    return (price * (1 - FEE - TAX) - cost - PACK - NF) / price

d = json.load(open("src/data/catalog.json"))
INM = "Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem."
REPLACE = {
    "LD-024": ("Pelúcia Squish Fofinha Gigante 30 cm", 28, 89.9, "pelucia", ["squish", "brinde"], "3+", 400, "Pelúcia redondinha e super macia de 30 cm, perfeita para abraçar e decorar a cama.", INM),
    "LD-025": ("Pelúcia Squish Fofinha 15 cm", 14, 49.9, "pelucia-mini", ["squish", "brinde"], "3+", 200, "Versão mini da pelúcia fofinha, ótima para presente e coleção.", INM),
    "LD-031": ("Kit Experiências Vulcão e Cristais", 32, 89.9, "laboratorio", ["educativo"], "8+", 700, "Monte um vulcão que entra em erupção e cultive cristais coloridos. Brinque com supervisão de um adulto.", INM),
    "LD-038": ("Boneco Lutador Articulado com Cinturão", 32, 89.9, "lutador2", ["luta"], "6+", 350, "Boneco articulado de 17 cm com cinturão de campeão e acessórios.", INM),
}
for p in d["products"]:
    if p["sku"] in REPLACE:
        name, cost, retail, art, tags, age, w, desc, legal = REPLACE[p["sku"]]
        p.update(name=name, slug=slug(name), cost=cost, compare_at_price=retail, art=art, tags=tags, age=age,
                 weight_g=w, description=desc, legal_note=legal, image=f"/produtos/{slug(name)}.webp")

# NCM sugerido por produto (confirmar com o contador antes da primeira nota) e origem da mercadoria
# origem: 0 = nacional; 2 = estrangeira adquirida no mercado interno (importado comprado no atacado)
NCM = {
 "bola": "9506.62.00", "gol": "9506.99.00", "agilidade": "9506.91.00", "caneleira": "9506.99.00", "luva": "6116.10.00",
 "dedo": "9503.00.99", "botao": "9504.90.90", "pebolim": "9504.90.90", "estadio": "9503.00.70",
 "raquetes": "9506.51.00", "bolastenis": "9506.61.00", "beach": "9506.59.00", "raquete": "9506.51.00",
 "corda": "9506.91.00", "pulapula": "9503.00.99", "foguete": "9503.00.99", "basquete": "9506.99.00",
 "patinete": "9503.00.10", "garrafa": "3924.10.00",
 "mochi": "9503.00.39", "patinha": "9503.00.39", "slow": "9503.00.99", "diy": "9503.00.99",
 "pelucia": "9503.00.31", "pelucia-mini": "9503.00.31", "fidget": "9503.00.80", "slime": "9503.00.99",
 "cubo": "9503.00.99", "cubos": "9503.00.80", "magica": "9505.90.00", "laboratorio": "9503.00.99",
 "cartas": "9504.40.00", "airhockey": "9504.90.90", "negocios": "9504.90.90", "cofre": "9503.00.99",
 "empreendedor": "9503.00.80", "lutador": "9503.00.22", "lutador2": "9503.00.22", "ringue": "9503.00.80",
 "cinturao": "9503.00.99", "carregador": "8504.40.90", "capa": "3926.90.90", "headset": "8518.30.00",
 "luminaria": "9405.21.00", "mousepad": "3926.90.90",
 "kit-craque": "9506.62.00", "kit-squish": "9503.00.80", "kit-gamer": "8504.40.90",
 "pao": "9503.00.99", "bichinhos": "9503.00.39", "gatinho": "9503.00.39", "uva": "9503.00.99",
 "hamburguer": "9503.00.99", "chaveiros-squish": "9503.00.80", "abacate": "9503.00.99", "donut": "9503.00.99",
 "caixa-surpresa": "9503.00.80", "chaveiro-controle": "3926.40.00", "chaveiros-gamer": "3926.40.00",
 "copo-canudo": "3924.10.00", "copo-termico": "9617.00.10", "caneca": "6912.00.00", "neon": "9405.61.00",
 "placa": "4421.99.00", "almofada": "9404.90.00", "suporte-headset": "3926.90.90", "mousepad-rgb": "3926.90.90",
 "kit-mini-gamer": "3924.10.00", "kit-squish-lovers": "9503.00.80",
}
NACIONAL = {"bola", "caneleira", "botao", "cartas", "negocios", "pulapula", "magica", "laboratorio", "slime", "placa", "caneca", "almofada", "kit-craque"}

low = []
for p in d["products"]:
    p["price"] = price_for(p["cost"], p["compare_at_price"])
    p["ncm"] = NCM[p["art"]]
    p["origin"] = 0 if p["art"] in NACIONAL else 2
    m = net(p["price"], p["cost"])
    if m < 0.30:
        low.append((p["name"], p["price"], round(m * 100)))

json.dump(d, open("src/data/catalog.json", "w"), ensure_ascii=False, indent=1)
ms = [net(p["price"], p["cost"]) for p in d["products"]]
print("produtos:", len(d["products"]), "| margem líquida média após taxa, imposto, nota e embalagem:", round(sum(ms) / len(ms) * 100), "%")
print("abaixo de 30%:", low)

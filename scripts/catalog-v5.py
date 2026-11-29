# v5 (29/11): revisão geral de preços + squishes de entrada (R$ 19,90 a R$ 96,90) e itens de Natal.
import json, math, re, unicodedata
FEE, TAX, PACK, NF = 0.0499, 0.04, 3.00, 0.50
def net(price, cost): return (price * (1 - FEE - TAX) - cost - PACK - NF) / price
def ends(x, up=True):
    b = (math.ceil if up else math.floor)((x + 0.1) / 5) * 5
    return round(b - 0.1, 2)
def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()[:70].strip("-")

d = json.load(open("src/data/catalog.json"))

# 1) Revisão: nenhum produto acima de 85% do preço de varejo, desde que a margem líquida fique em 30% ou mais.
changed = []
for p in d["products"]:
    cap = ends(p["compare_at_price"] * 0.85, up=False)
    if p["price"] > cap and net(cap, p["cost"]) >= 0.30:
        changed.append((p["sku"], p["name"], p["price"], cap))
        p["price"] = cap

# 2) Novos squishes (preços definidos pelo Moshe). Custos estimados: ajuste no admin quando comprar.
INM = "Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem."
NEW = [
 # nome, preço, varejo, custo, arte/foto, tags, peso, descrição, destaque
 ("Kit 3 Mini Squish Bola de Gel Transparente", 19.9, 29.9, 5, "foto:squish-bola-gel", ["squish", "brinde", "sensorial", "natal"], 150,
  "Três bolinhas de gel transparente, geladinhas e molinhas: aperta, estica e elas voltam devagar ao formato. A sensação do recreio.", True),
 ("Kit 5 Squish Mochi Bichinhos", 29.9, 39.9, 4, "mochi5", ["squish", "brinde", "lembrancinha"], 120,
  "Cinco mochis macios de apertar, com bichinhos e cores sortidas. Ótimo para lembrancinha e para dividir com os amigos.", True),
 ("Squish Bola de Malte Rosa e Azul 6 cm", 25.9, 39.9, 7, "malte", ["squish", "brinde", "sensorial"], 120,
  "Bola transparente de 6 cm que imita bala de açúcar de malte, em rosa e azul. Maleável, volta devagar e alivia o estresse.", True),
 ("Squish Dumpling de Natal Rena", 39.9, 54.9, 10, "dumpling-natal", ["squish", "natal", "brinde"], 150,
  "Pãozinho squish de Natal com orelhinhas de rena e glitter por dentro. Presente perfeito para a meia do Papai Noel.", True),
 ("Caixa Christmas Squishy Bun com 6 Renas", 96.9, 129.9, 35, "foto:christmas-squishy-bun", ["squish", "natal", "kit", "lembrancinha"], 700,
  "Caixa de Natal com 6 pãozinhos squish de rena com glitter, cada um na sua cápsula. Rende presente para a turma toda: sai a R$ 16,15 cada.", True),
]
have = {p["slug"] for p in d["products"]}
n = len(d["products"])
for name, price, retail, cost, art, tags, w, desc, feat in NEW:
    s = slug(name)
    if s in have: continue
    n += 1
    d["products"].append(dict(sku=f"LD-{n:03d}", slug=s, name=name, category="squish-e-pelucias", cost=cost, price=price,
        compare_at_price=retail, art=art, tags=tags, age="6+", weight_g=w, priority="Começar já", description=desc,
        legal_note=INM, featured=feat, stock=20, image=f"/produtos/{s}.webp", ncm="9503.00.99", origin=2))

# 3) Squish é o carro-chefe (melhor margem): todos com selo de destaque na seção própria.
for p in d["products"]:
    if p["category"] == "squish-e-pelucias" and "squish" in p["tags"]:
        p["featured"] = True

json.dump(d, open("src/data/catalog.json", "w"), ensure_ascii=False, indent=1)
print("Preços revisados:")
for sku, name, old, new in changed: print(f"  {sku} {name}: {old:.2f} -> {new:.2f}")
for p in d["products"][89:]:
    print(f'{p["sku"]} {p["name"]}: R$ {p["price"]:.2f} (varejo {p["compare_at_price"]}) margem {round(net(p["price"], p["cost"]) * 100)}%')
ms = [net(p["price"], p["cost"]) for p in d["products"]]
print("produtos", len(ms), "margem média", round(sum(ms)/len(ms)*100), "mínima", round(min(ms)*100))

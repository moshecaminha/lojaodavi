# Adiciona a linha squish + brindes gamer e recalcula todos os preços.
# Regra de preço: cobre custo + embalagem + taxa do Mercado Pago e deixa ~40% de margem líquida,
# sempre pelo menos 8% abaixo do preço médio do varejo online.
import json, math, re, unicodedata

FEE = 0.0499        # Mercado Pago, cartão com recebimento na hora (pior caso; Pix é 0,99%)
PACK = 3.0          # caixa + plástico bolha + etiqueta
TARGET = 0.40       # margem líquida alvo
MIN_PRICE = 39.9

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()[:70].strip("-")

def ends_990(x, up=True):
    # preços terminados em ,90 (ex.: 59,90 / 64,90 / 69,90)
    step = 5
    base = (math.ceil if up else math.floor)((x + 0.1) / step) * step
    return round(base - 0.1, 2)

def price_for(cost, retail):
    target = (cost + PACK) / (1 - FEE - TARGET)
    cap = retail * 0.92
    p = max(MIN_PRICE, ends_990(target))
    if p > cap:
        p = max(MIN_PRICE, ends_990(cap, up=False))
    return p

def net_margin(price, cost):
    return (price * (1 - FEE) - cost - PACK) / price

d = json.load(open("src/data/catalog.json"))

NEW = [
 # nome, categoria, custo, varejo, arte, tags, idade, peso, descrição, aviso
 ("Squish Pão de Forma Gigante 18 cm", "squish-e-pelucias", 20, 69.9, "pao", ["squish", "brinde"], "6+", 250, "Pão de forma gigante e cheiroso que afunda devagar e volta ao formato. O squish mais pedido no recreio.", "inmetro"),
 ("Kit 4 Squish Bichinhos Slow Rising", "squish-e-pelucias", 30, 89.9, "bichinhos", ["squish"], "6+", 300, "Urso, gatinho, coelho e pinguim fofinhos que voltam bem devagar depois de apertar.", "inmetro"),
 ("Kit 2 Taba Squish Gatinho 10 cm", "squish-e-pelucias", 18, 59.9, "gatinho", ["squish", "brinde"], "6+", 200, "Dois gatinhos de gel macio para apertar, esticar e levar na mochila.", "inmetro"),
 ("Kit 3 Bolinhas Anti-stress Uva", "squish-e-pelucias", 18, 49.9, "uva", ["squish", "brinde"], "6+", 250, "Bolinhas de malha com bolinhas de gel por dentro: aperta e elas saltam para fora como uvas.", "inmetro"),
 ("Squish Hambúrguer Gigante", "squish-e-pelucias", 20, 69.9, "hamburguer", ["squish", "brinde"], "6+", 250, "Hambúrguer gigante com todas as camadas, super macio e com cheirinho doce.", "inmetro"),
 ("Kit 6 Chaveiros Squish Mini", "squish-e-pelucias", 18, 59.9, "chaveiros-squish", ["squish", "brinde", "chaveiro"], "6+", 150, "Seis mini squishies com argola de chaveiro para enfeitar a mochila e dar de lembrancinha.", "inmetro"),
 ("Squish Abacate Fofo 15 cm", "squish-e-pelucias", 18, 59.9, "abacate", ["squish", "brinde"], "6+", 200, "Abacate sorridente que afunda e volta devagar. Fofura garantida.", "inmetro"),
 ("Squish Donut Gigante", "squish-e-pelucias", 18, 59.9, "donut", ["squish", "brinde"], "6+", 200, "Donut com cobertura e granulado, macio e com cheirinho de doce.", "inmetro"),
 ("Caixa Surpresa Squish 10 Itens", "squish-e-pelucias", 38, 119.9, "caixa-surpresa", ["squish", "kit"], "6+", 600, "Dez squishies e fidgets sortidos numa caixa surpresa. Ninguém sabe o que vem, e é isso que é legal.", "kit"),
 ("Kit 3 Chaveiros Controle Gamer", "games-e-acessorios", 12, 49.9, "chaveiro-controle", ["gamer", "brinde", "chaveiro"], "6+", 100, "Três chaveiros emborrachados em formato de controle, em cores diferentes. Lembrancinha perfeita para festa gamer.", "livre"),
 ("Kit 4 Chaveiros Gamer", "games-e-acessorios", 16, 59.9, "chaveiros-gamer", ["gamer", "brinde", "chaveiro"], "6+", 120, "Controle, console, fone e moedinha: quatro chaveiros emborrachados para quem vive no game.", "livre"),
 ("Copo Gamer com Canudo 500 ml", "games-e-acessorios", 16, 54.9, "copo-canudo", ["gamer", "brinde", "copo"], "4+", 250, "Copo com tampa e canudo, estampa de controle e botões. Livre de BPA.", "livre"),
 ("Copo Térmico Gamer 500 ml", "games-e-acessorios", 30, 99.9, "copo-termico", ["gamer", "brinde", "copo"], "6+", 400, "Copo térmico de inox com tampa: a bebida fica gelada por horas durante a partida.", "livre"),
 ("Caneca Gamer Personalizada com Nome 325 ml", "games-e-acessorios", 18, 59.9, "caneca", ["gamer", "brinde", "caneca", "personalizado"], "6+", 450, "Caneca de cerâmica com arte gamer e o nome que você escolher. Escreva o nome no campo de mensagem do checkout.", "livre"),
 ("Luminária Neon LED Game On", "games-e-acessorios", 40, 129.9, "neon", ["gamer", "brinde"], "8+", 500, "Placa de LED estilo neon com a frase GAME ON. Liga na USB e deixa o quarto com cara de setup.", "eletronico"),
 ("Placa Decorativa Zona Gamer 20x30", "games-e-acessorios", 14, 49.9, "placa", ["gamer", "brinde"], "6+", 300, "Placa de MDF para a porta do quarto: entrada só para jogadores.", "livre"),
 ("Almofada Controle de Video Game", "games-e-acessorios", 30, 89.9, "almofada", ["gamer", "brinde"], "4+", 400, "Almofada fofinha em formato de controle para a cama ou o sofá da jogatina.", "livre"),
 ("Suporte de Headset de Mesa", "games-e-acessorios", 25, 79.9, "suporte-headset", ["gamer"], "8+", 450, "Suporte firme para pendurar o headset e deixar a mesa organizada.", "livre"),
 ("Mousepad Gamer RGB com LED", "games-e-acessorios", 38, 119.9, "mousepad-rgb", ["gamer"], "8+", 600, "Mousepad grande com borda de LED colorido e base antiderrapante. Liga na USB.", "eletronico"),
 ("Kit Presente Mini Gamer", "kits-presentes", 32, 109.9, "kit-mini-gamer", ["kit", "gamer", "brinde"], "6+", 500, "Chaveiro de controle, copo gamer com canudo e cartela de adesivos numa caixa de presente.", "kit"),
 ("Kit Presente Squish Lovers", "kits-presentes", 52, 169.9, "kit-squish-lovers", ["kit", "squish"], "6+", 700, "Pão de forma gigante, 3 bolinhas uva e 6 chaveiros squish numa caixa de presente.", "kit"),
]
LEGAL = {
 "inmetro": "Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem.",
 "livre": "Acompanha nota fiscal.",
 "eletronico": "Produto com certificação exigida para eletrônicos. Acompanha nota fiscal.",
 "kit": "Cada item do kit segue as certificações exigidas. Embalado para presente.",
}

existing = {p["slug"] for p in d["products"]}
n = len(d["products"])
for name, cat, cost, retail, art, tags, age, w, desc, lg in NEW:
    s = slug(name)
    if s in existing:
        continue
    n += 1
    d["products"].append(dict(sku=f"LD-{n:03d}", slug=s, name=name, category=cat, cost=cost, price=0,
        compare_at_price=retail, art=art, tags=tags, age=age, weight_g=w, priority="Começar já",
        description=desc, legal_note=LEGAL[lg], featured=False, stock=15, image=f"/produtos/{s}.svg"))

# Destaques: foco em squish e brindes gamer
FEAT = {"kit-30-squishies-mochi-sortidos", "squish-pao-de-forma-gigante-18-cm", "kit-3-bolinhas-anti-stress-uva",
        "taba-squish-gigante-patinha-15-cm", "caixa-surpresa-squish-10-itens", "kit-3-chaveiros-controle-gamer",
        "copo-gamer-com-canudo-500-ml", "caneca-gamer-personalizada-com-nome-325-ml", "luminaria-neon-led-game-on",
        "kit-presente-mini-gamer"}

low = []
for p in d["products"]:
    # varejo de referência = preço "de" original (o mesmo usado na pesquisa)
    p["price"] = price_for(p["cost"], p["compare_at_price"])
    p["featured"] = p["slug"] in FEAT
    p["image"] = f"/produtos/{p['slug']}.webp"
    m = net_margin(p["price"], p["cost"])
    if m < 0.30:
        low.append((p["name"], p["price"], round(m * 100)))

json.dump(d, open("src/data/catalog.json", "w"), ensure_ascii=False, indent=1)
ms = [net_margin(p["price"], p["cost"]) for p in d["products"]]
print("produtos:", len(d["products"]), "| margem líquida média:", round(sum(ms) / len(ms) * 100), "%")
print("preço min/max:", min(p["price"] for p in d["products"]), max(p["price"] for p in d["products"]))
print("margem < 30% (limitados pelo varejo):", low)

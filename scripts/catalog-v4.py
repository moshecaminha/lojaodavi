# v4: itens em alta (squish sensorial, STEM, jogos de família, colecionáveis, embaixadinha, pião de batalha) nas categorias atuais.
import json, re, unicodedata, importlib.util, sys
spec = importlib.util.spec_from_file_location("v3", "scripts/catalog-v3.py")
src = open("scripts/catalog-v3.py").read()
# reaproveita as regras de preço da v3 sem reexecutar o script inteiro
ns = {}
exec(src.split("d = json.load")[0], ns)
price_for, net, slug = ns["price_for"], ns["net"], ns["slug"]

INM = "Brinquedo certificado pelo INMETRO. Confira o selo e a faixa etária na embalagem."
LIV = "Acompanha nota fiscal."
NEW = [
 # nome, categoria, custo, varejo, arte, tags, idade, peso, ncm, origem, descrição, aviso
 ("Kit 2 Bolas Squeeze de Gel Sensorial", "squish-e-pelucias", 16, 59.9, "gel", ["squish", "brinde", "sensorial"], "6+", 300, "9503.00.99", 2, "Bolas de gel macio que esticam, amassam e voltam ao formato. O squeeze sensorial que virou febre nas redes.", INM),
 ("Kit 4 Squish Cubos de Gelo", "squish-e-pelucias", 18, 59.9, "gelo", ["squish", "brinde", "sensorial"], "6+", 250, "9503.00.99", 2, "Cubinhos transparentes e geladinhos ao toque, com carinha fofa. Ótimos para aliviar o estresse.", INM),
 ("Kit 3 Squish Ursinhos de Goma", "squish-e-pelucias", 16, 54.9, "goma", ["squish", "brinde"], "6+", 200, "9503.00.39", 2, "Ursinhos coloridos e translúcidos que parecem bala de goma, macios de apertar.", INM),
 ("Kit 8 Squishies Transparentes Sensoriais", "squish-e-pelucias", 24, 79.9, "transparentes", ["squish", "sensorial"], "6+", 350, "9503.00.80", 2, "Oito formatos transparentes com bolinhas e glitter por dentro. Kit perfeito para dividir com os amigos.", INM),
 ("Squish Cupcake Gigante", "squish-e-pelucias", 18, 59.9, "cupcake", ["squish", "brinde"], "6+", 220, "9503.00.99", 2, "Cupcake gigante com cobertura e cereja, cheirinho de doce e volta devagar.", INM),
 ("Mochila Escolar Gamer", "games-e-acessorios", 45, 149.9, "mochila", ["gamer", "volta-as-aulas"], "6+", 700, "4202.92.00", 2, "Mochila resistente com estampa de controle, bolso frontal e alças acolchoadas. Pronta para a volta às aulas.", LIV),
 ("Kit 3 Quadros Decorativos Gamer A4", "games-e-acessorios", 18, 69.9, "quadros", ["gamer", "brinde", "decoracao"], "6+", 600, "4421.99.00", 0, "Três quadros com moldura preta e artes PLAY, GAME e WIN para o quarto gamer.", LIV),
 ("Planner Gamer 2027", "games-e-acessorios", 14, 49.9, "agenda", ["gamer", "brinde", "volta-as-aulas"], "8+", 400, "4820.10.00", 0, "Agenda com espiral, metas da semana e páginas para anotar recordes. Ótimo presente de fim de ano.", LIV),
 ("Case Protetor para Controle", "games-e-acessorios", 20, 69.9, "case", ["gamer", "brinde"], "6+", 300, "4202.99.00", 2, "Estojo rígido com zíper para levar o controle na mochila sem riscos. Confira as medidas.", LIV),
 ("Kit Robótica Solar 12 em 1", "ciencia-e-educacao", 40, 129.9, "robo", ["educativo", "stem"], "8+", 600, "9503.00.50", 2, "Monte 12 robôs diferentes movidos a energia solar. Ciência e engenharia brincando.", INM),
 ("Kit Escavação de Dinossauro", "ciencia-e-educacao", 18, 59.9, "dino", ["educativo", "stem", "brinde"], "6+", 500, "9503.00.99", 2, "Bloco de gesso com fóssil escondido, ferramentas de paleontólogo e ficha do dinossauro.", INM),
 ("Blocos de Montar Magnéticos 40 Peças", "ciencia-e-educacao", 45, 149.9, "magneticos", ["educativo", "stem"], "6+", 900, "9503.00.60", 2, "Peças magnéticas coloridas para montar casas, foguetes e o que a imaginação mandar.", INM),
 ("Jogo Quem Sou Eu? de Adivinhação", "jogos-inteligentes", 30, 89.9, "adivinha", ["desafio", "familia"], "6+", 700, "9504.90.90", 0, "Dois tabuleiros e 24 personagens: faça perguntas e descubra quem o adversário escolheu.", INM),
 ("Jogo de Mímica e Desenho em Família", "jogos-inteligentes", 35, 99.9, "mimica", ["desafio", "familia"], "8+", 800, "9504.90.90", 0, "Cartas com desafios de mímica, desenho e palavras para jogar em equipes. Diversão para a família toda.", INM),
 ("Kit Massinha Fábrica de Sorvetes", "ciencia-e-educacao", 28, 89.9, "massinha", ["criativo"], "4+", 700, "3407.00.10", 0, "Massinhas coloridas, moldes e acessórios para montar sorvetes de mentirinha.", INM),
 ("Kit Colecionador de Cartas: Fichário + 100 Protetores", "jogos-inteligentes", 28, 99.9, "fichario", ["colecionavel", "brinde"], "8+", 600, "4820.30.00", 2, "Fichário com páginas de 9 bolsos e 100 protetores para guardar as cartas colecionáveis.", LIV),
 ("Kit Treino de Embaixadinha com Bola", "futebol-e-esportes", 20, 69.9, "kicktrainer", ["futebol", "brinde"], "6+", 450, "9506.99.00", 2, "Cinto com elástico preso à bola para treinar embaixadinha e chute sozinho, sem correr atrás da bola.", "Artigo esportivo. Acompanha nota fiscal."),
 ("Kit Pião de Batalha com Arena e 4 Piões", "jogos-inteligentes", 40, 129.9, "piao", ["desafio", "batalha"], "8+", 900, "9503.00.99", 2, "Arena, lançadores e quatro piões de metal para batalhas emocionantes.", INM),
 ("Kit 2 Luvas de Boxe Infantil", "luta-livre", 30, 89.9, "luvas-boxe", ["luta", "movimento"], "5+", 500, "9506.91.00", 2, "Par de luvas acolchoadas de espuma para brincar e gastar energia com segurança.", INM),
 ("Kit Presente Sensorial", "kits-presentes", 45, 149.9, "kit-sensorial", ["kit", "squish", "sensorial"], "6+", 700, "9503.00.80", 2, "Bola squeeze de gel, cubos de gelo squish e ursinhos de goma numa caixa de presente.", "Cada item do kit segue as certificações exigidas. Embalado para presente."),
]

d = json.load(open("src/data/catalog.json"))
have = {p["slug"] for p in d["products"]}
n = len(d["products"])
for name, cat, cost, retail, art, tags, age, w, ncm, origin, desc, legal in NEW:
    s = slug(name)
    if s in have:
        continue
    n += 1
    p = dict(sku=f"LD-{n:03d}", slug=s, name=name, category=cat, cost=cost, compare_at_price=retail, art=art, tags=tags, age=age,
             weight_g=w, priority="Começar já", description=desc, legal_note=legal, featured=False, stock=15,
             image=f"/produtos/{s}.webp", ncm=ncm, origin=origin)
    p["price"] = price_for(cost, retail)
    d["products"].append(p)

# destaques: mistura do que mais vende
for p in d["products"]:
    if p["slug"] in {"kit-2-bolas-squeeze-de-gel-sensorial", "kit-pião-de-batalha-com-arena-e-4-pioes", "kit-pia-o-de-batalha-com-arena-e-4-pioes"}:
        p["featured"] = True
for p in d["products"]:
    if p["art"] in {"gel", "piao", "robo", "kicktrainer"}:
        p["featured"] = True
    if p["art"] in {"chaveiro-controle", "luminaria", "neon", "caixa-surpresa"}:
        p["featured"] = False

json.dump(d, open("src/data/catalog.json", "w"), ensure_ascii=False, indent=1)
ms = [net(p["price"], p["cost"]) for p in d["products"]]
print("produtos:", len(d["products"]), "| destaques:", sum(p["featured"] for p in d["products"]), "| margem média:", round(sum(ms) / len(ms) * 100), "% | mínima:", round(min(ms) * 100), "%")
for p in d["products"][69:]:
    print(f'{p["sku"]} {p["name"]}: R$ {p["price"]:.2f} (varejo {p["compare_at_price"]}) margem {round(net(p["price"], p["cost"]) * 100)}%')

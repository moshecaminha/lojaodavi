// Gera as peças da campanha de Natal (Instagram, Stories, capa) em PNG.  Uso: node scripts/gen-natal-banners.js
const { chromium } = require("playwright");
const path = require("path");
const root = path.resolve(__dirname, "..");
const f = (p) => "file://" + path.join(root, p);
const P = (s) => f(`public/produtos/${s}.webp`);
const IMG = {
  caixa: P("caixa-christmas-squishy-bun-com-6-renas"), gel: P("kit-3-mini-squish-bola-de-gel-transparente"),
  cubo: P("squish-cubo-de-gelo-elastico-com-glitter"), malte: P("squish-bola-de-malte-rosa-e-azul-6-cm"),
  dumpling: P("squish-dumpling-de-natal-rena"), mochi: P("kit-5-squish-mochi-bichinhos"),
};
const css = `
@font-face{font-family:B;font-weight:800;src:url(${f("node_modules/@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2")})}
@font-face{font-family:N;font-weight:700;src:url(${f("node_modules/@fontsource/nunito/files/nunito-latin-700-normal.woff2")})}
*{box-sizing:border-box;margin:0}
body{width:var(--w);height:var(--h);overflow:hidden;background:#B3122E;color:#fff;font-family:N,sans-serif;position:relative}
.rib{position:absolute;background:#FFC20E}
.snow{position:absolute;left:-10%;width:120%;background:#fff;border-radius:50%}
.logo{position:absolute;height:auto}
h1{font-family:B;font-weight:800;line-height:.95;letter-spacing:-.02em}
.pr{font-family:B;font-weight:800;color:#FFC20E;line-height:1}
.pol{position:absolute;background:#fff;padding:14px;border-radius:26px;box-shadow:0 18px 40px rgba(0,0,0,.28)}
.pol img{display:block;width:100%;height:100%;object-fit:cover;border-radius:16px}
.tag{position:absolute;white-space:nowrap;background:#FFC20E;color:#0E2354;font-family:B;font-weight:800;border-radius:18px;text-align:center;line-height:1;box-shadow:0 8px 18px rgba(0,0,0,.2);padding:12px 18px}
.tag small{display:block;font-family:N;font-weight:700;font-size:.42em;margin-top:4px}
.foot{position:absolute;left:0;right:0;color:#0E2354;font-weight:700;text-align:center}
.fl{position:absolute;color:rgba(255,255,255,.28)}`;
const flake = (x, y, s) => `<svg class="fl" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px" viewBox="0 0 40 40"><g stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"><path d="M20 3v34M5.3 11.5l29.4 17M5.3 28.5l29.4-17M15 6l5 5 5-5M15 34l5-5 5 5"/></g></svg>`;
const pol = (img, x, y, w, h, rot, price, note, tx, ty, fs = 46) => `<div class="pol" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:rotate(${rot}deg)"><img src="${img}"></div>` +
  (price ? `<div class="tag" style="left:${tx}px;top:${ty}px;font-size:${fs}px;transform:rotate(${rot > 0 ? -5 : 5}deg)">${price}<small>${note}</small></div>` : "");
const logo = (x, y, w) => `<img class="logo" src="${f("public/brand/logo-negativo.png")}" style="left:${x}px;top:${y}px;width:${w}px">`;

const PIECES = {
  "natal-feed-squish-1080x1080": [1080, 1080, `
    <div class="rib" style="left:700px;top:0;width:44px;height:1080px"></div>
    ${flake(60, 300, 46)}${flake(560, 70, 30)}${flake(980, 40, 56)}${flake(420, 560, 26)}
    ${logo(60, 52, 250)}
    <h1 style="position:absolute;left:60px;top:230px;font-size:112px;width:560px">Natal do Lojão</h1>
    <p class="pr" style="position:absolute;left:60px;top:480px;font-size:58px;width:560px">Squish a partir de<br>R$ 19,90</p>
    <p style="position:absolute;left:60px;top:650px;font-size:31px;width:520px;line-height:1.3">Aperta, estica e volta devagar. O presente que a criançada quer.</p>
    ${pol(IMG.gel, 640, 170, 380, 380, 4, "R$ 19,90", "kit com 3", 880, 140)}
    ${pol(IMG.cubo, 600, 560, 330, 330, -4, "R$ 29,90", "estica e volta", 830, 545)}
    <div class="snow" style="top:930px;height:300px"></div>
    <p class="foot" style="top:978px;font-size:34px">Frete grátis acima de R$ 199 · Parcele em até 10x</p>`],

  "natal-feed-caixa-renas-1080x1080": [1080, 1080, `
    ${flake(980, 300, 50)}${flake(40, 420, 34)}${flake(520, 40, 28)}
    ${logo(60, 52, 230)}
    <h1 style="position:absolute;left:60px;top:250px;font-size:80px;width:960px">Uma rena squish para cada amigo</h1>
    ${pol(IMG.caixa, 130, 450, 600, 450, -3, "R$ 96,90", "caixa com 6", 700, 420, 66)}
    <div class="tag" style="left:760px;top:660px;font-size:50px;background:#fff;transform:rotate(4deg)">R$ 16,15<small>sai cada rena</small></div>
    <div class="snow" style="top:930px;height:300px"></div>
    <p class="foot" style="top:978px;font-size:34px">Christmas Squishy Bun · glitter dentro de cada cápsula</p>`],

  "natal-story-1080x1920": [1080, 1920, `
    <div class="rib" style="left:0;top:820px;width:1080px;height:40px"></div>
    ${flake(80, 420, 48)}${flake(940, 300, 60)}${flake(520, 640, 30)}
    ${logo(390, 90, 300)}
    <h1 style="position:absolute;left:60px;top:330px;font-size:150px;width:960px;text-align:center">Natal do Lojão</h1>
    <p class="pr" style="position:absolute;left:60px;top:650px;font-size:76px;width:960px;text-align:center">Squish a partir de R$ 19,90</p>
    ${pol(IMG.caixa, 110, 920, 860, 520, -2, "R$ 96,90", "caixa com 6 renas", 760, 890, 64)}
    ${pol(IMG.gel, 70, 1470, 290, 290, -4, "R$ 19,90", "kit com 3", 150, 1430, 40)}
    ${pol(IMG.malte, 395, 1490, 290, 290, 3, "R$ 25,90", "bola de malte", 470, 1450, 40)}
    ${pol(IMG.cubo, 720, 1470, 290, 290, -3, "R$ 29,90", "cubo de gelo", 800, 1430, 40)}
    <div class="snow" style="top:1780px;height:400px"></div>
    <p class="foot" style="top:1812px;font-size:40px">Toque no link e garanta o seu</p>`],

  "natal-capa-1600x600": [1600, 600, `
    <div class="rib" style="left:860px;top:0;width:40px;height:600px"></div>
    ${flake(40, 470, 40)}${flake(780, 60, 30)}
    ${logo(70, 40, 170)}
    <h1 style="position:absolute;left:70px;top:205px;font-size:108px;width:800px">Natal do Lojão</h1>
    <p class="pr" style="position:absolute;left:70px;top:335px;font-size:58px">Squish a partir de R$ 19,90</p>
    <p style="position:absolute;left:70px;top:425px;font-size:30px">Frete grátis acima de R$ 199 · Parcele em até 10x</p>
    ${pol(IMG.caixa, 930, 90, 380, 290, -3, "R$ 96,90", "caixa com 6", 1110, 360, 40)}
    ${pol(IMG.gel, 1350, 60, 210, 210, 4, "R$ 19,90", "kit com 3", 1440, 220, 30)}
    ${pol(IMG.cubo, 1350, 330, 210, 210, -4, "R$ 29,90", "cubo de gelo", 1430, 500, 30)}`],
};

(async () => {
  const b = await chromium.launch();
  for (const [name, [w, h, body]] of Object.entries(PIECES)) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const tmp = path.join(root, `marketing/natal/.${name}.html`);
    require("fs").writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>:root{--w:${w}px;--h:${h}px}${css}</style></head><body>${body}</body></html>`);
    await p.goto("file://" + tmp, { waitUntil: "networkidle" });
    require("fs").unlinkSync(tmp); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(root, `marketing/natal/${name}.png`) });
    console.log("ok", name);
  }
  await b.close();
})();

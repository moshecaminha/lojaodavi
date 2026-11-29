// Gera ilustrações provisórias (SVG originais, sem marcas) para cada produto do catálogo.
// Uso: npm run gen:images  → grava em public/produtos/<slug>.svg
// As ilustrações são substituídas pelas fotos reais no painel admin.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const catalog = JSON.parse(fs.readFileSync(path.join(root, "src/data/catalog.json"), "utf8"));
const outDir = path.join(root, "public/produtos");
fs.mkdirSync(outDir, { recursive: true });

const N = "#0E2354"; // navy
const Y = "#FFC20E"; // sun
const W = "#FFFFFF";
const S = `stroke="${N}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
const s4 = `stroke="${N}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;

const BG = {
  "futebol-e-esportes": ["#DFF5E3", "#9BDBA8"],
  "games-e-acessorios": ["#E6E1FA", "#B4A6F0"],
  "luta-livre": ["#FFE3DC", "#FFA38F"],
  "squish-e-pelucias": ["#FDE2F1", "#F7A8D3"],
  "jogos-inteligentes": ["#FFF1C7", "#FFD45C"],
  "ciencia-e-educacao": ["#DDF2FA", "#8ED3EE"],
  "kits-presentes": ["#FFF1C7", "#FFC20E"],
};

// ── primitivas ───────────────────────────────────────────────
const ball = (cx, cy, r) => `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${W}" ${S}/>
  <polygon points="${pent(cx, cy, r * 0.32)}" fill="${N}"/>
  ${[0, 72, 144, 216, 288].map((a) => {
    const rad = ((a - 90) * Math.PI) / 180;
    const x1 = cx + Math.cos(rad) * r * 0.32, y1 = cy + Math.sin(rad) * r * 0.32;
    const x2 = cx + Math.cos(rad) * r * 0.78, y2 = cy + Math.sin(rad) * r * 0.78;
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${s4}/>
      <polygon points="${pent(x2 + Math.cos(rad) * r * 0.12, y2 + Math.sin(rad) * r * 0.12, r * 0.17, a)}" fill="${N}"/>`;
  }).join("")}`;
function pent(cx, cy, r, rot = 0) {
  return [0, 1, 2, 3, 4].map((i) => {
    const a = ((i * 72 - 90 + rot) * Math.PI) / 180;
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join(" ");
}
const tennisBall = (cx, cy, r, fill = "#D8F25A") => `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${S}/>
  <path d="M${cx - r * 0.85} ${cy - r * 0.45} Q${cx} ${cy} ${cx - r * 0.85} ${cy + r * 0.45}" fill="none" stroke="${W}" stroke-width="5"/>
  <path d="M${cx + r * 0.85} ${cy - r * 0.45} Q${cx} ${cy} ${cx + r * 0.85} ${cy + r * 0.45}" fill="none" stroke="${W}" stroke-width="5"/>`;
const racket = (x, y, rot, color = Y, scale = 1) => `
  <g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">
    <rect x="-9" y="40" width="18" height="90" rx="8" fill="${N}"/>
    <ellipse cx="0" cy="-30" rx="58" ry="72" fill="${W}" stroke="${color}" stroke-width="14"/>
    <ellipse cx="0" cy="-30" rx="58" ry="72" fill="none" ${S}/>
    ${[-36, -18, 0, 18, 36].map((v) => `<line x1="${v}" y1="-96" x2="${v}" y2="36" stroke="#9AA6C2" stroke-width="2"/>`).join("")}
    ${[-80, -55, -30, -5, 20].map((v) => `<line x1="-52" y1="${v}" x2="52" y2="${v}" stroke="#9AA6C2" stroke-width="2"/>`).join("")}
    <path d="M-20 38 L0 44 L20 38" fill="none" ${S}/>
  </g>`;
const face = (cx, cy, s = 1, mood = "happy") => `
  <circle cx="${cx - 22 * s}" cy="${cy}" r="${7 * s}" fill="${N}"/>
  <circle cx="${cx + 22 * s}" cy="${cy}" r="${7 * s}" fill="${N}"/>
  <circle cx="${cx - 20 * s}" cy="${cy - 2 * s}" r="${2.2 * s}" fill="${W}"/>
  <circle cx="${cx + 24 * s}" cy="${cy - 2 * s}" r="${2.2 * s}" fill="${W}"/>
  <ellipse cx="${cx - 38 * s}" cy="${cy + 14 * s}" rx="${9 * s}" ry="${5 * s}" fill="#FF8FB8" opacity=".7"/>
  <ellipse cx="${cx + 38 * s}" cy="${cy + 14 * s}" rx="${9 * s}" ry="${5 * s}" fill="#FF8FB8" opacity=".7"/>
  ${mood === "happy" ? `<path d="M${cx - 9 * s} ${cy + 12 * s} Q${cx} ${cy + 22 * s} ${cx + 9 * s} ${cy + 12 * s}" fill="none" stroke="${N}" stroke-width="${4 * s}" stroke-linecap="round"/>`
    : `<path d="M${cx - 7 * s} ${cy + 14 * s} q3.5 4 7 0 q3.5 4 7 0" fill="none" stroke="${N}" stroke-width="${3.5 * s}" stroke-linecap="round"/>`}`;
const blob = (cx, cy, rx, ry, fill) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${S}/>`;
const box = (x, y, w, h, fill, ribbon = Y) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill}" ${S}/>
  <rect x="${x + w / 2 - 14}" y="${y}" width="28" height="${h}" fill="${ribbon}" ${s4}/>`;
const bow = (cx, cy) => `
  <path d="M${cx} ${cy} C${cx - 60} ${cy - 50} ${cx - 70} ${cy + 10} ${cx} ${cy}" fill="${Y}" ${S}/>
  <path d="M${cx} ${cy} C${cx + 60} ${cy - 50} ${cx + 70} ${cy + 10} ${cx} ${cy}" fill="${Y}" ${S}/>
  <circle cx="${cx}" cy="${cy}" r="12" fill="${Y}" ${S}/>`;
const controller = (cx, cy, s = 1, fill = W) => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <path d="M-110 -30 Q-120 -60 -80 -62 L80 -62 Q120 -60 110 -30 L128 50 Q134 92 98 86 Q78 82 60 46 L-60 46 Q-78 82 -98 86 Q-134 92 -128 50 Z" fill="${fill}" ${S}/>
    <rect x="-82" y="-26" width="16" height="48" rx="4" fill="${N}"/><rect x="-98" y="-10" width="48" height="16" rx="4" fill="${N}"/>
    <circle cx="74" cy="-22" r="10" fill="${Y}" ${s4}/><circle cx="98" cy="0" r="10" fill="#FF6B6B" ${s4}/>
    <circle cx="50" cy="0" r="10" fill="#4DC9F6" ${s4}/><circle cx="74" cy="22" r="10" fill="#7BD88F" ${s4}/>
    <circle cx="-34" cy="30" r="16" fill="#C9D3EA" ${s4}/><circle cx="34" cy="30" r="16" fill="#C9D3EA" ${s4}/>
  </g>`;
const cube = (cx, cy, s, n = 3) => {
  const cols = ["#FF6B6B", Y, "#7BD88F", "#4DC9F6", "#FF9F43", W];
  const size = (s * 2) / n;
  let front = "", top = "", side = "";
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    front += `<rect x="${cx - s + j * size}" y="${cy - s + i * size}" width="${size}" height="${size}" fill="${cols[(i * 2 + j) % 6]}" ${s4}/>`;
  }
  const d = s * 0.55;
  for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
    const x0 = cx - s + j * size + (k * d) / n, y0 = cy - s - (k * d) / n;
    top += `<polygon points="${x0},${y0} ${x0 + size},${y0} ${x0 + size + d / n},${y0 - d / n} ${x0 + d / n},${y0 - d / n}" fill="${cols[(j + k + 1) % 6]}" ${s4}/>`;
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
    const x0 = cx + s + (k * d) / n, y0 = cy - s + i * size - (k * d) / n;
    side += `<polygon points="${x0},${y0} ${x0 + d / n},${y0 - d / n} ${x0 + d / n},${y0 + size - d / n} ${x0},${y0 + size}" fill="${cols[(i + k + 3) % 6]}" ${s4}/>`;
  }
  return front + top + side;
};
const figure = (cx, cy, s, trunks = "#FF6B6B", skin = "#F2C29B") => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <path d="M-30 -40 L-70 10 L-58 22 L-22 -10" fill="${skin}" ${S}/>
    <path d="M30 -40 L70 -80 L82 -68 L22 -10" fill="${skin}" ${S}/>
    <rect x="-34" y="-60" width="68" height="80" rx="20" fill="${skin}" ${S}/>
    <circle cx="0" cy="-92" r="30" fill="${skin}" ${S}/>
    <path d="M-28 -100 Q0 -130 28 -100" fill="${N}"/>
    <circle cx="-10" cy="-92" r="4" fill="${N}"/><circle cx="10" cy="-92" r="4" fill="${N}"/>
    <path d="M-10 -78 Q0 -72 10 -78" fill="none" ${s4}/>
    <rect x="-34" y="12" width="68" height="28" rx="6" fill="${trunks}" ${S}/>
    <rect x="-30" y="38" width="24" height="60" rx="10" fill="${skin}" ${S}/><rect x="6" y="38" width="24" height="60" rx="10" fill="${skin}" ${S}/>
    <rect x="-34" y="92" width="32" height="18" rx="6" fill="${N}"/><rect x="2" y="92" width="32" height="18" rx="6" fill="${N}"/>
  </g>`;
const belt = (cx, cy, s = 1) => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <rect x="-170" y="-26" width="340" height="52" rx="22" fill="#2B2B38" ${S}/>
    ${[-140, -112, 112, 140].map((x) => `<circle cx="${x}" cy="0" r="10" fill="${Y}" ${s4}/>`).join("")}
    <path d="M-80 -60 L80 -60 L100 0 L80 60 L-80 60 L-100 0 Z" fill="${Y}" ${S}/>
    <path d="M-62 -42 L62 -42 L76 0 L62 42 L-62 42 L-76 0 Z" fill="#FFE07A" ${s4}/>
    <path d="M-30 -18 L-18 6 L0 -18 L18 6 L30 -18 L24 22 L-24 22 Z" fill="${Y}" ${s4}/>
  </g>`;
const coin = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${Y}" ${S}/><text x="${cx}" y="${cy + r * 0.38}" font-family="Arial Black,Arial" font-weight="900" font-size="${r * 1.1}" fill="${N}" text-anchor="middle">$</text>`;
const sparkle = (x, y, s = 1, c = Y) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -18 L5 -5 L18 0 L5 5 L0 18 L-5 5 L-18 0 L-5 -5 Z" fill="${c}" ${s4}/>`;
const cone = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 40 L-10 -40 L10 -40 L30 40 Z" fill="#FF8C2B" ${S}/><path d="M-20 0 L20 0" stroke="${W}" stroke-width="8"/><rect x="-40" y="38" width="80" height="12" rx="4" fill="#FF8C2B" ${S}/></g>`;

// ── artes por produto ────────────────────────────────────────
const ART = {
  bola: () => ball(200, 195, 110) + sparkle(320, 90) + sparkle(85, 300, 0.7),
  gol: () => `<path d="M70 300 L70 120 L330 120 L330 300" fill="none" stroke="#FF6B6B" stroke-width="14" stroke-linejoin="round"/>
    <path d="M70 120 L100 90 L300 90 L330 120" fill="none" ${S}/>
    ${[110, 150, 190, 230, 270].map((x) => `<line x1="${x}" y1="95" x2="${x}" y2="300" stroke="#9AA6C2" stroke-width="2"/>`).join("")}
    ${[140, 180, 220, 260].map((y) => `<line x1="72" y1="${y}" x2="328" y2="${y}" stroke="#9AA6C2" stroke-width="2"/>`).join("")}
    <path d="M70 300 L70 120 L330 120 L330 300" fill="none" ${S}/>` + ball(270, 280, 48),
  agilidade: () => `<g transform="rotate(-12 200 200)"><rect x="60" y="150" width="280" height="90" fill="none" stroke="${Y}" stroke-width="10"/>
    ${[100, 140, 180, 220, 260, 300].map((x) => `<line x1="${x}" y1="150" x2="${x}" y2="240" stroke="${Y}" stroke-width="10"/>`).join("")}
    <rect x="60" y="150" width="280" height="90" fill="none" ${s4}/></g>` + cone(110, 300, 0.9) + cone(200, 310, 1.1) + cone(300, 295, 0.9),
  caneleira: () => `<path d="M120 80 Q170 70 200 90 L200 300 Q160 330 120 300 Z" fill="${Y}" ${S}/><path d="M140 120 L180 120 M140 160 L180 160" ${S}/>
    <path d="M220 90 L300 90 L300 260 Q300 320 250 320 L210 320 Q190 320 200 300 L230 280 Z" fill="${W}" ${S}/><path d="M220 120 L300 120 M220 150 L300 150" stroke="${N}" stroke-width="8"/>`,
  luva: () => `<path d="M130 330 L130 220 L110 150 Q105 130 125 128 Q140 128 145 150 L160 200 L160 90 Q160 70 178 70 Q195 70 195 90 L195 180 L200 75 Q202 55 220 56 Q238 58 236 78 L232 180 L245 95 Q248 77 265 80 Q282 84 278 102 L265 200 L282 150 Q290 134 305 140 Q318 148 310 165 L270 270 L270 330 Z" fill="${Y}" ${S}/>
    <rect x="120" y="290" width="160" height="50" rx="10" fill="${N}"/><path d="M170 230 L240 230" stroke="${W}" stroke-width="6"/>`,
  dedo: () => `<rect x="60" y="130" width="280" height="170" rx="16" fill="#4CB765" ${S}/><line x1="200" y1="130" x2="200" y2="300" stroke="${W}" stroke-width="5"/>
    <circle cx="200" cy="215" r="30" fill="none" stroke="${W}" stroke-width="5"/><rect x="48" y="180" width="18" height="70" fill="${W}" ${s4}/><rect x="334" y="180" width="18" height="70" fill="${W}" ${s4}/>` +
    ball(240, 235, 14) + `<path d="M150 90 L190 90 L190 230 Q190 250 172 250 L160 250 Q150 250 150 235 Z" fill="#F2C29B" ${S}/><path d="M146 210 L194 210 L194 250 Q194 262 180 262 L156 262 Q142 262 146 248 Z" fill="${N}"/>`,
  botao: () => `<rect x="50" y="110" width="300" height="200" rx="14" fill="#4CB765" ${S}/><line x1="200" y1="110" x2="200" y2="310" stroke="${W}" stroke-width="5"/><circle cx="200" cy="210" r="34" fill="none" stroke="${W}" stroke-width="5"/>
    ${[[110, 170], [110, 250], [160, 210]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="14" fill="${Y}" ${s4}/>`).join("")}
    ${[[290, 170], [290, 250], [240, 210]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="14" fill="#4DC9F6" ${s4}/>`).join("")}<circle cx="215" cy="190" r="7" fill="${W}" ${s4}/>`,
  pebolim: () => `<rect x="70" y="130" width="260" height="170" rx="12" fill="#8B5A2B" ${S}/><rect x="90" y="148" width="220" height="134" rx="6" fill="#4CB765" ${s4}/>
    ${[130, 180, 220, 270].map((x, i) => `<line x1="${x}" y1="100" x2="${x}" y2="330" stroke="#9AA6C2" stroke-width="7"/><rect x="${x - 9}" y="185" width="18" height="34" rx="6" fill="${i % 2 ? "#4DC9F6" : "#FF6B6B"}" ${s4}/><rect x="${x - 9}" y="236" width="18" height="34" rx="6" fill="${i % 2 ? "#4DC9F6" : "#FF6B6B"}" ${s4}/><circle cx="${x}" cy="335" r="12" fill="${N}"/>`).join("")}<circle cx="200" cy="215" r="8" fill="${W}" ${s4}/>`,
  estadio: () => `<ellipse cx="200" cy="230" rx="160" ry="90" fill="#C9D3EA" ${S}/><ellipse cx="200" cy="225" rx="115" ry="58" fill="#4CB765" ${S}/>
    <path d="M40 230 L40 180 Q200 70 360 180 L360 230" fill="none" ${S}/><ellipse cx="200" cy="225" rx="40" ry="20" fill="none" stroke="${W}" stroke-width="4"/>
    ${[90, 150, 250, 310].map((x) => `<rect x="${x}" y="110" width="8" height="40" fill="${N}"/><circle cx="${x + 4}" cy="105" r="9" fill="${Y}" ${s4}/>`).join("")}`,
  raquetes: () => racket(150, 210, -18, Y, 0.85) + racket(250, 210, 18, "#4DC9F6", 0.85) + tennisBall(200, 320, 26),
  bolastenis: () => `<rect x="120" y="70" width="160" height="270" rx="30" fill="#E6ECF8" fill-opacity=".8" ${S}/><rect x="112" y="60" width="176" height="30" rx="10" fill="${N}"/>` + tennisBall(200, 140, 44) + tennisBall(200, 225, 44) + tennisBall(200, 305, 30),
  beach: () => `<g transform="translate(150 200) rotate(-20)"><rect x="-10" y="40" width="20" height="90" rx="8" fill="${N}"/><ellipse cx="0" cy="-30" rx="62" ry="76" fill="#FF8C2B" ${S}/>${[-40, -20, 0, 20, 40].flatMap((x) => [-70, -45, -20, 5].map((y) => `<circle cx="${x}" cy="${y}" r="4" fill="${N}"/>`)).join("")}</g>
    <g transform="translate(260 210) rotate(16)"><rect x="-10" y="40" width="20" height="90" rx="8" fill="${N}"/><ellipse cx="0" cy="-30" rx="62" ry="76" fill="#4DC9F6" ${S}/>${[-40, -20, 0, 20, 40].flatMap((x) => [-70, -45, -20, 5].map((y) => `<circle cx="${x}" cy="${y}" r="4" fill="${N}"/>`)).join("")}</g>` + tennisBall(205, 330, 22, "#FFC20E"),
  raquete: () => racket(200, 215, 25, "#FF6B6B", 1.05) + tennisBall(105, 300, 30),
  corda: () => `<path d="M110 120 Q60 330 200 320 Q340 330 290 120" fill="none" stroke="#FF6B6B" stroke-width="10" stroke-linecap="round"/>
    <rect x="80" y="60" width="44" height="90" rx="18" fill="${Y}" ${S}/><rect x="276" y="60" width="44" height="90" rx="18" fill="${Y}" ${S}/><rect x="284" y="80" width="28" height="22" rx="4" fill="${N}"/><text x="298" y="97" font-family="Arial" font-size="14" font-weight="700" fill="#7BD88F" text-anchor="middle">99</text>`,
  pulapula: () => `<ellipse cx="200" cy="200" rx="120" ry="48" fill="#C9D3EA" ${S}/><path d="M80 200 Q80 300 200 310 Q320 300 320 200" fill="#4DC9F6" ${S}/><ellipse cx="200" cy="200" rx="120" ry="48" fill="#FF6B6B" ${S}/><ellipse cx="200" cy="196" rx="80" ry="28" fill="${Y}" ${s4}/>`,
  foguete: () => `<path d="M200 50 Q240 90 240 170 L240 250 L160 250 L160 170 Q160 90 200 50 Z" fill="${W}" ${S}/><circle cx="200" cy="140" r="20" fill="#4DC9F6" ${S}/>
    <path d="M160 200 L120 260 L160 250 Z M240 200 L280 260 L240 250 Z" fill="#FF6B6B" ${S}/><path d="M175 250 Q200 330 225 250" fill="${Y}" ${S}/>
    <path d="M200 330 Q120 340 90 350" fill="none" stroke="${N}" stroke-width="10" stroke-linecap="round"/><ellipse cx="80" cy="350" rx="40" ry="16" fill="${Y}" ${S}/>`,
  basquete: () => `<rect x="90" y="60" width="220" height="150" rx="10" fill="${W}" ${S}/><rect x="160" y="110" width="80" height="60" fill="none" stroke="#FF6B6B" stroke-width="6"/>
    <ellipse cx="200" cy="200" rx="56" ry="12" fill="none" stroke="#FF8C2B" stroke-width="8"/><path d="M148 204 L165 270 M200 212 L200 275 M252 204 L235 270 M165 270 L235 270" stroke="${N}" stroke-width="3"/>
    <circle cx="275" cy="300" r="50" fill="#FF8C2B" ${S}/><path d="M225 300 L325 300 M275 250 L275 350 M240 265 Q275 300 240 335 M310 265 Q275 300 310 335" fill="none" ${s4}/>`,
  patinete: () => `<path d="M260 70 L230 300" ${S}/><rect x="225" y="58" width="80" height="20" rx="10" fill="${N}"/><path d="M90 300 L280 300" stroke="${N}" stroke-width="22" stroke-linecap="round"/>
    <path d="M90 300 L280 300" stroke="${Y}" stroke-width="12" stroke-linecap="round"/><circle cx="100" cy="320" r="28" fill="${W}" ${S}/><circle cx="270" cy="320" r="28" fill="${W}" ${S}/><circle cx="100" cy="320" r="8" fill="${N}"/><circle cx="270" cy="320" r="8" fill="${N}"/>`,
  garrafa: () => `<rect x="150" y="110" width="100" height="230" rx="34" fill="#4DC9F6" ${S}/><rect x="168" y="70" width="64" height="44" rx="10" fill="${N}"/><rect x="190" y="40" width="20" height="36" rx="6" fill="${Y}" ${s4}/>
    <path d="M232 85 Q290 85 280 150 L250 150" fill="none" ${S}/><rect x="150" y="180" width="100" height="60" fill="${W}" opacity=".8"/>${sparkle(200, 210, 0.8)}`,
  mochi: () => [[120, 250, "#FFB3D1"], [200, 230, "#B4E3FF"], [280, 255, "#FFE38A"], [160, 150, "#C8F2C2"], [245, 145, "#E2CCFF"]].map(([x, y, c]) => blob(x, y, 52, 44, c) + face(x, y - 4, 0.55)).join(""),
  patinha: () => blob(200, 230, 120, 100, "#FFE3EE") + `<ellipse cx="200" cy="250" rx="55" ry="45" fill="#FF9EC2" ${s4}/>` + [[130, 160], [175, 140], [225, 140], [270, 160]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="26" fill="#FF9EC2" ${s4}/>`).join(""),
  slow: () => blob(130, 260, 70, 50, "#FFE38A") + face(130, 255, 0.6) + `<path d="M230 150 L330 150 L330 230 L230 230 Z" fill="#FFD45C" ${S}/><circle cx="260" cy="180" r="10" fill="#E5A800"/><circle cx="300" cy="205" r="8" fill="#E5A800"/>` + face(280, 195, 0.45, "calm") + blob(200, 150, 50, 40, "#FFF4D6") + face(200, 147, 0.45),
  diy: () => `<rect x="70" y="200" width="260" height="120" rx="14" fill="${W}" ${S}/>` + [110, 170, 230, 290].map((x, i) => `<circle cx="${x}" cy="260" r="24" fill="${["#FFB3D1", "#B4E3FF", "#FFE38A", "#C8F2C2"][i]}" ${s4}/>`).join("") +
    `<rect x="120" y="80" width="60" height="100" rx="12" fill="#B4E3FF" ${S}/><rect x="220" y="80" width="60" height="100" rx="12" fill="#FFB3D1" ${S}/><rect x="128" y="64" width="44" height="22" rx="4" fill="${N}"/><rect x="228" y="64" width="44" height="22" rx="4" fill="${N}"/>`,
  pelucia: () => `<path d="M95 150 Q90 90 140 100 L160 120 Q200 105 240 120 L260 100 Q310 90 305 150 Q330 210 300 270 Q260 320 200 320 Q140 320 100 270 Q70 210 95 150 Z" fill="#FFD7A8" ${S}/>` + `<ellipse cx="200" cy="265" rx="70" ry="40" fill="#FFF0DC"/>` + face(200, 210, 1),
  "pelucia-mini": () => `<path d="M130 180 Q125 135 160 142 L172 156 Q200 146 228 156 L240 142 Q275 135 270 180 Q288 225 266 265 Q238 300 200 300 Q162 300 134 265 Q112 225 130 180 Z" fill="#C9E7FF" ${S}/>` + face(200, 225, 0.75) + sparkle(310, 120, 0.8),
  fidget: () => `<rect x="70" y="90" width="150" height="150" rx="30" fill="#7BD88F" ${S}/>` + [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => `<circle cx="${105 + j * 40}" cy="${125 + i * 40}" r="14" fill="#B8F0C2" ${s4}/>`)).join("") +
    `<g transform="translate(285 150)"><circle r="18" fill="${N}"/>${[0, 120, 240].map((a) => `<g transform="rotate(${a})"><circle cx="0" cy="-52" r="28" fill="#FF6B6B" ${S}/><rect x="-14" y="-40" width="28" height="30" fill="#FF6B6B"/></g>`).join("")}<circle r="16" fill="${Y}" ${s4}/></g>` + blob(200, 310, 60, 40, "#FFB3D1") + face(200, 305, 0.5),
  slime: () => `<rect x="110" y="120" width="180" height="200" rx="30" fill="#E6ECF8" ${S}/><path d="M110 200 Q150 180 200 200 Q250 220 290 195 L290 290 Q290 320 260 320 L140 320 Q110 320 110 290 Z" fill="#7BD88F" ${S}/>
    <rect x="100" y="90" width="200" height="40" rx="14" fill="#B4A6F0" ${S}/>${sparkle(160, 260, 0.6, W)}${sparkle(240, 280, 0.5, W)}<path d="M290 230 Q330 250 320 300 Q315 320 300 300" fill="#7BD88F" ${S}/>`,
  cubo: () => cube(185, 220, 90) + sparkle(330, 90),
  cubos: () => cube(120, 270, 45, 2) + cube(280, 270, 55, 4) + cube(190, 135, 50, 3),
  magica: () => `<ellipse cx="200" cy="290" rx="120" ry="30" fill="#2B2B38" ${S}/><path d="M120 290 L135 140 L265 140 L280 290 Z" fill="#2B2B38" ${S}/><rect x="128" y="240" width="144" height="22" fill="#FF6B6B"/>
    <ellipse cx="200" cy="140" rx="65" ry="16" fill="#3A3A4A" ${S}/><path d="M250 120 L320 60" stroke="${N}" stroke-width="12" stroke-linecap="round"/><path d="M312 66 L328 52" stroke="${W}" stroke-width="12" stroke-linecap="round"/>${sparkle(330, 120)}${sparkle(90, 110, 0.8)}${sparkle(300, 190, 0.6)}`,
  laboratorio: () => `<path d="M140 80 L140 160 L80 300 Q75 320 100 320 L220 320 Q245 320 240 300 L180 160 L180 80 Z" fill="#E6ECF8" ${S}/><path d="M103 250 L217 250 L240 300 Q245 320 220 320 L100 320 Q75 320 80 300 Z" fill="#B4A6F0" ${S}/>
    <rect x="130" y="66" width="60" height="18" rx="6" fill="${N}"/><rect x="250" y="140" width="50" height="180" rx="22" fill="#E6ECF8" ${S}/><rect x="250" y="230" width="50" height="90" rx="22" fill="#FF8C2B" ${S}/>` + [[150, 220, 10], [175, 195, 7], [270, 200, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${W}" ${s4}/>`).join(""),
  cartas: () => [[-24, "#FF6B6B"], [-8, "#4DC9F6"], [8, "#7BD88F"], [24, Y]].map(([r, c], i) => `<g transform="rotate(${r} 200 330)"><rect x="140" y="110" width="120" height="180" rx="14" fill="${c}" ${S}/><rect x="160" y="130" width="80" height="140" rx="10" fill="${W}" opacity=".9"/><text x="200" y="222" font-family="Arial Black,Arial" font-size="56" font-weight="900" fill="${N}" text-anchor="middle">${["★", "♥", "♦", "♣"][i]}</text></g>`).join(""),
  airhockey: () => `<rect x="60" y="110" width="280" height="190" rx="40" fill="#4DC9F6" ${S}/><line x1="200" y1="110" x2="200" y2="300" stroke="${W}" stroke-width="5"/><circle cx="200" cy="205" r="30" fill="none" stroke="${W}" stroke-width="5"/>
    <rect x="52" y="175" width="14" height="60" fill="${N}"/><rect x="334" y="175" width="14" height="60" fill="${N}"/>${[0, 1, 2, 3, 4].flatMap((i) => [0, 1, 2, 3].map((j) => `<circle cx="${95 + i * 55}" cy="${140 + j * 45}" r="3" fill="${W}" opacity=".7"/>`)).join("")}
    <circle cx="120" cy="205" r="26" fill="#FF6B6B" ${S}/><circle cx="120" cy="205" r="11" fill="#FF6B6B" ${s4}/><circle cx="280" cy="205" r="26" fill="${Y}" ${S}/><circle cx="280" cy="205" r="11" fill="${Y}" ${s4}/><circle cx="230" cy="170" r="13" fill="${N}"/>`,
  negocios: () => `<rect x="80" y="80" width="240" height="240" rx="14" fill="#DFF5E3" ${S}/><rect x="120" y="120" width="160" height="160" fill="${W}" ${s4}/>` +
    [0, 1, 2, 3].map((i) => `<rect x="${80 + i * 60}" y="80" width="60" height="40" fill="${["#FF6B6B", "#4DC9F6", Y, "#B4A6F0"][i]}" ${s4}/>`).join("") +
    `<path d="M175 225 L175 190 L200 170 L225 190 L225 225 Z" fill="#FF6B6B" ${S}/>` + coin(305, 300, 30) + coin(110, 305, 22),
  cofre: () => `<rect x="100" y="90" width="200" height="240" rx="18" fill="#C9D3EA" ${S}/><rect x="125" y="115" width="150" height="60" rx="8" fill="#1F3F8C" ${s4}/><text x="200" y="155" font-family="Courier New,monospace" font-size="28" font-weight="700" fill="#7BD88F" text-anchor="middle">R$ 250</text>
    ${[0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => `<rect x="${140 + j * 44}" y="${195 + i * 32}" width="34" height="24" rx="5" fill="${W}" ${s4}/>`)).join("")}<rect x="150" y="300" width="100" height="12" rx="6" fill="${N}"/>` + coin(320, 300, 30),
  empreendedor: () => `<ellipse cx="170" cy="240" rx="100" ry="80" fill="#FF9EC2" ${S}/><circle cx="250" cy="215" r="10" fill="${N}"/><ellipse cx="275" cy="245" rx="22" ry="16" fill="#FFB3D1" ${S}/><rect x="140" y="160" width="60" height="10" rx="5" fill="${N}"/>
    <path d="M110 310 L110 330 M220 310 L220 330" ${S}/><path d="M95 175 Q90 150 120 158" fill="#FF9EC2" ${S}/>` + coin(170, 120, 34) + `<rect x="270" y="80" width="80" height="100" rx="8" fill="${W}" ${S}/><path d="M285 105 L335 105 M285 125 L335 125 M285 145 L320 145" ${s4}/>`,
  lutador: () => figure(200, 220, 1.15, "#FF6B6B"),
  lutador2: () => figure(200, 220, 1.15, "#B4A6F0", "#E0A878") + sparkle(320, 90),
  ringue: () => `<path d="M60 250 L200 310 L340 250 L200 190 Z" fill="#4DC9F6" ${S}/>${[[60, 250], [200, 310], [340, 250], [200, 190]].map(([x, y]) => `<rect x="${x - 6}" y="${y - 70}" width="12" height="70" fill="${N}"/>`).join("")}
    ${[190, 205, 220].map((dy) => `<path d="M60 ${dy} L200 ${dy + 60} L340 ${dy}" fill="none" stroke="#FF6B6B" stroke-width="5"/>`).join("")}` + figure(150, 175, 0.5, "#FF6B6B") + figure(255, 175, 0.5, "#4DC9F6"),
  cinturao: () => belt(200, 210, 1.05),
  carregador: () => `<path d="M80 300 L320 300 L300 250 L100 250 Z" fill="${N}"/><rect x="80" y="296" width="240" height="18" rx="6" fill="#1F3F8C"/><circle cx="140" cy="285" r="5" fill="#7BD88F"/><circle cx="260" cy="285" r="5" fill="#7BD88F"/>` + controller(135, 190, 0.48) + controller(265, 190, 0.48, "#2B2B38"),
  capa: () => controller(200, 190, 1.1, "#FF6B6B") + `<circle cx="80" cy="320" r="20" fill="#4DC9F6" ${S}/><circle cx="130" cy="330" r="20" fill="#4DC9F6" ${S}/>${[80, 130].map((x, i) => `<circle cx="${x}" cy="${320 + i * 10}" r="8" fill="none" ${s4}/>`).join("")}`,
  headset: () => `<path d="M100 230 Q100 90 200 90 Q300 90 300 230" fill="none" stroke="${N}" stroke-width="20" stroke-linecap="round"/><path d="M100 230 Q100 90 200 90 Q300 90 300 230" fill="none" stroke="#1F3F8C" stroke-width="10" stroke-linecap="round"/>
    <rect x="70" y="200" width="70" height="110" rx="30" fill="#2B2B38" ${S}/><rect x="260" y="200" width="70" height="110" rx="30" fill="#2B2B38" ${S}/><rect x="80" y="215" width="12" height="80" rx="6" fill="#4DC9F6"/><rect x="308" y="215" width="12" height="80" rx="6" fill="#B4A6F0"/>
    <path d="M110 300 Q130 350 190 340" fill="none" ${S}/><circle cx="195" cy="340" r="12" fill="#2B2B38" ${s4}/>`,
  luminaria: () => `<rect x="140" y="300" width="120" height="26" rx="10" fill="#2B2B38" ${S}/>` + `<g opacity="0.35">${controller(200, 190, 1.05, "#B4A6F0")}</g>` + `<g transform="translate(200 190) scale(1.05)"><path d="M-110 -30 Q-120 -60 -80 -62 L80 -62 Q120 -60 110 -30 L128 50 Q134 92 98 86 Q78 82 60 46 L-60 46 Q-78 82 -98 86 Q-134 92 -128 50 Z" fill="none" stroke="#B4A6F0" stroke-width="12"/><path d="M-110 -30 Q-120 -60 -80 -62 L80 -62 Q120 -60 110 -30 L128 50 Q134 92 98 86 Q78 82 60 46 L-60 46 Q-78 82 -98 86 Q-134 92 -128 50 Z" fill="none" stroke="${W}" stroke-width="4"/></g><rect x="194" y="280" width="12" height="24" fill="#2B2B38"/>`,
  mousepad: () => `<g transform="rotate(-8 200 210)"><rect x="50" y="120" width="300" height="180" rx="16" fill="#4CB765" ${S}/><line x1="200" y1="125" x2="200" y2="295" stroke="${W}" stroke-width="4"/><circle cx="200" cy="210" r="34" fill="none" stroke="${W}" stroke-width="4"/>
    <rect x="50" y="170" width="40" height="80" fill="none" stroke="${W}" stroke-width="4"/><rect x="310" y="170" width="40" height="80" fill="none" stroke="${W}" stroke-width="4"/></g><path d="M250 130 Q250 90 280 90 Q310 90 310 130 L310 180 Q310 210 280 210 Q250 210 250 180 Z" fill="${W}" ${S}/><line x1="280" y1="92" x2="280" y2="130" ${s4}/>`,
  "kit-craque": () => box(70, 200, 260, 130, "#4CB765") + ball(150, 175, 56) + `<rect x="230" y="95" width="56" height="120" rx="20" fill="#4DC9F6" ${S}/><rect x="242" y="72" width="32" height="26" rx="6" fill="${N}"/>` + bow(200, 205),
  "kit-squish": () => box(70, 200, 260, 130, "#F7A8D3") + [[130, 175, "#FFB3D1"], [200, 160, "#B4E3FF"], [270, 175, "#FFE38A"]].map(([x, y, c]) => blob(x, y, 44, 36, c) + face(x, y - 3, 0.45)).join("") + bow(200, 205),
  "kit-gamer": () => box(70, 210, 260, 120, "#B4A6F0") + controller(200, 150, 0.7) + bow(200, 215),
};

let count = 0;
for (const p of catalog.products) {
  const draw = ART[p.art];
  if (!draw) throw new Error(`Sem arte para ${p.art}`);
  const [c1, c2] = BG[p.category];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label="${p.name.replace(/"/g, "&quot;")} (ilustração)">
  <defs><radialGradient id="g" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient></defs>
  <rect width="400" height="400" rx="0" fill="#FFFFFF"/>
  <circle cx="200" cy="205" r="175" fill="url(#g)"/>
  ${draw()}
  <rect x="122" y="364" width="156" height="24" rx="12" fill="${N}" opacity=".85"/>
  <text x="200" y="381" font-family="Arial,Helvetica,sans-serif" font-size="12" font-weight="700" fill="#FFFFFF" text-anchor="middle">FOTO ILUSTRATIVA</text>
</svg>`;
  fs.writeFileSync(path.join(outDir, `${p.slug}.svg`), svg);
  count++;
}
console.log(`${count} ilustrações geradas em public/produtos/`);

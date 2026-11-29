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

  // ── linha squish ───────────────────────────────────────────
  pao: () => `<path d="M105 318 L105 175 Q78 128 128 106 Q200 66 272 106 Q322 128 295 175 L295 318 Q295 328 285 328 L115 328 Q105 328 105 318 Z" fill="#E9A85A" ${S}/>
    <path d="M122 312 L122 180 Q102 142 140 126 Q200 94 260 126 Q298 142 278 180 L278 312 Z" fill="#FFE7BD"/>
    ${[[150, 270], [245, 285], [175, 300], [230, 150], [160, 160]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3" fill="#E9C48F"/>`).join("")}
    <ellipse cx="160" cy="140" rx="34" ry="10" fill="#fff" opacity=".55" transform="rotate(-18 160 140)"/>` + face(200, 225, 1.15),
  bichinhos: () => [
      [140, 165, "#C98B5B", "urso"], [262, 165, "#FFC9DE", "gato"], [140, 280, "#F4F4F8", "coelho"], [262, 280, "#3B4A6B", "pinguim"],
    ].map(([x, y, c, k]) => {
      const ears = k === "urso" ? `<circle cx="${x - 36}" cy="${y - 40}" r="16" fill="${c}" ${s4}/><circle cx="${x + 36}" cy="${y - 40}" r="16" fill="${c}" ${s4}/>`
        : k === "gato" ? `<path d="M${x - 48} ${y - 20} L${x - 40} ${y - 66} L${x - 12} ${y - 42} Z M${x + 48} ${y - 20} L${x + 40} ${y - 66} L${x + 12} ${y - 42} Z" fill="${c}" ${s4}/>`
        : k === "coelho" ? `<ellipse cx="${x - 20}" cy="${y - 66}" rx="12" ry="32" fill="${c}" ${s4}/><ellipse cx="${x + 20}" cy="${y - 66}" rx="12" ry="32" fill="${c}" ${s4}/><ellipse cx="${x - 20}" cy="${y - 66}" rx="5" ry="20" fill="#FFB3D1"/><ellipse cx="${x + 20}" cy="${y - 66}" rx="5" ry="20" fill="#FFB3D1"/>` : "";
      const belly = k === "pinguim" ? `<ellipse cx="${x}" cy="${y + 10}" rx="34" ry="32" fill="#fff"/><path d="M${x - 8} ${y + 2} L${x + 8} ${y + 2} L${x} ${y + 12} Z" fill="${Y}"/>` : "";
      return ears + `<ellipse cx="${x}" cy="${y}" rx="54" ry="48" fill="${c}" ${S}/>` + belly + `<ellipse cx="${x - 20}" cy="${y - 22}" rx="14" ry="7" fill="#fff" opacity=".5"/>` + face(x, y - 6, 0.6);
    }).join(""),
  gatinho: () => [[145, 235, "#FFB3D1"], [258, 225, "#B4E3FF"]].map(([x, y, c]) =>
      `<path d="M${x - 62} ${y - 20} L${x - 52} ${y - 86} L${x - 18} ${y - 54} Z M${x + 62} ${y - 20} L${x + 52} ${y - 86} L${x + 18} ${y - 54} Z" fill="${c}" ${S}/>
       <ellipse cx="${x}" cy="${y}" rx="72" ry="64" fill="${c}" ${S}/>
       <ellipse cx="${x - 26}" cy="${y - 32}" rx="20" ry="10" fill="#fff" opacity=".6"/>
       <path d="M${x - 80} ${y + 6} L${x - 50} ${y + 10} M${x - 80} ${y + 20} L${x - 50} ${y + 18} M${x + 80} ${y + 6} L${x + 50} ${y + 10} M${x + 80} ${y + 20} L${x + 50} ${y + 18}" ${s4}/>` + face(x, y, 0.8)).join(""),
  uva: () => [[130, 250, "#B07CF0"], [270, 250, "#7BD88F"], [200, 160, "#FF8FB8"]].map(([x, y, c]) => {
      let bumps = "";
      for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, r = 20 + (i % 3) * 14; bumps += `<circle cx="${x + Math.cos(a) * r}" cy="${y + Math.sin(a) * r}" r="${11 - (i % 3)}" fill="#fff" opacity=".35" ${s4}/>`; }
      return `<circle cx="${x}" cy="${y}" r="62" fill="${c}" ${S}/>` + bumps + `<ellipse cx="${x - 24}" cy="${y - 30}" rx="16" ry="8" fill="#fff" opacity=".6"/>`;
    }).join(""),
  hamburguer: () => `<path d="M90 268 Q200 292 310 268 L304 296 Q300 318 280 318 L120 318 Q100 318 96 296 Z" fill="#E9A85A" ${S}/>
    <rect x="96" y="232" width="208" height="38" rx="18" fill="#7A4A2A" ${S}/>
    <path d="M100 232 L300 232 L282 262 L262 236 L236 266 L214 236 L190 268 L170 236 L146 262 L124 236 Z" fill="${Y}" ${s4}/>
    <path d="M86 226 Q100 210 114 226 Q128 210 142 226 Q156 210 170 226 Q184 210 198 226 Q212 210 226 226 Q240 210 254 226 Q268 210 282 226 Q296 210 314 226 L314 236 L86 236 Z" fill="#7BD88F" ${s4}/>
    <path d="M90 222 Q90 112 200 108 Q310 112 310 222 Z" fill="#F2B866" ${S}/>
    ${[[150, 140], [190, 128], [232, 136], [262, 160], [170, 168], [212, 160], [128, 178]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="4" fill="#FFF4D6" transform="rotate(${x % 50 - 25} ${x} ${y})"/>`).join("")}` + face(200, 190, 0.9),
  "chaveiros-squish": () => `<circle cx="200" cy="72" r="26" fill="none" stroke="#9AA6C2" stroke-width="7"/>` +
    [[95, 230, "#FFB3D1"], [160, 270, "#B4E3FF"], [240, 270, "#FFE38A"], [305, 230, "#C8F2C2"], [140, 180, "#E2CCFF"], [260, 180, "#FFD7A8"]].map(([x, y, c]) =>
      `<path d="M200 96 L${x} ${y - 40}" stroke="#9AA6C2" stroke-width="3"/><circle cx="${x}" cy="${y - 42}" r="7" fill="none" stroke="#9AA6C2" stroke-width="4"/>` + blob(x, y, 36, 32, c) + face(x, y - 2, 0.42)).join(""),
  abacate: () => `<path d="M200 70 C258 70 268 140 290 200 C318 280 268 340 200 340 C132 340 82 280 110 200 C132 140 142 70 200 70 Z" fill="#3E8E41" ${S}/>
    <path d="M200 92 C246 92 250 150 270 205 C292 268 252 318 200 318 C148 318 108 268 130 205 C150 150 154 92 200 92 Z" fill="#CDEB8B"/>
    <circle cx="200" cy="250" r="42" fill="#A0602E" ${S}/><ellipse cx="186" cy="234" rx="12" ry="7" fill="#fff" opacity=".4"/>` + face(200, 160, 0.85),
  donut: () => `<circle cx="200" cy="212" r="118" fill="#E9A85A" ${S}/>
    <path d="M90 200 Q96 104 200 96 Q304 104 310 200 Q300 230 280 214 Q262 250 240 222 Q220 256 200 226 Q180 256 160 222 Q138 250 120 214 Q100 230 90 200 Z" fill="#FF8FB8" ${s4}/>
    <circle cx="200" cy="232" r="30" fill="#fff" ${S}/>
    ${Array.from({ length: 18 }, (_, i) => { const a = i * 0.35, r = 62 + (i % 3) * 10; const x = 200 + Math.cos(a) * r * 1.1, y = 150 + Math.sin(a) * r * 0.45; return `<rect x="${x}" y="${y}" width="12" height="4" rx="2" fill="${["#4DC9F6", Y, "#7BD88F", "#fff", "#B07CF0"][i % 5]}" transform="rotate(${i * 37} ${x} ${y})"/>`; }).join("")}` + face(200, 168, 0.75),
  "caixa-surpresa": () => blob(140, 150, 40, 34, "#FFB3D1") + face(140, 147, 0.45) + blob(250, 140, 38, 32, "#B4E3FF") + face(250, 137, 0.42) + blob(196, 125, 36, 30, "#FFE38A") + face(196, 122, 0.4) +
    `<path d="M80 178 L320 178 L300 330 L100 330 Z" fill="#B07CF0" ${S}/><path d="M70 160 L330 160 L330 192 L70 192 Z" fill="#9A63E0" ${S}/>
    <text x="200" y="296" font-family="Arial Black,Arial" font-weight="900" font-size="92" fill="${Y}" stroke="${N}" stroke-width="5" text-anchor="middle">?</text>` + sparkle(330, 110) + sparkle(70, 120, 0.8),
  // ── brindes gamer ──────────────────────────────────────────
  "chaveiro-controle": () => `<circle cx="200" cy="80" r="28" fill="none" stroke="#9AA6C2" stroke-width="8"/>` +
    [[110, 250, "#FF6B6B"], [200, 275, "#4DC9F6"], [290, 250, "#7BD88F"]].map(([x, y, c]) => `<path d="M200 106 L${x} ${y - 46}" stroke="#9AA6C2" stroke-width="4"/><circle cx="${x}" cy="${y - 46}" r="8" fill="none" stroke="#9AA6C2" stroke-width="4"/>` + controller(x, y, 0.36, c)).join(""),
  "chaveiros-gamer": () => `<circle cx="200" cy="70" r="26" fill="none" stroke="#9AA6C2" stroke-width="8"/>` +
    [[95, 210], [170, 265], [240, 265], [310, 210]].map(([x, y]) => `<path d="M200 94 L${x} ${y - 52}" stroke="#9AA6C2" stroke-width="4"/><circle cx="${x}" cy="${y - 52}" r="8" fill="none" stroke="#9AA6C2" stroke-width="4"/>`).join("") +
    controller(95, 220, 0.3, "#FF6B6B") +
    `<rect x="132" y="225" width="76" height="88" rx="14" fill="#B4A6F0" ${S}/><rect x="146" y="238" width="48" height="36" rx="4" fill="#1F3F8C"/><circle cx="160" cy="292" r="7" fill="${N}"/><circle cx="188" cy="292" r="7" fill="#FF6B6B"/>
    <path d="M210 270 Q210 222 240 222 Q270 222 270 270" fill="none" stroke="${N}" stroke-width="9"/><rect x="202" y="262" width="20" height="36" rx="8" fill="#2B2B38" ${s4}/><rect x="258" y="262" width="20" height="36" rx="8" fill="#2B2B38" ${s4}/>` + coin(310, 220, 34),
  "copo-canudo": () => `<path d="M300 66 L262 124" stroke="#FF6B6B" stroke-width="12" stroke-linecap="round"/><path d="M300 66 L262 124" stroke="${N}" stroke-width="3" stroke-linecap="round" opacity=".3"/>
    <path d="M128 126 L272 126 L254 334 Q252 342 244 342 L156 342 Q148 342 146 334 Z" fill="#4DC9F6" ${S}/>
    <path d="M118 104 Q200 78 282 104 L286 128 L114 128 Z" fill="#2B2B38" ${S}/>
    <path d="M150 140 L170 140 L156 330 L148 330 Z" fill="#fff" opacity=".35"/>` + controller(200, 236, 0.42, W),
  "copo-termico": () => `<path d="M132 120 L268 120 L254 340 Q252 348 244 348 L156 348 Q148 348 146 340 Z" fill="url(#steel)" ${S}/>
    <defs><linearGradient id="steel" x1="0" x2="1"><stop offset="0" stop-color="#B8C2D6"/><stop offset=".35" stop-color="#F4F7FC"/><stop offset=".7" stop-color="#9AA6C2"/><stop offset="1" stop-color="#C9D3EA"/></linearGradient></defs>
    <rect x="124" y="88" width="152" height="36" rx="12" fill="#2B2B38" ${S}/><rect x="186" y="74" width="40" height="18" rx="6" fill="#FF6B6B" ${s4}/>
    <rect x="148" y="190" width="104" height="90" rx="14" fill="#1F3F8C"/>` + controller(200, 236, 0.32, "#4DC9F6"),
  caneca: () => `<path d="M286 160 Q348 160 344 222 Q340 282 282 282" fill="none" stroke="${N}" stroke-width="26"/><path d="M286 160 Q348 160 344 222 Q340 282 282 282" fill="none" stroke="#fff" stroke-width="14"/>
    <rect x="92" y="110" width="200" height="226" rx="18" fill="#fff" ${S}/>
    <ellipse cx="192" cy="112" rx="98" ry="14" fill="#E6ECF8" ${s4}/>
    <rect x="104" y="150" width="176" height="150" rx="12" fill="#0E2354"/>` + controller(192, 198, 0.4, "#FFC20E") +
    `<text x="192" y="284" font-family="Arial Black,Arial" font-weight="900" font-size="28" fill="#fff" text-anchor="middle">SEU NOME</text>`,
  neon: () => `<defs><filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter></defs>
    <rect x="50" y="96" width="300" height="220" rx="22" fill="#14122A" ${S}/>
    <g filter="url(#glow)" opacity=".9"><text x="200" y="196" font-family="Arial Black,Arial" font-weight="900" font-size="58" fill="none" stroke="#FF4FD8" stroke-width="7" text-anchor="middle">GAME</text><text x="200" y="272" font-family="Arial Black,Arial" font-weight="900" font-size="58" fill="none" stroke="#3DE0FF" stroke-width="7" text-anchor="middle">ON</text></g>
    <text x="200" y="196" font-family="Arial Black,Arial" font-weight="900" font-size="58" fill="none" stroke="#FFE0F8" stroke-width="2.5" text-anchor="middle">GAME</text>
    <text x="200" y="272" font-family="Arial Black,Arial" font-weight="900" font-size="58" fill="none" stroke="#E0FAFF" stroke-width="2.5" text-anchor="middle">ON</text>
    <path d="M200 316 Q200 346 240 352" fill="none" stroke="${N}" stroke-width="5"/>`,
  placa: () => `<path d="M160 70 L200 40 L240 70" fill="none" stroke="#9AA6C2" stroke-width="5"/><circle cx="200" cy="40" r="7" fill="#9AA6C2"/>
    <rect x="60" y="76" width="280" height="250" rx="16" fill="#C98B5B" ${S}/>
    ${[110, 160, 210, 260].map((y) => `<path d="M64 ${y} Q200 ${y + 8} 336 ${y}" stroke="#A86E43" stroke-width="3" fill="none"/>`).join("")}
    <rect x="84" y="100" width="232" height="202" rx="10" fill="#0E2354" ${s4}/>` + controller(200, 160, 0.34, Y) +
    `<text x="200" y="244" font-family="Arial Black,Arial" font-weight="900" font-size="29" fill="#fff" text-anchor="middle">ZONA GAMER</text>
    <text x="200" y="278" font-family="Arial,Helvetica" font-weight="700" font-size="18" fill="${Y}" text-anchor="middle">entrada só para jogadores</text>`,
  almofada: () => controller(200, 210, 1.25, "#B07CF0") + `<g transform="translate(200 210) scale(1.25)"><path d="M-100 -26 Q-110 -50 -76 -52 L76 -52 Q110 -50 100 -26 L116 44 Q120 76 92 72 Q76 70 58 38 L-58 38 Q-76 70 -92 72 Q-120 76 -116 44 Z" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="6 6" opacity=".8"/></g>`,
  "suporte-headset": () => `<ellipse cx="200" cy="328" rx="96" ry="18" fill="#2B2B38" ${S}/><rect x="190" y="132" width="20" height="196" rx="8" fill="#3A3A4A" ${S}/>
    <path d="M150 132 Q200 100 250 132" fill="none" stroke="#2B2B38" stroke-width="18" stroke-linecap="round"/>
    <path d="M122 250 Q120 120 200 118 Q280 120 278 250" fill="none" stroke="${N}" stroke-width="16" stroke-linecap="round"/><path d="M122 250 Q120 120 200 118 Q280 120 278 250" fill="none" stroke="#1F3F8C" stroke-width="8" stroke-linecap="round"/>
    <rect x="96" y="226" width="54" height="86" rx="24" fill="#2B2B38" ${S}/><rect x="250" y="226" width="54" height="86" rx="24" fill="#2B2B38" ${S}/><rect x="104" y="240" width="9" height="58" rx="4" fill="#3DE0FF"/><rect x="287" y="240" width="9" height="58" rx="4" fill="#FF4FD8"/>`,
  "mousepad-rgb": () => `<defs><linearGradient id="rgb" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#FF4FD8"/><stop offset=".33" stop-color="#3DE0FF"/><stop offset=".66" stop-color="#7BD88F"/><stop offset="1" stop-color="${Y}"/></linearGradient><filter id="glow2"><feGaussianBlur stdDeviation="5"/></filter></defs>
    <g transform="rotate(-6 200 220)"><rect x="40" y="130" width="320" height="190" rx="22" fill="none" stroke="url(#rgb)" stroke-width="14" filter="url(#glow2)"/><rect x="40" y="130" width="320" height="190" rx="22" fill="#15172A" stroke="url(#rgb)" stroke-width="7"/></g>
    <path d="M232 164 Q232 120 266 120 Q300 120 300 164 L300 220 Q300 254 266 254 Q232 254 232 220 Z" fill="#2B2B38" ${S}/><line x1="266" y1="122" x2="266" y2="164" stroke="#3DE0FF" stroke-width="4"/>`,
  "kit-mini-gamer": () => `<path d="M286 70 L262 130" stroke="#FF6B6B" stroke-width="10" stroke-linecap="round"/><path d="M216 112 L300 112 L292 230 L224 230 Z" fill="#4DC9F6" ${S}/><rect x="208" y="98" width="100" height="20" rx="8" fill="#2B2B38" ${s4}/>` +
    controller(140, 168, 0.38, "#FF6B6B") + `<path d="M140 128 L140 96" stroke="#9AA6C2" stroke-width="4"/><circle cx="140" cy="88" r="10" fill="none" stroke="#9AA6C2" stroke-width="5"/>` + box(70, 210, 260, 120, "#B4A6F0") + bow(200, 215),
  "kit-squish-lovers": () => `<path d="M118 206 L118 128 Q104 98 136 86 Q176 64 216 86 Q248 98 234 128 L234 206 Z" fill="#E9A85A" ${S}/><path d="M130 206 L130 132 Q118 108 144 98 Q176 80 208 98 Q232 108 222 132 L222 206 Z" fill="#FFE7BD"/>` + face(176, 150, 0.6) +
    `<circle cx="276" cy="170" r="36" fill="#B07CF0" ${S}/><circle cx="296" cy="120" r="26" fill="#7BD88F" ${S}/>` + box(70, 210, 260, 120, "#F7A8D3") + bow(200, 215),

  // ── tendências (squish sensorial, STEM, jogos, colecionáveis) ──
  gel: () => [[140, 240, "#FF8FB8"], [262, 222, "#7FD6FF"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="76" fill="${c}" opacity=".92" ${S}/><circle cx="${x}" cy="${y}" r="58" fill="#fff" opacity=".18"/><ellipse cx="${x - 30}" cy="${y - 36}" rx="22" ry="12" fill="#fff" opacity=".75" transform="rotate(-30 ${x - 30} ${y - 36})"/><circle cx="${x + 32}" cy="${y + 30}" r="6" fill="#fff" opacity=".6"/>`).join("") + sparkle(320, 110) + sparkle(80, 120, 0.7),
  gelo: () => [[120, 250, "#BDEBFF"], [205, 205, "#D9F3FF"], [290, 255, "#BDEBFF"], [205, 300, "#E6F8FF"]].map(([x, y, c]) => `<rect x="${x - 48}" y="${y - 44}" width="96" height="88" rx="22" fill="${c}" opacity=".95" ${S}/><path d="M${x - 30} ${y - 30} L${x + 6} ${y - 30}" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`).join("") + face(205, 205, 0.55),
  goma: () => [[120, 250, "#FF6B6B"], [205, 230, "#7BD88F"], [290, 250, "#FFC20E"]].map(([x, y, c]) => `<g opacity=".93"><circle cx="${x - 26}" cy="${y - 62}" r="16" fill="${c}" ${s4}/><circle cx="${x + 26}" cy="${y - 62}" r="16" fill="${c}" ${s4}/><circle cx="${x}" cy="${y - 36}" r="38" fill="${c}" ${S}/><ellipse cx="${x}" cy="${y + 30}" rx="44" ry="50" fill="${c}" ${S}/><circle cx="${x - 40}" cy="${y + 10}" r="14" fill="${c}" ${s4}/><circle cx="${x + 40}" cy="${y + 10}" r="14" fill="${c}" ${s4}/></g><ellipse cx="${x - 14}" cy="${y - 50}" rx="10" ry="6" fill="#fff" opacity=".7"/>` + face(x, y - 36, 0.45)).join(""),
  transparentes: () => [[110, 170, "#FF8FB8"], [200, 150, "#7FD6FF"], [290, 170, "#B07CF0"], [110, 270, "#7BD88F"], [200, 250, "#FFC20E"], [290, 270, "#FF9F43"]].map(([x, y, c], i) => (i % 2 ? `<rect x="${x - 36}" y="${y - 34}" width="72" height="68" rx="18" fill="${c}" opacity=".55" ${S}/>` : `<circle cx="${x}" cy="${y}" r="38" fill="${c}" opacity=".55" ${S}/>`) + `<circle cx="${x - 6}" cy="${y + 4}" r="9" fill="#fff" opacity=".8"/><circle cx="${x + 12}" cy="${y - 8}" r="5" fill="#fff" opacity=".8"/><ellipse cx="${x - 14}" cy="${y - 18}" rx="10" ry="5" fill="#fff" opacity=".8"/>`).join(""),
  cupcake: () => `<path d="M120 220 L280 220 L258 334 Q256 342 248 342 L152 342 Q144 342 142 334 Z" fill="#7FD6FF" ${S}/>${[150, 180, 210, 240].map((x) => `<line x1="${x}" y1="224" x2="${x + 6}" y2="338" stroke="${N}" stroke-width="3" opacity=".4"/>`).join("")}
    <path d="M108 226 Q92 186 130 172 Q132 120 186 122 Q210 80 248 116 Q300 120 290 172 Q316 196 292 226 Z" fill="#FFB3D1" ${S}/><circle cx="200" cy="86" r="18" fill="#FF6B6B" ${S}/><path d="M200 70 Q212 52 226 56" fill="none" stroke="#3E8E41" stroke-width="5"/>` + face(200, 176, 0.8),
  mochila: () => `<rect x="110" y="96" width="180" height="240" rx="40" fill="#1F3F8C" ${S}/><path d="M160 96 Q160 60 200 60 Q240 60 240 96" fill="none" ${S}/><rect x="132" y="232" width="136" height="80" rx="18" fill="#16306E" ${S}/><line x1="142" y1="250" x2="258" y2="250" stroke="${Y}" stroke-width="4"/>` + controller(200, 170, 0.42, Y),
  quadros: () => [[-10, 70, 90, "#FF6B6B"], [0, 160, 70, "#4DC9F6"], [8, 250, 90, "#7BD88F"]].map(([r, x, y, c]) => `<g transform="rotate(${r} ${x + 40} ${y + 60})"><rect x="${x}" y="${y}" width="96" height="140" rx="6" fill="#2B2B38" ${S}/><rect x="${x + 10}" y="${y + 10}" width="76" height="120" fill="${c}"/>${controller(x + 48, y + 60, 0.22, "#fff")}<text x="${x + 48}" y="${y + 112}" font-family="Arial Black,Arial" font-weight="900" font-size="13" fill="#fff" text-anchor="middle">${["PLAY", "GAME", "WIN"][[70, 160, 250].indexOf(x)]}</text></g>`).join(""),
  agenda: () => `<rect x="110" y="70" width="190" height="260" rx="14" fill="#B07CF0" ${S}/>${[100, 130, 160, 190, 220, 250, 280, 310].map((y) => `<circle cx="110" cy="${y}" r="7" fill="#fff" ${s4}/>`).join("")}<rect x="140" y="110" width="130" height="90" rx="10" fill="#0E2354"/>` + controller(205, 150, 0.3, Y) + `<text x="205" y="250" font-family="Arial Black,Arial" font-weight="900" font-size="34" fill="#fff" text-anchor="middle">2027</text><text x="205" y="284" font-family="Arial,Helvetica" font-weight="700" font-size="16" fill="#fff" text-anchor="middle">PLANNER GAMER</text>`,
  "case": () => `<path d="M70 200 Q70 120 150 116 L250 116 Q330 120 330 200 Q330 290 250 296 L150 296 Q70 290 70 200 Z" fill="#2B2B38" ${S}/><path d="M80 206 L320 206" stroke="#FFC20E" stroke-width="5"/><rect x="186" y="190" width="28" height="30" rx="6" fill="#9AA6C2" ${s4}/><path d="M110 150 Q130 140 160 140" stroke="#fff" stroke-width="5" opacity=".3" fill="none"/>` + `<g opacity=".9">${controller(200, 250, 0.34, "#3A3A4A")}</g>`,
  robo: () => `<rect x="132" y="150" width="136" height="120" rx="18" fill="#C9D3EA" ${S}/><rect x="152" y="80" width="96" height="72" rx="16" fill="#C9D3EA" ${S}/><circle cx="182" cy="114" r="12" fill="#4DC9F6" ${s4}/><circle cx="218" cy="114" r="12" fill="#4DC9F6" ${s4}/><line x1="200" y1="80" x2="200" y2="56" ${S}/><circle cx="200" cy="50" r="8" fill="#FF6B6B" ${s4}/>
    <rect x="150" y="176" width="100" height="48" rx="6" fill="#1F3F8C" ${s4}/>${[0, 1, 2, 3].map((i) => `<line x1="${163 + i * 25}" y1="180" x2="${163 + i * 25}" y2="220" stroke="#4DC9F6" stroke-width="3"/>`).join("")}
    <rect x="96" y="160" width="36" height="22" rx="10" fill="#9AA6C2" ${s4}/><rect x="268" y="160" width="36" height="22" rx="10" fill="#9AA6C2" ${s4}/><circle cx="160" cy="300" r="26" fill="#2B2B38" ${S}/><circle cx="240" cy="300" r="26" fill="#2B2B38" ${S}/><circle cx="160" cy="300" r="8" fill="${Y}"/><circle cx="240" cy="300" r="8" fill="${Y}"/>` + sparkle(320, 100),
  dino: () => `<ellipse cx="200" cy="270" rx="150" ry="60" fill="#C98B5B" ${S}/><ellipse cx="200" cy="262" rx="118" ry="40" fill="#E9C48F"/>
    <path d="M120 262 Q150 236 180 258 Q210 230 240 256 Q262 236 286 256" fill="none" stroke="#F4F7FC" stroke-width="10" stroke-linecap="round"/><circle cx="110" cy="256" r="12" fill="#F4F7FC" ${s4}/>
    <path d="M150 120 L190 100 L196 150 L150 156 Z" fill="${Y}" ${S}/><rect x="186" y="150" width="12" height="70" rx="5" fill="#8B5A2B" ${s4}/><path d="M250 110 Q290 90 300 130 L290 210" fill="none" stroke="#9AA6C2" stroke-width="10" stroke-linecap="round"/><path d="M276 196 L306 196 L300 226 L282 226 Z" fill="#9AA6C2" ${s4}/>`,
  magneticos: () => [[90, 230, "#FF6B6B", 0], [170, 230, "#FFC20E", 0], [250, 230, "#4DC9F6", 0], [130, 160, "#7BD88F", 1], [210, 160, "#B07CF0", 1], [170, 96, "#FF9F43", 2]].map(([x, y, c, t]) => t === 0 ? `<rect x="${x}" y="${y}" width="76" height="76" fill="${c}" opacity=".85" ${S}/><rect x="${x + 14}" y="${y + 14}" width="48" height="48" fill="none" stroke="#fff" stroke-width="5" opacity=".7"/>` : `<path d="M${x} ${y + 66} L${x + 38} ${y} L${x + 76} ${y + 66} Z" fill="${c}" opacity=".85" ${S}/>`).join(""),
  adivinha: () => `<rect x="60" y="120" width="280" height="190" rx="16" fill="#FF6B6B" ${S}/><rect x="60" y="250" width="280" height="60" rx="12" fill="#E04848" ${S}/>` + [0, 1, 2, 3].flatMap((i) => [0, 1].map((j) => { const x = 82 + i * 64, y = 138 + j * 54; return `<rect x="${x}" y="${y}" width="50" height="44" rx="6" fill="#fff" ${s4}/><circle cx="${x + 25}" cy="${y + 18}" r="9" fill="${["#F2C29B", "#C98B5B", "#FFD7A8", "#E0A878"][(i + j) % 4]}"/><path d="M${x + 12} ${y + 40} Q${x + 25} ${y + 26} ${x + 38} ${y + 40}" fill="${["#4DC9F6", Y, "#7BD88F", "#B07CF0"][(i + j * 2) % 4]}"/>`; })).join("") + `<text x="200" y="292" font-family="Arial Black,Arial" font-weight="900" font-size="26" fill="#fff" text-anchor="middle">QUEM SOU EU?</text>`,
  mimica: () => `<rect x="70" y="110" width="200" height="140" rx="12" fill="#fff" ${S}/><path d="M100 210 Q130 150 160 200 Q190 240 220 160" fill="none" stroke="#4DC9F6" stroke-width="7" stroke-linecap="round"/><path d="M230 240 L290 120" stroke="${Y}" stroke-width="14" stroke-linecap="round"/><path d="M230 240 L290 120" stroke="${N}" stroke-width="3" opacity=".5"/>
    <g transform="rotate(10 280 270)"><rect x="220" y="210" width="110" height="80" rx="10" fill="#B07CF0" ${S}/><text x="275" y="262" font-family="Arial Black,Arial" font-weight="900" font-size="30" fill="#fff" text-anchor="middle">?!</text></g><rect x="90" y="270" width="70" height="60" rx="10" fill="${Y}" ${S}/><circle cx="125" cy="300" r="7" fill="${N}"/>`,
  massinha: () => [[120, "#FF8FB8"], [200, "#7FD6FF"], [280, "#FFC20E"]].map(([x, c]) => `<rect x="${x - 34}" y="250" width="68" height="76" rx="10" fill="${c}" ${S}/><rect x="${x - 38}" y="238" width="76" height="22" rx="8" fill="#fff" ${s4}/>`).join("") +
    `<path d="M150 210 L250 210 L216 120 L184 120 Z" fill="#E9A85A" ${S}/><path d="M168 166 L236 166" stroke="#C98B5B" stroke-width="4"/><circle cx="200" cy="108" r="34" fill="#FF8FB8" ${S}/><circle cx="200" cy="72" r="26" fill="#7FD6FF" ${S}/><circle cx="200" cy="44" r="10" fill="#FF6B6B" ${s4}/>`,
  fichario: () => `<rect x="80" y="70" width="240" height="270" rx="16" fill="#2B2B38" ${S}/><rect x="80" y="70" width="34" height="270" rx="10" fill="#3A3A4A" ${s4}/>` + [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => { const x = 128 + i * 62, y = 92 + j * 80; return `<rect x="${x}" y="${y}" width="54" height="72" rx="6" fill="${["#FF6B6B", "#4DC9F6", "#7BD88F", "#FFC20E", "#B07CF0", "#FF9F43"][(i + j * 3) % 6]}" ${s4}/><rect x="${x + 7}" y="${y + 8}" width="40" height="30" rx="3" fill="#fff" opacity=".85"/><path d="M${x + 27} ${y + 46} l4 8 l9 1 l-7 6 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -6 l9 -1 z" fill="#fff" opacity=".9"/>`; })).join(""),
  kicktrainer: () => `<path d="M150 110 Q120 170 160 210 Q200 250 210 300" fill="none" stroke="#FF6B6B" stroke-width="7" stroke-dasharray="2 0"/><rect x="120" y="88" width="70" height="30" rx="12" fill="#2B2B38" ${S}/>` + ball(215, 300, 50) + `<path d="M260 160 Q300 150 310 180 L300 230 Q290 250 260 240 L240 200 Z" fill="#4DC9F6" ${S}/>` + sparkle(320, 110),
  piao: () => `<ellipse cx="200" cy="290" rx="160" ry="54" fill="#1F3F8C" ${S}/><ellipse cx="200" cy="282" rx="128" ry="38" fill="#16306E"/>` + [[150, 220, "#FF6B6B"], [255, 225, "#4DC9F6"]].map(([x, y, c]) => `<path d="M${x - 50} ${y - 10} L${x + 50} ${y - 10} L${x + 10} ${y + 44} L${x - 10} ${y + 44} Z" fill="#C9D3EA" ${S}/><ellipse cx="${x}" cy="${y - 14}" rx="54" ry="20" fill="${c}" ${S}/><circle cx="${x}" cy="${y - 16}" r="10" fill="${Y}" ${s4}/><path d="M${x - 70} ${y - 30} Q${x} ${y - 70} ${x + 70} ${y - 30}" fill="none" stroke="${c}" stroke-width="4" opacity=".5"/>`).join("") + sparkle(200, 150, 0.9),
  "luvas-boxe": () => [[140, 210, "#FF6B6B", -12], [262, 214, "#4DC9F6", 12]].map(([x, y, c, r]) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 56} ${y + 10} Q${x - 66} ${y - 76} ${x} ${y - 80} Q${x + 60} ${y - 80} ${x + 56} ${y - 10} Q${x + 52} ${y + 40} ${x} ${y + 44} L${x - 40} ${y + 44} Z" fill="${c}" ${S}/><path d="M${x - 56} ${y - 4} Q${x - 82} ${y - 20} ${x - 70} ${y - 50} Q${x - 52} ${y - 60} ${x - 42} ${y - 30}" fill="${c}" ${S}/><rect x="${x - 44}" y="${y + 40}" width="88" height="46" rx="10" fill="#fff" ${S}/><path d="M${x - 30} ${y - 54} Q${x} ${y - 66} ${x + 30} ${y - 54}" stroke="#fff" stroke-width="6" opacity=".5" fill="none"/></g>`).join(""),
  "kit-sensorial": () => `<circle cx="130" cy="160" r="48" fill="#FF8FB8" opacity=".92" ${S}/><ellipse cx="114" cy="138" rx="14" ry="8" fill="#fff" opacity=".7"/><rect x="186" y="118" width="74" height="70" rx="18" fill="#BDEBFF" ${S}/><ellipse cx="290" cy="160" rx="34" ry="40" fill="#7BD88F" opacity=".92" ${S}/>` + box(70, 210, 260, 120, "#7FD6FF") + bow(200, 215),
  // ── squishes de entrada e Natal (v5) ──
  malte: () => `<defs><radialGradient id="mlt" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#FFE3F0"/><stop offset=".5" stop-color="#FF9CC6"/><stop offset="1" stop-color="#7FC8FF"/></radialGradient></defs>
    <circle cx="200" cy="215" r="118" fill="url(#mlt)" opacity=".92" ${S}/><circle cx="200" cy="215" r="96" fill="#fff" opacity=".14"/>
    <ellipse cx="150" cy="160" rx="38" ry="20" fill="#fff" opacity=".8" transform="rotate(-32 150 160)"/><circle cx="252" cy="270" r="10" fill="#fff" opacity=".6"/><circle cx="232" cy="292" r="5" fill="#fff" opacity=".6"/>` + sparkle(330, 110) + sparkle(78, 300, 0.7),
  mochi5: () => [[110, 160, "#FFB3D1", "cat"], [205, 140, "#BDEBFF", "bear"], [300, 160, "#FFE07A", "chick"], [150, 262, "#C9F2D0", "bear"], [258, 262, "#E3D4FF", "cat"]].map(([x, y, c, k]) =>
    (k === "cat" ? `<path d="M${x - 36} ${y - 22} L${x - 30} ${y - 54} L${x - 10} ${y - 34} Z M${x + 36} ${y - 22} L${x + 30} ${y - 54} L${x + 10} ${y - 34} Z" fill="${c}" ${s4}/>` : k === "bear" ? `<circle cx="${x - 30}" cy="${y - 34}" r="13" fill="${c}" ${s4}/><circle cx="${x + 30}" cy="${y - 34}" r="13" fill="${c}" ${s4}/>` : `<path d="M${x - 6} ${y - 46} q6 -14 12 0" fill="none" ${s4}/>`) +
    `<ellipse cx="${x}" cy="${y}" rx="48" ry="42" fill="${c}" ${S}/><ellipse cx="${x - 18}" cy="${y - 20}" rx="12" ry="7" fill="#fff" opacity=".7"/>` + face(x, y + 2, 0.42)).join(""),
  "dumpling-natal": () => `<defs><radialGradient id="dn" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".9"/><stop offset="1" stop-color="#FFD6DE" stop-opacity=".75"/></radialGradient></defs>
    <path d="M128 112 L112 70 M112 86 L94 76 M120 98 L102 98" stroke="#C98B5B" stroke-width="9" stroke-linecap="round"/><path d="M272 112 L288 70 M288 86 L306 76 M280 98 L298 98" stroke="#C98B5B" stroke-width="9" stroke-linecap="round"/>
    <path d="M80 250 Q76 120 200 112 Q324 120 320 250 Q316 312 200 314 Q84 312 80 250 Z" fill="url(#dn)" ${S}/>
    ${Array.from({ length: 90 }, (_, i) => { const a = i * 2.39996, r = 10 + ((i * 53) % 100); const x = 200 + Math.cos(a) * r * 1.12, y = 214 + Math.sin(a) * r * 0.82; if (Math.abs(x - 200) < 58 && Math.abs(y - 228) < 26) return ""; if ((x - 200) ** 2 / 118 ** 2 + (y - 214) ** 2 / 96 ** 2 > 1) return ""; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${2.5 + (i % 3) * 1.5}" fill="${["#E5383B", "#FFC20E", "#3FA34D", "#C0C6D8"][i % 4]}" opacity=".9"/>`; }).join("")}
    <ellipse cx="146" cy="160" rx="30" ry="14" fill="#fff" opacity=".85" transform="rotate(-25 146 160)"/>` + face(200, 222, 0.9) +
    `<path d="M70 262 Q74 340 200 344 Q326 340 330 262 Z" fill="#E5383B" ${S}/><path d="M92 284 Q200 300 308 284" stroke="#fff" stroke-width="5" opacity=".5" fill="none"/>` + sparkle(330, 100) + sparkle(70, 130, 0.7),
};

// ── Fotos de estúdio ─────────────────────────────────────────
// site: fundo colorido de estúdio + marca + selo "imagem ilustrativa"
// ml:   fundo branco, sem textos (exigência do Mercado Livre para a foto principal)
const mlDir = path.join(root, "marketing/fotos-mercado-livre");
fs.mkdirSync(mlDir, { recursive: true });

const scene = (p, mode) => {
  const [c1, c2] = BG[p.category];
  const art = ART[p.art];
  if (!art) throw new Error(`Sem arte para ${p.art}`);
  const site = mode === "site";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="1000" height="1000" role="img" aria-label="${p.name.replace(/"/g, "&quot;")}">
  <defs>
    <linearGradient id="sweep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${site ? c1 : "#FFFFFF"}"/><stop offset=".72" stop-color="${site ? c1 : "#FFFFFF"}"/><stop offset="1" stop-color="${site ? c2 : "#F3F5F9"}" stop-opacity="${site ? ".55" : "1"}"/></linearGradient>
    <radialGradient id="light" cx="50%" cy="40%" r="55%"><stop offset="0" stop-color="#FFFFFF" stop-opacity="${site ? ".95" : "0"}"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="lift" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="7" stdDeviation="7" flood-color="#0E2354" flood-opacity=".22"/></filter>
  </defs>
  <rect width="400" height="400" fill="url(#sweep)"/>
  <circle cx="200" cy="175" r="190" fill="url(#light)"/>
  ${site ? `<circle cx="40" cy="60" r="70" fill="${c2}" opacity=".35"/><circle cx="370" cy="330" r="90" fill="${c2}" opacity=".3"/>` : ""}
  <ellipse cx="200" cy="344" rx="132" ry="15" fill="#0E2354" opacity=".22" filter="url(#soft)"/>
  <g filter="url(#lift)" transform="translate(200 210) scale(0.92) translate(-200 -210)">${art()}</g>
  ${site ? `<g transform="translate(16 16)"><rect width="136" height="28" rx="14" fill="#0E2354"/><path d="M14 19 L16 9 L21 14 L25 7 L29 14 L34 9 L36 19 Z" fill="#FFC20E"/><text x="44" y="19" font-family="Arial Black,Arial" font-weight="900" font-size="11" fill="#FFFFFF">Lojão do Davi</text></g>
  <g transform="translate(200 372)"><rect x="-74" y="-13" width="148" height="26" rx="13" fill="#0E2354" opacity=".88"/><text x="0" y="4.5" font-family="Arial Black,Arial" font-weight="900" font-size="11.5" letter-spacing=".6" fill="#FFFFFF" text-anchor="middle">FOTO ILUSTRATIVA</text></g>` : ""}
</svg>`;
};

let count = 0;
for (const p of catalog.products) {
  if (p.art.startsWith("foto:")) continue; // foto real tratada por scripts/treat-photos.py
  fs.writeFileSync(path.join(outDir, `${p.slug}.svg`), scene(p, "site"));
  fs.writeFileSync(path.join(mlDir, `${p.slug}.svg`), scene(p, "ml"));
  count++;
}
console.log(`${count} fotos geradas (site + Mercado Livre)`);

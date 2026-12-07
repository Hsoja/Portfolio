(() => {
'use strict';
/* Lienzo 256x144; la escena original (192x108) vive desplazada (OX,OY) y se amplía a los lados. */
const W = 256, H = 144, OX = 32, OY = 18;
if (window.top !== window.self) { document.documentElement.classList.add('is-framed'); }
const cv = document.getElementById('scene');
const btn = document.getElementById('toggle');
let ctx = cv.getContext('2d');
const octxCanvas = document.createElement('canvas');
const sctxCanvas = document.createElement('canvas');
const rimCanvas = document.createElement('canvas');
let S = 4; /* píxeles de pantalla por píxel lógico (siempre par y entero: bordes nítidos y medios píxeles exactos) */
function setupSize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const cssW = cv.clientWidth || 768;
  let n = Math.ceil(cssW * dpr / W);
  n = Math.max(2, Math.min(6, n + (n % 2)));
  return n;
}
function applySize(n) {
  S = n;
  cv.width = W * S; cv.height = H * S;
  ctx.imageSmoothingEnabled = false;
  for (const c of [octxCanvas, sctxCanvas, rimCanvas]) { c.width = W * S; c.height = H * S; c.getContext('2d').imageSmoothingEnabled = false; }
}

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let paused = reduceMotion;

const PINK = '#ff4fd8', CYAN = '#3ee8ff', YEL = '#ffd23f', GREEN = '#3dff8a';
const hh = n => (Math.imul(n | 0, 2654435761) >>> 0) % 100;
const RGB = [PINK, '#b06bff', CYAN, GREEN, YEL, '#ff8a2b'];

function R(x, y, w, h, c, a) {
  if (a !== undefined) ctx.globalAlpha = a;
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
  if (a !== undefined) ctx.globalAlpha = 1;
}
/* medio píxel lógico: rectángulo con coordenadas múltiplos de 0.5 */
function R2(x, y, w, h, c, a) {
  if (a !== undefined) ctx.globalAlpha = a;
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, w, h);
  if (a !== undefined) ctx.globalAlpha = 1;
}
const OL = '#050816';
const FX0 = { outline: null, shade: false };
const shadeCache = {};
function shadeHex(hex, f) {
  const k = hex + f;
  if (shadeCache[k]) return shadeCache[k];
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const tg = f > 0 ? 255 : 0, a = Math.abs(f);
  r = Math.round(r + (tg - r) * a); g = Math.round(g + (tg - g) * a); b = Math.round(b + (tg - b) * a);
  return (shadeCache[k] = '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1));
}
function bmp(rows, x, y, pal, rowOff, opt) {
  const o = opt || { outline: 'auto', shade: true };
  const filled = (r, c) => {
    const row = rows[r];
    if (!row) return false;
    const ch = row[c];
    return ch !== undefined && ch !== '.' && !!pal[ch];
  };
  const offAt = r => rowOff ? rowOff(Math.max(0, Math.min(rows.length - 1, r))) : 0;
  let maxLen = 0;
  for (const row of rows) if (row.length > maxLen) maxLen = row.length;
  if (o.outline) {
    for (let r = -1; r <= rows.length; r++) {
      for (let c = -1; c <= maxLen; c++) {
        if (filled(r, c)) continue;
        const nb = filled(r - 1, c) ? rows[r - 1][c] : filled(r + 1, c) ? rows[r + 1][c] : filled(r, c - 1) ? rows[r][c - 1] : filled(r, c + 1) ? rows[r][c + 1] : null;
        if (nb) {
          let oc2 = o.outline;
          if (oc2 === 'auto') { const base = pal[nb]; oc2 = (base && base[0] === '#') ? shadeHex(base, -0.72) : OL; }
          const px = x + c + offAt(r), py = y + r;
          if (filled(r - 1, c)) R2(px, py, 1, 0.5, oc2);
          if (filled(r + 1, c)) R2(px, py + 0.5, 1, 0.5, oc2);
          if (filled(r, c - 1)) R2(px, py, 0.5, 1, oc2);
          if (filled(r, c + 1)) R2(px + 0.5, py, 0.5, 1, oc2);
        }
      }
    }
  }
  for (let r = 0; r < rows.length; r++) {
    const off = rowOff ? rowOff(r) : 0;
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      let col = pal[ch];
      if (!col) continue;
      if (o.shade && col[0] === '#') {
        if (!filled(r - 1, c)) col = shadeHex(col, 0.24);
        else if (!filled(r + 1, c)) col = shadeHex(col, -0.3);
        else if (!filled(r, c - 1)) col = shadeHex(col, 0.12);
        else if (!filled(r, c + 1)) col = shadeHex(col, -0.16);
      }
      R(x + c + off, y + r, 1, 1, col);
    }
  }
}
function line(x0, y0, x1, y1, c, a) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
  for (let i = 0; i <= n; i++) R(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 1, 1, c, a);
}

/* ---------- sprites (diseños originales) ---------- */
const SLIME_A = ['....gggg....','..gggggggg..','.gggggggggg.','.ggkgggggkg.','.gggggggggg.','gggggkkggggg','GGGGGGGGGGGG','..GGGGGGGG..'];
const SLIME_B = ['............','............','...gggggg...','.gggggggggg.','ggkgggggkggg','gggggkkggggg','GGGGGGGGGGGG','GGGGGGGGGGGG'];
const SLIME_P = { g: '#5fe08a', G: '#2fa860', k: '#0a1a12', w: '#ffffff' };

const GHOST = ['...wwww...','..wwwwww..','.wwwwwwww.','.wwkwwkww.','.wwwwwwww.','.wwwkkwww.','.wwwwwwww.','.wwwwwwww.','.wwwwwwww.','.ww.ww.ww.','..w.ww.w..'];
const GHOST_SCARE_ROW = '.wkkwwkkw.';

const CACTUS = ['...ff...','...gg...','g..gg..g','g..gg..g','gg.gg.gg','.gggggg.','...gg...','...gg...','...gg...','..pppp..','..pppp..','...pp...'];
const CACTUS_P = { g: '#3fbf6b', p: '#b5523b' };

const DOG = ['..dddddddd..','DDddddddddDD','DDdkddddkdDD','DDddwwwwddDD','.dddwnnwddd.','..dwwppwwd..','..dddddddd..','..dddddddd..','..ddw..wdd..','..dww..wwd..'];
const DOG_P = { d: '#d9a05b', D: '#8a5a2b', k: '#1a1208', w: '#fff3e0', n: '#2a1a10' };
const SLEEPDOG = ['....dddddd...','..dddddddddd.','DDdkddddddddd','DDwwdddddddd.','.wnwddwddwdd.'];

const FUZZ = ['y.........y','.o.......o.','..ooooooo..','.ooooooooo.','oeeoeeoeeoo','okeokeokeoo','ooooooooooo','oooookkkooo','.oo.ooo.oo.'];
const FUZZ_P = { o: '#ff8a3c', e: '#ffffff', k: '#2a1208', y: '#ffd23f' };
const JELLY = ['..w...w..','..k...k..','..s...s..','..ccccc..','.ccccccc.','ccyccccyc','cccccyccc','c.c.c.c.c'];
const JELLY_P = { w: '#ffffff', k: '#0a1a2a', s: '#2fb0c8', c: '#4de0f0', y: '#ffe36e' };
const DANGLER = ['..pppp..','.pppppp.','pwwppwwp','pwkppwkp','pppppppp','.pppppp.','a.pppp.a','a..pp..a'];
const DANGLER_P = { p: '#9b5cf0', w: '#ffffff', k: '#1a0a2a', a: '#7a3cd0' };
const ROBOT = ['....rr....','....ss....','.ssssssss.','.sbbssbbs.','.sbbssbbs.','.ssssssss.','..ssssss..','.ssssssss.','.s.ssss.s.','.s.ssss.s.','...ssss...','..ss..ss..'];

const DRAGON = ['yg......gy','.gggggggg.','.gwkggkwg.','.gggggggg.','..gggggg..','.GggbbggG.','GGgbbbbgGG','.GgbbbbgG.','..gg..gg..','..yy..yy..'];
const DRAGON_P = { g: '#59d46a', G: '#2f8f45', b: '#d8f59a', y: YEL, k: '#10200f', w: '#ffffff' };
const ASTRO = ['..wwww..','.wwwwww.','.wbbbbw.','.wbbbbw.','.wbbbbw.','..wwww..','.wwrrww.','w.wwww.w','..wwww..','..w..w..','.gg..gg.'];
const KNIGHT = ['...rr...','..ssss..','.ssssss.','.sddddSl','.ssssssl','bbssssgl','bbssss..','.ss..ss.','.ss..ss.'];
const KNIGHT_P = { r: '#ff5a7a', s: '#aab4d4', S: '#7f8aaa', d: '#161d3a', b: '#3e63d9', g: YEL, l: '#e8f0ff' };
const TROPHY = ['yyyyyy','yyyyyy','.yyyy.','..yy..','..yy..','.yyyy.'];

const ROCKET = ['...r...','..www..','..www..','.wwbww.','.wwwww.','.wwwww.','.wwwww.','rwwwwwr','rrwwwrr'];
const ROCKET_P = { w: '#e8eeff', r: '#ff5a7a', b: CYAN };
const POTION = ['..gggg..','...gg...','...gg...','..gppg..','.gppppg.','.gppppg.','.gppppg.','..gggg..'];
const POTION_P = { g: '#9fd0ff', p: PINK };
const LEAVES = ['g..gg..g','gg.gg.gg','.gggggg.','..gggg..','...gg...','...gg...'];
const POT = ['pppppppp','pppppppp','.pppppp.','.pppppp.','..pppp..','..pppp..'];
const HEART = ['.r.r.','rrrrr','rrrrr','.rrr.','..r..'];
const ZZZ = ['zzz','.z.','zzz'];

/* cabeza vista de espaldas: pelo, diadema con audífonos, cuello y capucha */
const HEAD = ['..hhLLLLhh..','.bbbbbbbbbb.','bhhhHhhHhhhb','cchhHhhHhhcc','cchhHhhHhhcc','cchhHhhHhhcc','.chhHhhHhhc.','.hhhHhhHhhh.','hhhhHhhHhhhh','hhhhHhhHhhhh','.hhhHhhHhhh.','.hhhHhhHhhh.','..hhHhhHhh..','..h.hhHh.h..'];

/* ---------- precomputados ---------- */
let seed = 7;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

const WIN = { cx: 158, cy: 28, r: 18 };
const stars = [];
for (let i = 0; i < 18; i++) {
  const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * (WIN.r - 2);
  stars.push([Math.round(WIN.cx + Math.cos(a) * d), Math.round(WIN.cy + Math.sin(a) * d), rnd() * 6]);
}
const ring = [];
for (let dy = -WIN.r - 2; dy <= WIN.r + 2; dy++) {
  for (let dx = -WIN.r - 2; dx <= WIN.r + 2; dx++) {
    const d2 = dx * dx + dy * dy;
    if (d2 >= WIN.r * WIN.r && d2 <= (WIN.r + 2) * (WIN.r + 2)) ring.push([WIN.cx + dx, WIN.cy + dy]);
  }
}
const moon = [];
for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
  const inA = dx * dx + dy * dy <= 16;
  const inB = (dx - 2) * (dx - 2) + (dy + 1) * (dy + 1) <= 12;
  if (inA && !inB) moon.push([149 + dx, 20 + dy]);
}
const neonPts = [];
for (let k = 0; k <= 8; k++) { neonPts.push([16 + k, 22 - k, 0], [16 + k, 22 + k, 0]); }
for (let j = 0; j <= 18; j++) { neonPts.push([Math.round(44 - j * 0.5), 13 + j, 1]); }
for (let k = 0; k <= 8; k++) { neonPts.push([60 - k, 22 - k, 2], [60 - k, 22 + k, 2]); }
const dust = [];
for (let i = 0; i < 18; i++) dust.push([rnd(), rnd(), rnd() * 6.28, 0.6 + rnd()]);
const clockRing = [];
for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
  const d2 = dx * dx + dy * dy;
  if (d2 <= 49 && d2 >= 30) clockRing.push([dx, dy]);
}
const radarRing = [];
for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
  const d2 = dx * dx + dy * dy;
  if (d2 <= 64 && d2 >= 50) radarRing.push([dx, dy]);
}

/* ---------- estado de interacción ---------- */
let animT = 1;
const react = { fuzz: -99, jelly: -99, dangler: -99, slime: -99, dog: -99, robot: -99, ghost: -99, dragon: -99, knight: -99, sleeper: -99 };
const hit = {
  slime: { x: 112, y: 30, w: 16, h: 12 },
  dog: { x: 94, y: 28, w: 18, h: 14 },
  robot: { x: 74, y: 28, w: 14, h: 14 },
  ghost: { x: 120, y: 56, w: 14, h: 14 },
  dragon: { x: 190, y: 47, w: 14, h: 14 },
  knight: { x: 211, y: 49, w: 12, h: 12 },
  sleeper: { x: -31, y: 108, w: 30, h: 14 },
  fuzz: { x: -28, y: 75, w: 13, h: 12 },
  jelly: { x: 110, y: 102, w: 13, h: 11 },
  dangler: { x: 80, y: 0, w: 12, h: 14 }
};

/* ---------- escena ---------- */
function drawWall(t) {
  R(-OX, -OY, W, H, '#0a1128');
  R(-OX, -OY, W, 58, '#0c1634', 0.6);
  const brick = '#0f1b3d';
  [[78,4,10,3],[90,4,8,3],[84,9,12,3],[100,9,9,3],[112,4,10,3],[124,9,8,3],[70,9,10,3],[-31,30,8,3],[-20,35,10,3],[3,52,8,3],[2,58,10,3],[184,50,6,3],[186,66,8,3],[-30,70,8,3]].forEach(b => R(b[0], b[1], b[2], b[3], brick));
  ctx.save();
  ctx.globalAlpha = 0.05 + 0.015 * Math.sin(t * 1.2);
  ctx.fillStyle = '#9fd0ff';
  ctx.beginPath();
  ctx.moveTo(140, 38); ctx.lineTo(178, 34); ctx.lineTo(128, 100); ctx.lineTo(56, 100);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawLights(t) {
  for (let x = -OX; x < W - OX; x++) {
    const y = -12 + Math.round(5 * Math.sin(((x + OX) % 64) / 64 * Math.PI));
    R(x, y, 1, 1, '#1d2d66');
  }
  for (let i = 0, x = -OX + 4; x < W - OX; x += 8, i++) {
    const y = -12 + Math.round(5 * Math.sin(((x + OX) % 64) / 64 * Math.PI));
    const on = (Math.floor(t * 2) + i) % 3 !== 0;
    const c = RGB[i % RGB.length];
    R(x - 1, y, 3, 3, c, on ? 0.2 : 0.05);
    R(x, y + 1, 1, 2, on ? c : '#2a3a7a');
  }
}

function drawWindow(t) {
  const { cx, cy, r } = WIN;
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy + 0.5));
    const k = (dy + r) / (2 * r);
    R(cx - half, cy + dy, half * 2, 1, k < 0.33 ? '#0b1a45' : k < 0.66 ? '#13296b' : '#1d3d8c');
  }
  ctx.save();
  ctx.beginPath(); ctx.arc(cx + 0.5, cy + 0.5, r, 0, Math.PI * 2); ctx.clip();
  stars.forEach(s => {
    const on = Math.floor(t * 3 + s[2]) % 3 !== 0;
    R(s[0], s[1], 1, 1, on ? '#ffffff' : '#5f7fd0');
  });
  moon.forEach(p => R(p[0], p[1], 1, 1, '#fff6c9'));
  const cxl = 134 + ((t * 2.5) % 56);
  bmp(['..cccc..cc..', 'cccccccccccc', '.cccccccccc.'], cxl, 32, { c: '#2a4f9a' }, undefined, FX0);
  const ph = t % 7;
  if (ph < 0.8) {
    const q = ph / 0.8, sx = cx + 16 - q * 36, sy = cy - 14 + q * 22;
    R(sx, sy, 2, 1, '#ffffff');
    R(sx + 2, sy - 1, 2, 1, '#bcd4ff', 0.7);
    R(sx + 4, sy - 2, 2, 1, '#bcd4ff', 0.4);
  }
  ctx.restore();
  ring.forEach(p => R(p[0], p[1], 1, 1, '#2a4f9a'));
  R(cx - 1, cy - r, 2, 2 * r + 1, '#2a4f9a');
  R(cx - r, cy - 1, 2 * r + 1, 2, '#2a4f9a');
}

const GLYPH = {
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  J: ['00111','00010','00010','00010','00010','10010','01100'],
  A: ['01110','10001','10001','11111','10001','10001','10001']
};
const NEON_TEXT = 'HSOJA';
function drawNeon(t) {
  R(10, 8, 56, 28, '#0a0f2a');
  R(10, 8, 56, 1, '#1d2d66'); R(10, 35, 56, 1, '#1d2d66'); R(10, 8, 1, 28, '#1d2d66'); R(65, 8, 1, 28, '#1d2d66');
  R(20, -6, 1, 14, '#1d2d66'); R(56, -6, 1, 14, '#1d2d66');
  /* pantalla publicitaria: las letras entran, brillan y salen (ciclo de 9 s) */
  ctx.save();
  ctx.beginPath(); ctx.rect(11, 9, 54, 26); ctx.clip();
  for (let y = 10; y < 35; y += 2) R(11, y, 54, 1, '#0d1438', 0.6);
  const T = t % 9, c = 1.5, step = 5 * c + 1.5, x0 = 38 - (NEON_TEXT.length * step - 1.5) / 2, y0 = 14;
  const flick = 0.92 + 0.08 * Math.sin(t * 9);
  for (let i = 0; i < NEON_TEXT.length; i++) {
    const tin = Math.min(1, Math.max(0, (T - i * 0.18) / 0.7));
    const tout = Math.min(1, Math.max(0, (T - 6.6 - i * 0.14) / 0.7));
    const inE = 1 - Math.pow(1 - tin, 3), outE = tout * tout;
    if (tin <= 0 || tout >= 1) continue;
    const gx = x0 + i * step + (1 - inE) * 60 - outE * 70;
    const gy = y0 + Math.sin(t * 2 + i) * 0.5;
    const col = i % 2 ? CYAN : PINK, hi = i % 2 ? '#a8f8ff' : '#ffb0f0';
    const g = GLYPH[NEON_TEXT[i]];
    for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (g[r][q] === '1') {
      R2(gx + q * c - 1, gy + r * c - 1, c + 2, c + 2, col, 0.1 * flick);
    }
    for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (g[r][q] === '1') {
      R2(gx + q * c, gy + r * c, c, c, col, flick);
      R2(gx + q * c, gy + r * c, c, 0.5, hi);
    }
  }
  /* destello que barre las letras cuando están quietas */
  if (T > 2 && T < 6) {
    const sx = 5 + ((T - 2) / 4) * 70;
    for (let k = 0; k < 4; k++) R2(sx + k * 0.5, 13, 0.5, 11, '#ffffff', 0.18 - k * 0.04);
  }
  /* subrayado que se dibuja */
  const ul = Math.min(1, Math.max(0, (T - 1.4) / 0.9)) * (T > 6.4 ? 1 - Math.min(1, (T - 6.4) / 0.5) : 1);
  R2(38 - 14 * ul, 27, 28 * ul, 0.5, CYAN, 0.9);
  R2(38 - 14 * ul, 26.5, 28 * ul, 0.5, CYAN, 0.2);
  ctx.restore();
}

function drawClock() {
  const cx = 100, cy = 20;
  R(cx - 7, cy - 7, 15, 15, '#0f1b3d', 0.0);
  clockRing.forEach(p => R(cx + p[0], cy + p[1], 1, 1, '#2a4f9a'));
  for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) if (dx * dx + dy * dy <= 26) R(cx + dx, cy + dy, 1, 1, '#0d1330');
  R(cx - 1, cy - 6, 2, 1, '#9fd0ff'); R(cx - 1, cy + 5, 2, 1, '#9fd0ff'); R(cx - 6, cy - 1, 1, 2, '#9fd0ff'); R(cx + 5, cy - 1, 1, 2, '#9fd0ff');
  const d = new Date();
  const s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
  const ang = v => v * Math.PI * 2 - Math.PI / 2;
  line(cx, cy, cx + Math.cos(ang(h / 12)) * 3, cy + Math.sin(ang(h / 12)) * 3, '#ffffff');
  line(cx, cy, cx + Math.cos(ang(m / 60)) * 5, cy + Math.sin(ang(m / 60)) * 5, '#cfd6ff');
  line(cx, cy, cx + Math.cos(ang(s / 60)) * 5, cy + Math.sin(ang(s / 60)) * 5, PINK);
  R(cx, cy, 1, 1, YEL);
}

function drawRocket(t) {
  const sw = Math.sin(t * 1.3);
  R(132, -6, 1, 12, '#1d2d66');
  bmp(ROCKET, 129, 6, ROCKET_P, r => Math.round(sw * (r / 8) * 1.2));
  const fl = Math.floor(t * 12) % 2;
  const fo = Math.round(sw * 1.2);
  bmp(fl ? ['..yyy..', '..yoy..', '...o...'] : ['..yyy..', '...y...'], 129 + fo, 15, { y: YEL, o: '#ff8a2b' }, undefined, FX0);
}

/* pantallas de pared */
function drawWallScreens(t) {
  // panel de métricas (izquierda)
  R(-31, 3, 28, 22, '#18224a'); R(-31, 3, 28, 1, '#2a3a7a');
  R(-29, 5, 24, 18, '#0d1330');
  const cols = [PINK, CYAN, YEL, GREEN];
  for (let i = 0; i < 6; i++) {
    const h = 2 + Math.round(10 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 1.3)));
    R(-28 + i * 4, 22 - h, 3, h, cols[i % 4]);
  }
  R(-29, 22, 24, 1, '#2a3a7a');
  R(-27, 6, 2, 2, Math.floor(t * 2) % 2 ? '#ff3b5c' : '#4a1a2a');
  // radar (derecha)
  R(194, 3, 30, 23, '#18224a'); R(194, 3, 30, 1, '#2a3a7a');
  R(196, 5, 26, 19, '#07130f');
  const rx = 209, ry = 14;
  radarRing.forEach(p => R(rx + p[0], ry + p[1], 1, 1, '#14583f'));
  R(rx - 8, ry, 17, 1, '#0f3a2a'); R(rx, ry - 8, 1, 17, '#0f3a2a');
  const ang = t * 2.2;
  for (let k = 0; k < 6; k++) {
    const a = ang - k * 0.12;
    line(rx, ry, rx + Math.cos(a) * 8, ry + Math.sin(a) * 8, GREEN, 0.55 - k * 0.09);
  }
  [[0.8, 5], [2.5, 3], [4.4, 6.5]].forEach(b => {
    let d = (ang - b[0]) % (Math.PI * 2); if (d < 0) d += Math.PI * 2;
    const inten = Math.max(0, 1 - d / 2.5);
    R(rx + Math.cos(b[0]) * b[1], ry + Math.sin(b[0]) * b[1], 2, 2, '#c8ffd8', inten);
  });
  // terminal (derecha)
  R(194, 27, 30, 20, '#18224a'); R(194, 27, 30, 1, '#2a3a7a');
  R(196, 29, 26, 16, '#050b10');
  const off = Math.floor(t * 3);
  for (let i = 0; i < 5; i++) {
    const idx = off + i, y = 31 + i * 3;
    const w1 = 3 + (idx * 11) % 9, w2 = 2 + (idx * 7) % 10;
    R(198, y, 2, 1, '#14583f');
    R(201, y, w1, 1, GREEN, 0.9);
    R(201 + w1 + 1, y, Math.min(w2, 18 - w1), 1, '#8ef5c2', 0.7);
    if (i === 4 && Math.floor(t * 2) % 2 === 0) R(201 + w1 + 2 + Math.min(w2, 18 - w1), y, 2, 1, '#ffffff');
  }
}

function drawBookshelf(t) {
  R(-31, 27, 26, 37, '#3a2416');
  R(-30, 28, 24, 35, '#1a1226');
  const boards = [40, 52, 62];
  const bcol = ['#ff5a7a', '#3e63d9', '#ffd23f', '#3fbf6b', '#b06bff', '#ff8a2b', '#3ee8ff'];
  boards.forEach((by, r) => {
    R(-31, by, 26, 2, '#7a4a2e');
    let x = -29, i = 0;
    const limit = r === 2 ? -17 : -7;
    while (x < limit) {
      const w = 2 + (hh(i * 3 + r) % 2), ht = 5 + (hh(i * 7 + r) % 5);
      R(x, by - ht, w, ht, bcol[hh(i * 5 + r * 3) % bcol.length]);
      R(x, by - ht, w, 1, '#ffffff', 0.15);
      x += w + (hh(i + r) % 4 === 0 ? 1 : 0);
      i++;
    }
  });
  // radio con ecualizador
  R(-15, 55, 9, 7, '#2a3a7a'); R(-14, 56, 7, 4, '#0d1330');
  for (let k = 0; k < 4; k++) {
    const h = 1 + Math.round(2 * (0.5 + 0.5 * Math.sin(t * 6 + k * 1.7)));
    R(-13 + k * 2, 59 - h, 1, h, k % 2 ? PINK : CYAN);
  }
  R(-8, 56, 1, 1, Math.floor(t * 2) % 2 ? '#ff3b5c' : '#4a1a2a');
  // plantita arriba
  bmp(['g.g', '.g.'], -26, 25, { g: '#3fbf6b' }, r => 0, FX0);
  R(-26, 27, 3, 0, '#000');
}

function drawShelf(t) {
  R(52, 42, 76, 2, '#7a4a2e'); R(52, 44, 76, 1, '#3a2416'); R(58, 45, 2, 3, '#3a2416'); R(120, 45, 2, 3, '#3a2416');

  const sc = Math.sin(t * 1.5);
  bmp(CACTUS, 58, 30, Object.assign({ f: (Math.floor(t * 2) % 2) ? PINK : YEL }, CACTUS_P),
    r => r <= 4 ? Math.round(sc * (5 - r) / 4) : 0);

  // robot
  const dtR = t - react.robot, rAct = dtR < 1;
  const rp = { s: '#8ea2c9', b: rAct ? PINK : CYAN, r: (rAct ? Math.floor(t * 14) % 2 : Math.floor(t * 2) % 2) ? '#ff3b5c' : '#4a1a2a' };
  const blinkR = (t % 5) < 0.15;
  const robotRows = blinkR ? ROBOT.map((row, i) => (i === 3 || i === 4) ? '.ssssssss.' : row) : ROBOT;
  const shake = rAct ? (Math.floor(t * 20) % 2 ? 1 : -1) : 0;
  bmp(robotRows, 76, 30, rp, r => r < 6 ? shake : 0);
  if (rAct) { R(80, 22, 2, 4, YEL); R(80, 27, 2, 2, YEL); }

  // perro (sentado, jadea y mueve la cola)
  const dtD = t - react.dog;
  const hop = dtD < 0.6 ? -Math.round(3 * Math.sin(Math.PI * dtD / 0.6)) : 0;
  const blinkD = (t % 4.5) < 0.15;
  const dp = Object.assign({}, DOG_P, { k: blinkD ? '#d9a05b' : '#1a1208', p: (Math.floor(t * 3) % 2) ? '#ff6f91' : '#fff3e0' });
  const dy0 = 32 + hop;
  bmp(DOG, 94, dy0, dp);
  R(96, dy0 + 6, 8, 1, '#ff4f7a'); R2(99, dy0 + 7, 1, 1, YEL);
  if (!blinkD) { R2(97.5, dy0 + 2, 0.5, 0.5, '#fff'); R2(102.5, dy0 + 2, 0.5, 0.5, '#fff'); }
  const wag = Math.floor(t * (dtD < 2 ? 14 : 8)) % 2;
  if (wag) { R(106, dy0 + 8, 1, 1, '#d9a05b'); R(107, dy0 + 7, 1, 1, '#d9a05b'); R(107, dy0 + 6, 1, 1, '#d9a05b'); }
  else { R(106, dy0 + 8, 1, 1, '#d9a05b'); R(107, dy0 + 8, 1, 1, '#d9a05b'); R(108, dy0 + 7, 1, 1, '#d9a05b'); }
  if (dtD < 1.2) {
    ctx.globalAlpha = 1 - dtD / 1.2;
    bmp(HEART, 98, Math.round(26 - dtD * 8), { r: '#ff4f7a' }, undefined, FX0);
    ctx.globalAlpha = 1;
  }

  // babosa
  const dtS = t - react.slime;
  let off = 0;
  const idle = t % 5;
  if (dtS < 0.8) off = -Math.round(9 * Math.sin(Math.PI * dtS / 0.8));
  else if (idle < 0.5) off = -Math.round(4 * Math.sin(Math.PI * idle / 0.5));
  const squash = off === 0 ? (Math.floor(t * 2) % 2 === 1) : (dtS < 0.1);
  bmp(squash ? SLIME_B : SLIME_A, 114, 34 + off, SLIME_P);
  if (off < -2) R(116, 42, 8, 1, '#000', 0.25);
  // corona de la babosa y destellos en los ojos
  R(118, 33 + off, 4, 1, YEL); R(118, 32 + off, 1, 1, YEL); R(121, 32 + off, 1, 1, YEL); R2(119.5, 33 + off, 1, 0.5, PINK);
  R2(117.5, 37 + off, 0.5, 0.5, '#fff'); R2(123.5, 37 + off, 0.5, 0.5, '#fff');
  if (!blinkR) { R2(78.5, 33, 0.5, 0.5, '#fff'); R2(82.5, 33, 0.5, 0.5, '#fff'); }
}

/* estante de la derecha: dragón, astronauta y caballero (diseños propios) */
function drawShelfRight(t) {
  R(190, 60, 34, 2, '#7a4a2e'); R(190, 62, 34, 1, '#3a2416'); R(194, 63, 2, 3, '#3a2416'); R(218, 63, 2, 3, '#3a2416');

  // dragón
  const dtG = t - react.dragon;
  const blinkG = (t % 5) < 0.18;
  const drows = blinkG ? DRAGON.map((r, i) => i === 2 ? '.gggggggg.' : r) : DRAGON;
  bmp(drows, 192, 50, DRAGON_P);
  if (dtG < 1) {
    for (let i = 0; i < 9; i++) {
      ctx.globalAlpha = 0.9 - i * 0.08;
      R(195 + Math.round(Math.sin(t * 22 + i) * 1.2), 48 - i, 2, 1, i % 2 ? YEL : '#ff8a2b');
    }
    ctx.globalAlpha = 1;
  } else if ((t % 6) < 3) {
    for (let k = 0; k < 3; k++) {
      const q = ((t * 3 + k * 1.3) % 4) / 4;
      R(195 + (k - 1) * 2 + Math.round(Math.sin(t * 3 + k)), 49 - q * 8, 1, 1, '#9aa7c8', 1 - q);
    }
  }

  // astronauta flotando
  const bob = Math.round(Math.sin(t * 1.6) * 1.5);
  R(203, 59, 8, 1, '#000', 0.25);
  const ap = { w: '#e8eeff', b: CYAN, r: '#ff5a7a', g: '#6a7aa8' };
  bmp(ASTRO, 203, 46 + bob, ap);
  if (Math.floor(t * 3) % 6 === 0) R(206, 48 + bob, 1, 1, '#ffffff');

  // caballero
  const dtK = t - react.knight;
  const kj = dtK < 0.8 ? -Math.round(4 * Math.sin(Math.PI * dtK / 0.8)) : 0;
  bmp(KNIGHT, 213, 51 + kj, KNIGHT_P);
  if (dtK < 0.8 ? Math.floor(t * 16) % 2 === 0 : Math.floor(t * 4) % 12 === 0) R(220, 50 + kj, 1, 1, '#ffffff');
}

function drawPotion(t) {
  R(162, 48, 14, 18, '#7a4a2e');
  R(163, 49, 12, 16, '#101a40');
  bmp(POTION, 165, 51, POTION_P);
  const f = Math.floor(t * 8);
  R(168 + (f % 2), 58 - (f >> 1) % 4, 1, 1, '#ffffff');
}

function drawGhost(t) {
  const dt = t - react.ghost;
  const scare = dt < 0.9;
  const gx = Math.round(134 + Math.sin(t * 0.7) * 14 + (scare ? (Math.floor(t * 20) % 2 ? 2 : -2) : 0));
  const gy = Math.round(58 + Math.sin(t * 1.6) * 3);
  hit.ghost.x = gx - 2; hit.ghost.y = gy - 2;
  R(gx - 2, gy - 2, 14, 15, '#9fd0ff', 0.07);
  const blink = (t % 6) < 0.15;
  const rows = GHOST.map((row, i) => {
    if (i === 3) return scare ? GHOST_SCARE_ROW : (blink ? '.wwwwwwww.' : row);
    return row;
  });
  const pal = { w: scare && Math.floor(t * 16) % 2 ? '#ffd0f4' : '#d6ecff', k: '#16224f' };
  ctx.globalAlpha = 0.88;
  bmp(rows, gx, gy, pal, r => r >= 9 ? Math.round(Math.sin(t * 6 + r) * 0.6) : 0, { outline: '#2a4a8a', shade: true });
  ctx.globalAlpha = 1;
}

function drawDesk() {
  R(-OX, 78, W, 48, '#080d1e');
  R(-OX, 100, W, 26, '#0a1026');
  R(-OX, 76, W, 2, '#7a4a2e'); R(-OX, 76, W, 1, '#9a6038');
  R(-OX, 78, W, 1, '#3a2416');
}

function led(on, c) { return on ? c : '#18204a'; }

function drawServers(t) {
  const s = Math.floor(t * 3);
  // rack izquierdo
  R(14, 84, 30, 20, '#111a3a'); R(14, 84, 30, 1, '#22306a');
  for (let i = 0; i < 4; i++) {
    R(16, 86 + i * 4, 26, 3, '#1b2a5c');
    for (let j = 0; j < 4; j++) {
      const on = hh(s + i * 7 + j * 13) < 60;
      R(18 + j * 3, 87 + i * 4, 1, 1, led(on, (i + j) % 3 === 0 ? '#ffb02e' : GREEN));
    }
    R(36, 87 + i * 4, 4, 1, '#0e1535');
  }
  // NAS apilado (extensión izquierda)
  for (let i = 0; i < 3; i++) {
    const y = 86 + i * 7;
    R(-30, y, 24, 6, '#111a3a'); R(-30, y, 24, 1, '#22306a');
    for (let j = 0; j < 4; j++) R(-28 + j * 5, y + 2, 4, 3, '#1b2a5c');
    for (let j = 0; j < 4; j++) R(-27 + j * 5, y + 3, 1, 1, led(hh(s * 2 + i * 9 + j * 5) < 55, j % 2 ? CYAN : GREEN));
  }
  // torres con ventiladores y tira RGB
  [[50, 82, 12, 22], [64, 86, 12, 18]].forEach((tw, n) => {
    R(tw[0], tw[1], tw[2], tw[3], '#111a3a'); R(tw[0], tw[1], tw[2], 1, '#22306a');
    for (let y = 0; y < tw[3]; y += 2) R(tw[0], tw[1] + y, 1, 2, RGB[(Math.floor(t * 6) + (y >> 1) + n) % 6]);
    const fcx = tw[0] + 6, fcy = tw[1] + 8;
    R(fcx - 3, fcy - 3, 7, 7, '#0a1026');
    if (Math.floor(t * 14) % 2) { R(fcx - 3, fcy, 7, 1, CYAN); R(fcx, fcy - 3, 1, 7, CYAN); }
    else { line(fcx - 3, fcy - 3, fcx + 3, fcy + 3, CYAN); line(fcx - 3, fcy + 3, fcx + 3, fcy - 3, CYAN); }
    R(fcx, fcy, 1, 1, '#ffffff');
    R(tw[0] + 3, tw[1] + tw[3] - 3, 2, 1, led(hh(s + n * 5) < 70, GREEN));
  });
  // router
  R(146, 92, 30, 12, '#111a3a'); R(146, 92, 30, 1, '#22306a');
  for (let j = 0; j < 6; j++) R(150 + j * 4, 97, 2, 2, led(hh(s * 2 + j * 11) < 65, j % 2 ? CYAN : GREEN));
  R(160, 80, 1, 12, '#1d2d66'); R(164, 84, 1, 8, '#1d2d66');
  // rack alto (extensión derecha)
  R(194, 82, 28, 42, '#111a3a'); R(194, 82, 28, 1, '#22306a'); R(194, 82, 1, 42, '#22306a');
  R(196, 84, 24, 5, '#050b10');
  for (let k = 0; k < 6; k++) R(197 + ((Math.floor(t * 10) + k * 4) % 20), 86 + (k % 2), 2, 1, GREEN, 0.9);
  for (let i = 0; i < 7; i++) {
    const y = 91 + i * 4;
    R(196, y, 24, 3, '#1b2a5c');
    for (let j = 0; j < 5; j++) R(198 + j * 2, y + 1, 1, 1, led(hh(s + i * 17 + j * 3) < 58, (i + j) % 3 === 0 ? '#ffb02e' : GREEN));
    R(210, y + 1, 8, 1, '#0e1535');
  }
  R(196, 119, 24, 3, '#0a1026');
  const fx = 208, fy = 120;
  if (Math.floor(t * 14) % 2) { R(fx - 5, fy, 11, 1, CYAN); R(fx, fy - 1, 1, 3, CYAN); }
  else { line(fx - 4, fy - 1, fx + 4, fy + 1, CYAN); line(fx - 4, fy + 1, fx + 4, fy - 1, CYAN); }
  // cables con paquetes de datos
  R(30, 109, 130, 1, '#1d2d66'); R(30, 104, 1, 5, '#1d2d66'); R(160, 104, 1, 5, '#1d2d66');
  R(56, 104, 1, 5, '#1d2d66'); R(70, 104, 1, 5, '#1d2d66');
  R(-6, 100, 1, 9, '#1d2d66'); R(-6, 109, 36, 1, '#1d2d66');
  R(160, 110, 1, 6, '#1d2d66'); R(160, 116, 34, 1, '#1d2d66');
  for (let k = 0; k < 6; k++) R(30 + ((t * 40 + k * 22) % 130), 109, 2, 1, k % 2 ? CYAN : PINK);
  for (let k = 0; k < 3; k++) R(161 + ((t * 30 + k * 12) % 33), 116, 2, 1, CYAN);
  for (let k = 0; k < 3; k++) R(-5 + ((t * 30 + k * 12) % 35), 109, 2, 1, PINK);
}

function drawFloor(t) {
  // alfombra
  R(64, 100, 64, 14, '#2a1a5a'); R(64, 100, 64, 1, '#4b2f9a'); R(64, 113, 64, 1, '#4b2f9a');
  for (let i = 0; i < 8; i++) R(68 + i * 8, 102, 4, 10, i % 2 ? '#3a2478' : '#5a2a86', 0.6);
  R(64, 100, 2, 14, '#4b2f9a'); R(126, 100, 2, 14, '#4b2f9a');
  // cama del perro durmiente
  R(-30, 114, 28, 8, '#7a2a4a'); R(-29, 113, 26, 1, '#7a2a4a'); R(-29, 122, 26, 1, '#7a2a4a');
  R(-28, 115, 24, 5, '#a13d68');
  const dtW = t - react.sleeper;
  const awake = dtW < 2;
  const breath = Math.floor(t * 1.2) % 2;
  const sp = { d: '#d9a05b', D: '#8a5a2b', k: awake ? '#fff3e0' : '#1a1208', w: '#fff3e0', n: '#2a1a10' };
  bmp(SLEEPDOG, -26, 112, sp);
  if (breath) R(-22, 111, 6, 1, '#d9a05b');
  if (awake) {
    const wg = Math.floor(t * 14) % 2;
    R(-13 + wg, 113, 1, 1, '#d9a05b'); R(-12 + wg, 112, 1, 1, '#d9a05b');
    ctx.globalAlpha = Math.max(0, 1 - dtW / 2);
    bmp(HEART, -22, Math.round(104 - dtW * 4), { r: '#ff4f7a' }, undefined, FX0);
    ctx.globalAlpha = 1;
  } else {
    for (let k = 0; k < 3; k++) {
      const q = (t * 3 + k * 4) % 12;
      ctx.globalAlpha = Math.max(0, 0.8 - q / 14);
      bmp(ZZZ, -14 + Math.round(q * 0.6), 109 - Math.round(q), { z: '#9fd0ff' }, undefined, FX0);
    }
    ctx.globalAlpha = 1;
  }
}

function drawCRT(t) {
  R(12, 46, 42, 30, '#1a2347'); R(12, 46, 42, 1, '#2a3a7a');
  R(16, 50, 34, 20, '#2b1b5e');
  R(16, 55, 34, 4, '#5a2a86'); R(16, 59, 34, 4, '#b8467f'); R(16, 63, 34, 1, '#ff7a9c');
  const hx = (t * 6) % 34;
  for (let i = 0; i < 34; i++) {
    const hgt = 3 + Math.round(2 * Math.sin((i + hx) * 0.35));
    R(16 + i, 64 - hgt, 1, hgt, '#3b2a8a');
  }
  R(16, 64, 34, 6, '#1d7a5b'); R(16, 64, 34, 1, '#3ee89a');
  const scroll = (t * 18) % 4;
  for (let i = 0; i < 9; i++) R(16 + ((i * 4 - Math.floor(scroll) + 36) % 34), 67, 2, 1, '#14583f');
  const ox = 80 - ((t * 24) % 70);
  if (ox >= 16 && ox <= 45) {
    bmp(['..r..', '.rrr.', 'rrrrr'], ox, 61, { r: '#ff4a6a' });
    if (ox > 36) R(ox + 8, 54, 2, 2, YEL);
  }
  let jh = 0;
  if (ox >= 14 && ox <= 34) jh = Math.round(7 * Math.sin(Math.PI * (34 - ox) / 20));
  const hy = 59 - jh;
  R(24, hy, 5, 5, '#8ef5c2'); R(25, hy + 1, 1, 1, '#0a1a12'); R(27, hy + 1, 1, 1, '#0a1a12');
  R(24, hy, 5, 1, PINK);
  for (let y = 50; y < 70; y += 2) R(16, y, 34, 1, '#000', 0.12);
  R(16, 50, 34, 20, '#9fd0ff', 0.04);
}

function drawMonitor(t) {
  R(68, 48, 56, 24, '#18224a'); R(68, 48, 56, 1, '#2a3a7a');
  R(70, 50, 52, 20, '#0d1330');
  R(70, 50, 52, 3, '#22306a');
  R(72, 51, 1, 1, '#ff5a7a'); R(74, 51, 1, 1, YEL); R(76, 51, 1, 1, GREEN);
  const cols = [PINK, CYAN, YEL, '#8ef5c2'];
  const off = Math.floor(t * 2.5);
  for (let i = 0; i < 5; i++) {
    const idx = off + i;
    const indent = (idx * 7 % 3) * 3;
    const w1 = 4 + (idx * 13) % 12, w2 = 6 + (idx * 17) % 18;
    const y = 55 + i * 3;
    R(72, y, 2, 2, '#2a3a7a');
    R(76 + indent, y, w1, 2, cols[idx % 4]);
    R(76 + indent + w1 + 2, y, Math.min(w2, 36 - indent - w1), 2, cols[(idx + 2) % 4], 0.85);
    if (i === 4 && Math.floor(t * 2) % 2 === 0) R(76 + indent + w1 + 4 + Math.min(w2, 34 - indent - w1), y, 2, 2, '#ffffff');
  }
  R(70, 50, 52, 20, '#9fd0ff', 0.03);
  R(94, 72, 8, 4, '#12183a'); R(88, 75, 20, 1, '#12183a');
}

function drawSideMonitor(t) {
  // monitor vertical con chat
  R(127, 49, 18, 24, '#18224a'); R(127, 49, 18, 1, '#2a3a7a');
  R(129, 51, 14, 20, '#0d1330');
  const off = Math.floor(t * 1.2);
  for (let i = 0; i < 5; i++) {
    const idx = off + i, side = idx % 2;
    const w = 5 + hh(idx * 5) % 6, y = 53 + i * 4;
    R(side ? 142 - w : 130, y, w, 3, side ? PINK : CYAN, 0.9);
  }
  if (Math.floor(t * 3) % 3 === 0) { R(131, 68, 1, 1, '#fff'); R(133, 68, 1, 1, '#fff'); R(135, 68, 1, 1, '#fff'); }
  R(135, 73, 3, 3, '#12183a'); R(131, 75, 11, 1, '#12183a');
}

function drawLaptop(t) {
  R(-28, 73, 24, 3, '#2a3a7a'); R(-28, 73, 24, 1, '#4a5aa0');
  R(-26, 61, 20, 12, '#18224a');
  R(-25, 62, 18, 10, '#0d1330');
  const off = Math.floor(t * 2);
  for (let i = 0; i < 3; i++) {
    const idx = off + i, w = 5 + hh(idx * 3) % 9;
    R(-24, 64 + i * 3, w, 2, [PINK, CYAN, YEL][idx % 3]);
  }
  R(-8, 62, 1, 1, Math.floor(t * 2) % 2 ? GREEN : '#14583f');
  R(-25, 62, 18, 10, '#9fd0ff', 0.04);
}

function drawDeskItems(t) {
  R(80, 74, 36, 2, '#1b2550');
  const f = Math.floor(t * 12);
  R(81 + (hh(f) % 34), 74, 1, 1, CYAN);
  R(81 + (hh(f + 5) % 34), 75, 1, 1, PINK);
  // batido de vainilla junto al teclado
  outlined(() => {
    R(122, 62, 1, 7, '#ff4f7a'); R(122, 63, 1, 1, '#ffffff'); R(122, 65, 1, 1, '#ffffff'); R(122, 67, 1, 1, '#ffffff');
    R(121, 61, 2, 1, '#ff4f7a');
    R(118, 67, 7, 2, '#fffaf0'); R(119, 66, 5, 1, '#fffaf0'); R(120, 65, 3, 1, '#ffffff'); R(123, 67, 1, 1, '#e8dcc0');
    R(118, 64, 2, 2, '#e8293a'); R(118, 64, 1, 1, '#ff9a9a'); R(119, 63, 1, 1, '#2f8a3c');
    R(117, 69, 9, 1, '#cfe6ff');
    R(118, 70, 7, 6, '#f5e6b8'); R(118, 70, 7, 1, '#fffaf0');
    R(118, 71, 1, 5, '#fff8e0'); R(124, 71, 1, 5, '#e0cc94'); R(120, 73, 2, 1, '#e8d6a0');
    R(117, 70, 1, 6, '#cfe6ff'); R(125, 70, 1, 6, '#a8c8e8'); R(118, 75, 7, 1, '#cfe6ff');
  });
  R(118, 71 + Math.floor((t * 2) % 4), 1, 1, '#ffffff', 0.85);
  if (Math.floor(t * 3) % 9 === 0) { R(121, 64, 1, 1, '#ffffff'); R(120, 64, 3, 1, '#ffffff', 0.4); }
  // vaso con lápices
  R(58, 70, 5, 6, '#2f6fff');
  R(59, 67, 1, 3, PINK); R(61, 66, 1, 4, YEL); R(60, 68, 1, 2, CYAN);
  // plato de tacos
  outlined(() => {
    R(-3, 74, 14, 2, '#e6e9f2'); R(-3, 74, 14, 1, '#ffffff'); R(-2, 75, 12, 1, '#aab0c6');
    [-2, 2, 6].forEach(x => bmp(['.gcg.', 'grygr', 'yyyyy', '.yYy.'], x, 70, { g: '#58b947', c: '#fff3c4', r: '#e8453c', y: '#f2b84b', Y: '#c98a24' }, undefined, { outline: null, shade: true }));
    R(9, 73, 2, 1, '#9be04a'); R(9, 73, 1, 1, '#d6f58a');
  });
  for (let k = 0; k < 3; k++) {
    const q = (t * 6 + k * 3) % 8;
    R(1 + k * 3 + Math.round(Math.sin(t * 3 + k)), 68 - q, 1, 1, '#ffffff', Math.max(0, 0.7 - q / 11));
  }
  // consola portátil
  R(148, 70, 22, 6, '#1c2b6b'); R(152, 71, 14, 4, '#0e1535');
  R(153 + (Math.floor(t * 8) % 12), 72 + (Math.floor(t * 4) % 2), 1, 1, GREEN);
  R(157, 74, 6, 1, '#1d7a5b');
  R(149, 72, 2, 2, PINK); R(167, 72, 2, 2, CYAN);
  // planta
  const sw = Math.sin(t * 1.4);
  bmp(LEAVES, 174, 64, { g: '#3fbf6b' }, r => r < 3 ? Math.round(sw * (3 - r) / 3 * 1.2) : 0);
  bmp(POT, 174, 70, { p: '#b5523b' });
  // lámpara de lava
  R(196, 73, 7, 3, '#444a77'); R(197, 60, 5, 2, '#444a77');
  R(197, 62, 5, 11, '#3a1a5a');
  for (let k = 0; k < 3; k++) {
    const y = 63 + 7 * (0.5 + 0.5 * Math.sin(t * 0.8 + k * 2.1));
    R(198 + (k % 2), y, 3, 2, k % 2 ? '#ff6a3a' : '#ff9a4a');
  }
  R(194, 62, 11, 12, '#ff6a3a', 0.05 + 0.03 * Math.sin(t * 2));
  // trofeo con destello
  bmp(TROPHY, 208, 70, { y: YEL });
  if (Math.floor(t * 4) % 8 === 0) { R(214, 69, 1, 1, '#ffffff'); R(213, 70, 1, 1, '#ffffff', 0.6); }
  // suculenta
  bmp(LEAVES, 216, 64, { g: '#8ef5c2' }, r => r < 3 ? Math.round(sw * (3 - r) / 3) : 0);
  bmp(POT, 216, 70, { p: '#7a4a9a' });
}

/* ---------- figura sentada (original): teclea, se estira, toma café ---------- */

const octx = octxCanvas.getContext('2d');
octx.imageSmoothingEnabled = false;

const sctx = sctxCanvas.getContext('2d');
sctx.imageSmoothingEnabled = false;

function outlined(drawFn) {
  const rctx = rimCanvas.getContext('2d');
  const CW = W * S, CH = H * S, d = S / 2;
  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.clearRect(0, 0, CW, CH);
  octx.setTransform(S, 0, 0, S, OX * S, OY * S);
  const prev = ctx;
  ctx = octx;
  drawFn();
  ctx = prev;
  /* silueta oscura */
  sctx.setTransform(1, 0, 0, 1, 0, 0);
  sctx.globalCompositeOperation = 'copy';
  sctx.drawImage(octxCanvas, 0, 0);
  sctx.globalCompositeOperation = 'source-in';
  sctx.fillStyle = OL;
  sctx.fillRect(0, 0, CW, CH);
  sctx.globalCompositeOperation = 'source-over';
  /* luces de borde: cian a la izquierda, rosa a la derecha */
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  [[-d, 0], [d, 0], [0, -d], [0, d]].forEach(o => ctx.drawImage(sctxCanvas, o[0], o[1]));
  ctx.drawImage(octxCanvas, 0, 0);
  const rim = (dx, col, al) => {
    rctx.setTransform(1, 0, 0, 1, 0, 0);
    rctx.globalCompositeOperation = 'copy';
    rctx.drawImage(octxCanvas, 0, 0);
    rctx.globalCompositeOperation = 'destination-out';
    rctx.drawImage(octxCanvas, dx, 0);
    rctx.globalCompositeOperation = 'source-in';
    rctx.fillStyle = col;
    rctx.fillRect(0, 0, CW, CH);
    rctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = al;
    ctx.drawImage(rimCanvas, 0, 0);
    ctx.globalAlpha = 1;
  };
  rim(d, CYAN, 0.75);
  rim(-d, PINK, 0.65);
  ctx.restore();
}
function limb(x0, y0, x1, y1, w, c) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
  for (let i = 0; i <= n; i++) R(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, w, c);
}
const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const mixP = (a, b, k) => ({ hx: a.hx + (b.hx - a.hx) * k, hy: a.hy + (b.hy - a.hy) * k, ex: a.ex + (b.ex - a.ex) * k, ey: a.ey + (b.ey - a.ey) * k });
const CYCLE = 16;
function phaseOf(t) {
  const c = t % CYCLE;
  let stretch = 0, neck = -1, shrug = 0;
  if (c < 6) { /* teclea */ }
  else if (c < 6.6) stretch = ease((c - 6) / 0.6);
  else if (c < 8.4) stretch = 1;
  else if (c < 9.0) stretch = 1 - ease((c - 8.4) / 0.6);
  else if (c < 11.2) neck = (c - 9.0) / 2.2;
  else if (c < 11.9) shrug = Math.sin(((c - 11.2) / 0.7) * Math.PI);
  return { c, stretch, neck, shrug };
}
const MUG_X = 119, MUG_Y = 70;

function drawPerson(t) {
  const ph = phaseOf(t);
  const s = ph.stretch;
  const idle = s === 0;
  const beat = idle ? Math.floor(t * 6) % 2 : 0;
  const bob = idle ? Math.floor(t * 3) % 2 : 0;
  const pulse = 0.45 + 0.25 * Math.sin(t * 2);
  const skin = '#e0ac84', skinSh = '#b9805c', shirt = '#1b1e2c', shade = '#0c0e18', light = '#454c6e';

  // brazos
  let L = { hx: 92, hy: 74 + (1 - beat), ex: 84, ey: 72 };
  let Rt = { hx: 99, hy: 74 + beat, ex: 108, ey: 72 };
  L = mixP(L, { hx: 79, hy: 45, ex: 81, ey: 57 }, s);
  Rt = mixP(Rt, { hx: 113, hy: 45, ex: 111, ey: 57 }, s);
  const ty = -Math.round(s) - (ph.shrug > 0.5 ? 1 : 0);
  const hdx = ph.neck >= 0 ? Math.round(Math.sin(ph.neck * Math.PI * 4) * 2 * (1 - ph.neck * 0.4)) : 0;
  const hy = 52 + bob - Math.round(s * 2) - (ph.shrug > 0.5 ? 1 : 0) + (ph.neck >= 0 ? Math.round(Math.abs(Math.sin(ph.neck * Math.PI * 4)) * 1) : 0);
  const sway = Math.round(Math.sin(t * (s > 0 ? 6 : 2.2)));
  const ps = Math.round(Math.sin(t * 2.4)) + (s > 0 ? 1 : 0);

  outlined(() => {
    // silla ergonómica de oficina (vista de espaldas)
    R(82, 60, 28, 26, '#8a93a8'); R(83, 59, 26, 1, '#8a93a8'); R(85, 58, 22, 1, '#8a93a8');
    R(84, 61, 24, 24, '#f2f4fa');
    for (let y = 62; y < 84; y += 3) R(84, y, 24, 1, '#dfe3ef');
    R(84, 61, 24, 1, '#ffffff'); R(84, 61, 1, 24, '#ffffff'); R(107, 61, 1, 24, '#cfd4e6');
    R(88, 52, 16, 6, '#8a93a8'); R(89, 53, 14, 4, '#e6e9f2'); R(89, 53, 14, 1, '#ffffff'); R(94, 58, 4, 3, '#6f7790');
    R(86, 74, 20, 4, '#9aa2b8'); R(86, 74, 20, 1, '#c3c9dc'); R(86, 77, 20, 1, '#6f7790');
    R(79, 70, 6, 3, '#4a5068'); R(79, 70, 6, 1, '#6f7790'); R(81, 73, 2, 9, '#6f7790');
    R(107, 70, 6, 3, '#4a5068'); R(107, 70, 6, 1, '#6f7790'); R(109, 73, 2, 9, '#6f7790');
    R(84, 84, 24, 4, '#6f7790'); R(84, 84, 24, 1, '#aab0c6'); R(84, 87, 24, 1, '#4a5068');
    // mecanismo, pistón cromado y base de 5 puntas
    R(94, 88, 4, 3, '#4a5068'); R(95, 91, 2, 6, '#8a93a8'); R(95, 91, 1, 6, '#aab0c6'); R(93, 96, 6, 2, '#4a5068');
    line(96, 97, 85, 99, '#aab0c6'); line(96, 98, 85, 100, '#6f7790');
    line(96, 97, 107, 99, '#aab0c6'); line(96, 98, 107, 100, '#6f7790');
    R(95, 98, 2, 3, '#8a93a8');
    R(83, 99, 4, 3, '#2a2f45'); R(84, 99, 1, 1, '#aab0c6'); R(107, 99, 4, 3, '#2a2f45'); R(108, 99, 1, 1, '#aab0c6'); R(94, 100, 4, 3, '#2a2f45'); R(95, 100, 1, 1, '#aab0c6');
    // piernas: pantorrillas con forma, franja lateral y puños
    const legW = [8, 8, 8, 7, 7, 6, 6, 5, 5];
    [-1, 1].forEach(side => {
      const baseX = side < 0 ? 85 : 99;
      for (let i = 0; i < legW.length; i++) {
        const w = legW[i], y = 88 + i;
        const x0 = baseX + Math.floor((8 - w) / 2) + side * Math.round(i * 0.22);
        R(x0, y, w, 1, '#262a3c');
        R(x0, y, 1, 1, '#5a6288'); R(x0 + w - 1, y, 1, 1, '#12141f');
        if (i === 3) R(x0 + 1, y, w - 2, 1, '#12141f');
        R(side < 0 ? x0 + 1 : x0 + w - 2, y, 1, 1, '#c3c9dc');
      }
      const x9 = baseX + 1 + side * 2;
      R(x9 - 1, 97, 7, 1, '#5a6288');
    });
    // zapatillas blancas y grises con suela
    const fl = beat ? 0 : 1, fr = beat ? 1 : 0;
    const shoe = (x, y) => {
      R(x, y, 9, 4, '#e6e9f2'); R(x, y, 9, 1, '#ffffff'); R(x + 3, y + 1, 3, 2, '#aab0c6');
      R(x + 2, y + 1, 1, 1, CYAN); R(x, y + 4, 9, 1, '#6f7790'); R(x + 1, y + 3, 7, 1, '#cfd4e6');
    };
    shoe(84, 97 - fl); shoe(100, 97 - fr);

    // traje negro técnico
    R(87, 64 + ty, 18, 1, light); R(85, 65 + ty, 22, 3, shirt); R(86, 68 + ty, 20, 15 - ty, shirt);
    R(85, 65 + ty, 22, 1, light); R(86, 66 + ty, 20, 1, '#343a58');
    R(86, 68 + ty, 2, 15, shade); R(104, 68 + ty, 2, 15, shade);
    R(86, 82, 20, 1, shade);
    R(95, 66 + ty, 1, 17 - ty, '#aab4d4', 0.55);
    R(91, 64 + ty, 10, 1, '#2a2f45');
    R(88, 70 + ty, 1, 11, '#3a4060'); R(103, 70 + ty, 1, 11, '#3a4060');
    R(87, 79 + ty, 18, 1, '#2a2f45');
    R(86, 66 + ty, 1, 2, CYAN, pulse); R(105, 66 + ty, 1, 2, CYAN, pulse);
    [[93,73],[92,74],[91,75],[92,76],[93,77]].forEach(p => R(p[0], p[1] + ty, 1, 1, PINK));
    [[99,73],[100,74],[101,75],[100,76],[99,77]].forEach(p => R(p[0], p[1] + ty, 1, 1, PINK));
    [[97,73],[96,75],[95,77]].forEach(p => R(p[0], p[1] + ty, 1, 1, CYAN));

    // brazos: hombro -> codo -> mano
    const SL = { x: 86, y: 67 + ty }, SR = { x: 106, y: 67 + ty };
    limb(SL.x, SL.y + 1, L.ex, L.ey + 1, 3, shade); limb(SL.x, SL.y, L.ex, L.ey, 3, shirt);
    limb(L.ex, L.ey + 1, L.hx, L.hy + 1, 3, shade); limb(L.ex, L.ey, L.hx, L.hy, 3, shirt);
    limb(SR.x, SR.y + 1, Rt.ex, Rt.ey + 1, 3, shade); limb(SR.x, SR.y, Rt.ex, Rt.ey, 3, shirt);
    limb(Rt.ex, Rt.ey + 1, Rt.hx, Rt.hy + 1, 3, shade); limb(Rt.ex, Rt.ey, Rt.hx, Rt.hy, 3, shirt);
    [L, Rt].forEach(h => {
      R(h.hx - 1, h.hy - 1, 3, 3, '#aab4d4');
      R(h.hx, h.hy, 3, 2, skin); R(h.hx, h.hy + 1, 3, 1, skinSh);
    });

    // cabeza
    const cupC = (Math.floor(t * 3) % 2) ? '#ff4a4a' : '#d92a3a';
    bmp(HEAD, 90 + hdx, hy, { h: '#3a2456', H: '#ff4fd8', L: '#8a68c0', b: cupC, c: cupC, s: skin, d: '#14161f' }, r => r >= 10 ? Math.round(Math.sin(t * (s > 0 ? 6 : 2) + r) * (s > 0 ? 1.4 : 0.7)) : 0, { outline: null, shade: true });
    R(90 + hdx, hy + 3, 1, 3, '#ffffff', 0.35);
    R(93 + hdx, hy, 6, 1, '#ff6a6a', pulse * 0.6);
    R(92 + hdx, hy + 1, 3, 1, '#6a3a7a', 0.8);

    /* ---- microdetalle a medio píxel ---- */
    // malla de la silla (tejido)
    for (let x = 89; x < 103; x++) for (let y = 53; y < 57; y++) if ((x + y) % 2) R2(x + 0.5, y + 0.5, 0.5, 0.5, '#9aa2b8', 0.6);
    for (let y = 62; y < 84; y += 2) { R2(84, y + 0.5, 1, 0.5, '#b4bad0'); R2(107, y + 0.5, 1, 0.5, '#9aa2b8'); }
    R2(84, 61, 24, 0.5, '#ffffff'); R2(84, 84.5, 24, 0.5, '#2f3550');
    // traje: costuras, cierre, dobladillo, brillo de hombros
    R2(91.5, 66 + ty, 0.5, 16 - ty, '#2f3550'); R2(100.5, 66 + ty, 0.5, 16 - ty, '#2f3550');
    for (let y = 66; y < 82; y++) if (y % 2) R2(95.5, y + ty, 0.5, 0.5, '#d8def2');
    R2(86, 81.5, 20, 0.5, '#5a6288'); R2(86, 67 + ty, 6, 0.5, '#5a6288'); R2(100, 67 + ty, 6, 0.5, '#5a6288');
    R2(89, 70 + ty, 2, 0.5, '#4a5278'); R2(101, 70 + ty, 2, 0.5, '#4a5278');
    R2(92, 64.5 + ty, 8, 0.5, '#6a72a0');
    // manos: nudillos y puños con luz
    [L, Rt].forEach(h => {
      R2(h.hx + 0.5, h.hy, 0.5, 0.5, '#f6d6b8'); R2(h.hx + 1.5, h.hy, 0.5, 0.5, '#f6d6b8');
      R2(h.hx + 1, h.hy + 1, 0.5, 1, '#8a5a40'); R2(h.hx - 1, h.hy - 1, 3, 0.5, '#d8def2');
    });
    // zapatillas: cordones y suela
    [84, 100].forEach((x, i) => {
      const y = 97 - (i ? fr : fl);
      for (let k = 0; k < 3; k++) R2(x + 3.5 + k * 1.5, y + 0.5, 0.5, 0.5, '#6f7790');
      R2(x, y + 4.5, 9, 0.5, '#aab0c6'); R2(x + 0.5, y, 3, 0.5, '#ffffff');
    });
    // pelo: mechones finos y brillo; auriculares con reflejo
    R2(92.5 + hdx, hy + 4, 0.5, 3, '#ffb0f4'); R2(97 + hdx, hy + 3, 0.5, 4, '#ff9ef0'); R2(94 + hdx, hy + 9, 0.5, 2, '#c9a4ff');
    R2(95 + hdx, hy + 0.5, 2, 0.5, '#d2b8ff'); R2(93 + hdx, hy + 11, 0.5, 2, '#ff4fd8'); R2(98.5 + hdx, hy + 10, 0.5, 2, '#ff4fd8');
    R2(90.5 + hdx, hy + 3, 0.5, 2, '#ffb0b0'); R2(100.5 + hdx, hy + 3, 0.5, 2, '#ffb0b0');
    R2(91 + hdx, hy + 1, 9, 0.5, '#ff9a9a');
    R2(92 + hdx, hy + 6.5, 8, 0.5, '#6a4a98', 0.7);

  });

  // destellos del estirón
  if (s > 0.6) {
    const f = Math.floor(t * 10) % 2;
    [[L.hx - 3, L.hy - 3], [Rt.hx + 4, Rt.hy - 3], [L.hx - 2, L.hy + 3], [Rt.hx + 3, Rt.hy + 3]].forEach((p, i) => {
      if ((i + f) % 2) { R(p[0], p[1], 1, 1, '#ffffff'); R(p[0] - 1, p[1], 3, 1, '#ffffff', 0.5); R(p[0], p[1] - 1, 1, 3, '#ffffff', 0.5); }
    });
  }
  // luz de pantalla en hombros
  R(85, 65 + ty, 4, 1, CYAN, pulse); R(103, 65 + ty, 4, 1, CYAN, pulse);
}

function drawCritters(t) {
  // peludo de tres ojos sobre el NAS
  const dF = t - react.fuzz;
  const fh = dF < 0.6 ? -Math.round(5 * Math.sin(Math.PI * dF / 0.6)) : 0;
  const blinkF = Math.floor(t * 2) % 7 === 0;
  const fz = FUZZ.map((row, i) => (i === 4 || i === 5) && blinkF ? row.replace(/e/g, 'o').replace(/k/g, 'o') : row);
  const wig = Math.round(Math.sin(t * 5));
  bmp(fz, -27, 77 + fh, FUZZ_P, r => r < 2 ? wig : 0);
  R(-26, 86, 9, 1, '#000', 0.3);
  // gelatina con ojos en tallo sobre la alfombra
  const dJ = t - react.jelly;
  const sq = (dJ < 0.7) ? Math.round(2 * Math.sin(dJ * 18)) : 0;
  const bobJ = Math.round(Math.sin(t * 2.4) * 1);
  const jr = JELLY.slice();
  bmp(jr, 112, 104 + bobJ - (sq > 0 ? 2 : 0), JELLY_P, r => r < 3 ? Math.round(Math.sin(t * 3 + r) * 0.8) : 0);
  R(112, 112, 9, 1, '#000', 0.3);
  // bichito colgante del techo
  const dD = t - react.dangler;
  const drop = dD < 0.9 ? Math.round(5 * Math.abs(Math.sin(dD * 4))) : 0;
  const dy = 4 + Math.round(Math.sin(t * 1.5) * 2) + drop;
  R(86, -12, 1, dy + 12, '#2a3a7a');
  bmp(DANGLER, 82, dy, DANGLER_P, r => Math.round(Math.sin(t * 1.5) * (r / 7)));
  // algo se asoma por la ventana
  const ph = t % 11;
  if (ph < 4.5) {
    const up = ph < 0.7 ? 1 - ease(ph / 0.7) : ph > 3.8 ? ease((ph - 3.8) / 0.7) : 0;
    ctx.save();
    ctx.beginPath(); ctx.arc(WIN.cx + 0.5, WIN.cy + 0.5, WIN.r, 0, Math.PI * 2); ctx.clip();
    const by = WIN.cy + WIN.r - 7 + Math.round(up * 8);
    R(WIN.cx - 5, by + 2, 11, 8, '#04071a');
    R(WIN.cx - 4, by, 2, 3, '#04071a'); R(WIN.cx + 3, by, 2, 3, '#04071a');
    R(WIN.cx - 3, by + 3, 2, 2, (Math.floor(t * 3) % 8 === 0) ? '#04071a' : YEL);
    R(WIN.cx + 2, by + 3, 2, 2, (Math.floor(t * 3) % 8 === 0) ? '#04071a' : YEL);
    ctx.restore();
  }
}

function drawProps(t) {
  // claqueta sobre la tele de tubo
  const clap = (t % 5) < 0.35;
  R(15, 37, 17, 9, OL);
  R(16, 41, 15, 5, '#14161f'); R(18, 43, 7, 1, '#e6e9f2'); R(18, 45, 4, 1, '#8a93a8'); R(27, 43, 3, 3, '#454c6e');
  const cy2 = clap ? 36 : 38, cx2 = clap ? 17 : 16;
  R(cx2 - 1, cy2 - 1, 17, 5, OL);
  R(cx2, cy2, 15, 3, '#14161f');
  for (let i = 0; i < 4; i++) R(cx2 + 1 + i * 4, cy2, 2, 3, '#f2f3f8');
  // palomitas sobre el monitor vertical
  bmp(['.yw.yw.y.', 'ywywwywyw', 'rWrWrWrWr', 'rWrWrWrWr', '.rWrWrWr.', '.rWrWrWr.', '..rWrWr..', '..rWrWr..'], 131, 41,
    { y: '#ffe9a0', w: '#fff6d6', r: '#e8293a', W: '#ffffff' });
  const pq = (t * 7) % 6;
  R(133 + (Math.floor(t * 1.2) % 5), 39 - pq, 1, 1, '#fff6d6', Math.max(0, 1 - pq / 6));
  // palanca de arcade junto al teclado
  const jx = Math.round(Math.sin(t * 1.3));
  R(62, 72, 8, 4, OL); R(63, 74, 6, 2, '#2a3a7a'); R(64, 73, 4, 1, '#3a4c96');
  R(65 + (jx > 0 ? 1 : 0), 69, 1, 4, '#cfd6ff'); R(64 + jx, 66, 3, 3, '#ff3b5c'); R(64 + jx, 66, 3, 1, '#ff8a8a');
  // carrete de película colgando
  const rcx = 75, rcy = 10, sw = Math.round(Math.sin(t * 1.4) * 1);
  R(rcx, -12, 1, rcy - 4 + 12, '#2a3a7a');
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
    const d2 = dx * dx + dy * dy;
    if (d2 <= 36 && d2 > 25) R(rcx + dx, rcy + dy, 1, 1, OL);
    else if (d2 <= 25) R(rcx + dx, rcy + dy, 1, 1, dy < 0 ? '#aab4d4' : '#8a93b0');
  }
  for (let k = 0; k < 5; k++) {
    const an = t * 1.6 + k * Math.PI * 2 / 5;
    R(rcx + Math.round(Math.cos(an) * 3), rcy + Math.round(Math.sin(an) * 3), 1, 1, '#0a0e22');
  }
  R(rcx, rcy, 1, 1, YEL);
  R(rcx - 5 + sw, rcy + 6, 3, 9, '#0a0e22');
  for (let y = rcy + 7; y < rcy + 15; y += 2) { R(rcx - 5 + sw, y, 1, 1, '#cfd6ff'); R(rcx - 3 + sw, y, 1, 1, '#cfd6ff'); }
}

/* ---------- detalles extra: móvil de charms, cuadro, luciérnagas ---------- */
function drawCharms(t) {
  const items = [[113, 9, YEL, 0], [119, 14, CYAN, 1.3], [125, 11, PINK, 2.4]];
  items.forEach((it, i) => {
    const sw = Math.sin(t * 1.4 + it[3]) * 1.2;
    const x = Math.round(it[0] + sw), y = it[1];
    R(it[0], 0, 1, y, '#8aa0d8', 0.6);
    if (i === 0) { /* estrella */
      R(x, y, 1, 4, it[2]); R(x - 1, y + 1, 3, 2, it[2]); R2(x, y + 1, 1, 1, '#fff');
    } else if (i === 1) { /* luna */
      R(x - 1, y, 3, 1, it[2]); R(x - 2, y + 1, 2, 3, it[2]); R(x - 1, y + 4, 3, 1, it[2]); R2(x - 1, y + 1, 1, 1, '#fff');
    } else { /* planeta con anillo */
      R(x - 1, y, 3, 3, it[2]); R(x - 2, y + 1, 5, 1, '#ffd2f4'); R2(x - 1, y, 1, 0.5, '#fff');
    }
  });
}
function drawFrameArt(t) {
  const x = -3, y = 24;
  R(x, y, 12, 15, '#7a4a2e'); R(x + 1, y + 1, 10, 13, '#10183c');
  for (let i = 0; i < 6; i++) R2(x + 1 + hh(i * 7) % 9, y + 1 + hh(i * 13) % 7, 0.5, 0.5, (Math.floor(t * 2 + i) % 3) ? '#fff' : '#7a8ab8');
  R(x + 1, y + 10, 10, 4, '#8f98b8'); R(x + 3, y + 11, 2, 1, '#6a7394'); R(x + 8, y + 12, 2, 1, '#6a7394');
  R(x + 5, y + 6, 3, 4, '#fff'); R(x + 5, y + 6, 3, 2, '#bfe9ff'); R2(x + 6, y + 6.5, 1, 0.5, '#10183c');
  R(x + 4, y + 7, 1, 2, '#fff'); R(x + 8, y + 8, 1, 2, '#fff');
  R2(x - 1, y - 0.5, 14, 0.5, '#c58a5a'); R2(x - 1, y + 15, 14, 0.5, '#3a2416');
}
function drawFireflies(t) {
  for (let i = 0; i < 7; i++) {
    const sp = 0.25 + (hh(i * 11) % 10) / 40;
    const bx = 10 + hh(i * 17) * 2.1, by = 62 + hh(i * 29) * 0.5;
    const px = (k) => bx + Math.sin((t - k) * sp * 2 + i * 2) * 22;
    const py = (k) => by + Math.sin((t - k) * sp * 3 + i) * 7;
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
    for (let k = 3; k >= 1; k--) R2(px(k * 0.12), py(k * 0.12), 0.5, 0.5, '#d6ff5e', 0.12 * tw * (4 - k));
    R(px(0), py(0), 1, 1, '#f4ff9a', 0.25 * tw + 0.1);
    R2(px(0), py(0), 0.5, 0.5, '#ffffe0', 0.5 + 0.5 * tw);
  }
}

function drawDust(t) {
  dust.forEach(d => {
    const x = 70 + d[0] * 90 + Math.sin(t * 0.5 * d[3] + d[2]) * 4;
    const y = 36 + ((d[1] * 60 + t * 3 * d[3]) % 62);
    const a = 0.25 + 0.35 * Math.abs(Math.sin(t * d[3] + d[2]));
    R(x, y, 1, 1, '#cfe6ff', a);
  });
}

function draw(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.setTransform(S, 0, 0, S, OX * S, OY * S);
  drawWall(t);
  drawFrameArt(t);
  drawLights(t);
  drawWindow(t);
  drawNeon(t);
  drawClock();
  drawRocket(t);
  drawCharms(t);
  drawWallScreens(t);
  drawBookshelf(t);
  drawShelf(t);
  drawShelfRight(t);
  drawPotion(t);
  drawGhost(t);
  drawDesk();
  drawFloor(t);
  drawServers(t);
  drawCritters(t);
  drawCRT(t);
  drawMonitor(t);
  drawSideMonitor(t);
  drawLaptop(t);
  drawDeskItems(t);
  drawProps(t);
  drawPerson(t);
  drawFireflies(t);
  drawDust(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/* ---------- bucle ---------- */
const STEP = 1000 / 24;
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (paused) { last = now; return; }
  const dt = now - last;
  if (dt < STEP) return;
  last = now - (dt % STEP);
  animT += Math.min(dt, 100) / 1000;
  draw(animT);
}

function setBtn() {
  btn.textContent = paused ? 'Resume animation' : 'Pause animation';
  btn.setAttribute('aria-pressed', String(paused));
}
btn.addEventListener('click', () => { paused = !paused; setBtn(); });

cv.addEventListener('pointerdown', ev => {
  const b = cv.getBoundingClientRect();
  const x = (ev.clientX - b.left) / b.width * W - OX;
  const y = (ev.clientY - b.top) / b.height * H - OY;
  for (const k of Object.keys(hit)) {
    const h = hit[k];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { react[k] = animT; break; }
  }
  if (paused) draw(animT);
});

setBtn();
applySize(setupSize());
if (typeof ResizeObserver === 'function') {
  new ResizeObserver(() => { const n = setupSize(); if (n !== S) { applySize(n); draw(animT); } }).observe(cv);
}
draw(animT);
requestAnimationFrame(frame);
})();

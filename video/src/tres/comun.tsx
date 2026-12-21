/**
 * Piezas comunes de las escenas 3D: azar fijo, texturas dibujadas en canvas, cámara, letreros y etiquetas.
 * Todo se dibuja por código (sin modelos ni imágenes descargadas) para que el video salga igual en cada render.
 */
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree, type ThreeElements } from "@react-three/fiber";
import { continueRender, delayRender, spring } from "remotion";
import { FUENTE } from "../fuente";
import { FPS } from "../guion";

/** Números al azar pero siempre iguales (el video debe salir idéntico en cada render). */
export function azar(semilla: number) {
  return () => {
    semilla |= 0; semilla = (semilla + 0x6d2b79f5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const entre = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
export const suaveS = (x: number) => x * x * (3 - 2 * x);

/**
 * Parpadeo (1 = ojo abierto). Cierra rápido acelerando (ease-in) y abre frenando (ease-out),
 * como un párpado de verdad; antes era un salto de abierto a cerrado.
 */
export const parpadeo = (t: number, periodo = 2.9) => {
  const u = t % periodo;
  if (u < 0.06) { const x = u / 0.06; return 1 - 0.85 * x * x; }
  if (u < 0.17) { const x = (u - 0.06) / 0.11; return 0.15 + 0.85 * (1 - (1 - x) ** 3); }
  return 1;
};

/** Rebote de entrada (0→1) que empieza en `desde` segundos. */
export const resorte = (t: number, desde: number, damping = 10, stiffness = 150) =>
  spring({ frame: Math.max(0, (t - desde) * FPS), fps: FPS, config: { damping, stiffness } });

// ---------- materiales ----------

export const low = (color: string) => <meshStandardMaterial color={color} flatShading roughness={0.9} />;
export const suave = (color: string, rugoso = 0.8) => <meshStandardMaterial color={color} roughness={rugoso} />;

function lienzo(ancho: number, alto: number) {
  const c = document.createElement("canvas");
  c.width = ancho; c.height = alto;
  return [c, c.getContext("2d")!] as const;
}

function textura(c: HTMLCanvasElement, repetir?: [number, number]) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repetir) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repetir); }
  return t;
}

/** Manchas radiales suaves sobre un lienzo. */
function manchas(ctx: CanvasRenderingContext2D, r: () => number, n: number, ancho: number, alto: number,
  colores: string[], radio: [number, number], alfa: number, yRango: [number, number] = [0, 1]) {
  for (let i = 0; i < n; i++) {
    const x = r() * ancho, y = (yRango[0] + r() * (yRango[1] - yRango[0])) * alto;
    const rad = radio[0] + r() * (radio[1] - radio[0]);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const col = colores[Math.floor(r() * colores.length)];
    g.addColorStop(0, `rgba(${col},${alfa})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

// ---------- texturas ----------

/** Degradado vertical (cielos, paredes). Arriba del lienzo = arriba de la esfera. */
export function texturaDegradado(paradas: [number, string][]) {
  const [c, ctx] = lienzo(4, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  paradas.forEach(([o, col]) => g.addColorStop(o, col));
  ctx.fillStyle = g; ctx.fillRect(0, 0, 4, 512);
  return textura(c);
}

export function texturaPasto() {
  const [c, ctx] = lienzo(512, 512);
  ctx.fillStyle = "#86c766"; ctx.fillRect(0, 0, 512, 512);
  manchas(ctx, azar(21), 160, 512, 512, ["120,190,90", "150,212,110"], [20, 90], 0.55);
  return textura(c, [8, 8]);
}

export function texturaMadera(base = "#b07a4a", veta = "120,70,35") {
  const [c, ctx] = lienzo(1024, 256);
  ctx.fillStyle = base; ctx.fillRect(0, 0, 1024, 256);
  const r = azar(31);
  for (let i = 0; i < 70; i++) {
    const y = r() * 256, fase = r() * 6;
    ctx.strokeStyle = `rgba(${veta},${0.12 + r() * 0.2})`; ctx.lineWidth = 1 + r() * 3;
    ctx.beginPath();
    for (let x = 0; x <= 1024; x += 16) ctx.lineTo(x, y + Math.sin(x / 140 + fase) * 6);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) ctx.fillRect(0, i * 51.2, 1024, 2); // tablas
  return textura(c, [1, 1]);
}

export function texturaNebulosa() {
  const [c, ctx] = lienzo(2048, 1024);
  ctx.fillStyle = "#050620"; ctx.fillRect(0, 0, 2048, 1024);
  manchas(ctx, azar(17), 30, 2048, 1024, ["88,60,170", "40,90,170", "150,60,140", "30,120,150"], [120, 540], 0.22, [0.25, 0.8]);
  return textura(c);
}

export function texturaBrillo(color: string, rayos = 0) {
  const [c, ctx] = lienzo(512, 512);
  const g = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
  g.addColorStop(0, color); g.addColorStop(0.25, color + "99"); g.addColorStop(1, color + "00");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < rayos; i++) {
    ctx.save(); ctx.translate(256, 256); ctx.rotate((i / rayos) * Math.PI * 2);
    const gr = ctx.createLinearGradient(0, 0, 250, 0);
    gr.addColorStop(0, color + "88"); gr.addColorStop(1, color + "00");
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(250, 0); ctx.lineTo(0, 3); ctx.fill();
    ctx.restore();
  }
  return new THREE.CanvasTexture(c);
}

export type NombrePlaneta = "venus" | "tierra" | "marte" | "mercurio" | "jupiter" | "luna";

/** Colores de cada planeta: superficie, atmósfera (o null) y tamaño relativo. */
export const PLANETAS: Record<NombrePlaneta, { atmosfera: string | null; radio: number; color: string }> = {
  mercurio: { atmosfera: null, radio: 0.38, color: "#a8a29e" },
  venus: { atmosfera: "#ffd9a0", radio: 0.95, color: "#e9c88c" },
  tierra: { atmosfera: "#7cc4ff", radio: 1, color: "#3b82f6" },
  marte: { atmosfera: "#ffb38a", radio: 0.53, color: "#c8643c" },
  jupiter: { atmosfera: "#ffe2bd", radio: 2.2, color: "#d6a877" },
  luna: { atmosfera: null, radio: 0.27, color: "#bdbdbd" },
};

export function texturaPlaneta(nombre: NombrePlaneta) {
  const [c, ctx] = lienzo(1024, 512);
  const r = azar(nombre.length * 7 + 3);
  const fondo = (paradas: [number, string][]) => {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    paradas.forEach(([o, col]) => g.addColorStop(o, col));
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);
  };
  const bandas = (n: number, colores: string[], alto: [number, number], ondas: number, v = 0) => {
    for (let i = 0; i < n; i++) {
      const y = r() * 512, h = alto[0] + r() * (alto[1] - alto[0]), fase = r() * 6;
      ctx.fillStyle = `rgba(${colores[Math.floor(r() * colores.length)]},${0.08 + r() * 0.18})`;
      ctx.beginPath();
      for (let x = 0; x <= 1024; x += 16) ctx.lineTo(x, y + Math.sin(x / 110 + fase) * ondas + Math.abs(((x / 1024) * 4) % 2 - 1) * v);
      for (let x = 1024; x >= 0; x -= 16) ctx.lineTo(x, y + h + Math.sin(x / 80 + fase * 2) * ondas * 0.6 + Math.abs(((x / 1024) * 4) % 2 - 1) * v);
      ctx.fill();
    }
  };
  if (nombre === "venus") {
    fondo([[0, "#d9b278"], [0.25, "#efd29a"], [0.5, "#f6e2b3"], [0.75, "#e8c487"], [1, "#cfa264"]]);
    manchas(ctx, r, 40, 1024, 512, ["255,244,214", "185,128,66"], [40, 180], 0.22, [0.1, 0.9]);
    bandas(90, ["255,240,205", "176,120,60"], [4, 26], 16, 26);
  } else if (nombre === "tierra") {
    fondo([[0, "#e8f4ff"], [0.08, "#2563eb"], [0.5, "#1e5fd6"], [0.92, "#2563eb"], [1, "#e8f4ff"]]);
    // continentes: manchas verdes y cafés
    for (let i = 0; i < 9; i++) {
      const x = r() * 1024, y = 110 + r() * 290;
      for (let j = 0; j < 14; j++) {
        ctx.fillStyle = j % 4 ? "#4fa64a" : "#b58b52";
        ctx.beginPath(); ctx.ellipse(x + (r() - 0.5) * 140, y + (r() - 0.5) * 90, 20 + r() * 50, 14 + r() * 34, r() * 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    // nubes
    manchas(ctx, r, 70, 1024, 512, ["255,255,255"], [14, 50], 0.55, [0.08, 0.92]);
  } else if (nombre === "marte") {
    fondo([[0, "#f3e1d6"], [0.07, "#c8643c"], [0.5, "#b9542f"], [0.93, "#c8643c"], [1, "#f3e1d6"]]);
    manchas(ctx, r, 60, 1024, 512, ["120,45,25", "230,140,90"], [20, 110], 0.35, [0.1, 0.9]);
  } else if (nombre === "jupiter") {
    fondo([[0, "#c9a27a"], [0.5, "#f1dcc0"], [1, "#c09068"]]);
    bandas(60, ["196,120,70", "250,235,215", "150,90,55"], [10, 40], 6);
    ctx.fillStyle = "rgba(190,80,50,0.8)"; ctx.beginPath(); ctx.ellipse(640, 330, 60, 30, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    fondo([[0, "#9a9692"], [0.5, nombre === "luna" ? "#c9c6c1" : "#b0aaa3"], [1, "#9a9692"]]);
    for (let i = 0; i < 120; i++) { // cráteres
      const x = r() * 1024, y = 40 + r() * 432, rad = 3 + r() * 22;
      ctx.fillStyle = "rgba(80,76,72,0.35)"; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.beginPath(); ctx.arc(x - rad * 0.2, y - rad * 0.2, rad * 0.75, 0, Math.PI * 2); ctx.fill();
    }
  }
  const t = textura(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

// ---------- Tierra con continentes reales (simplificados) ----------

const CONTINENTES: [number, number][][] = [
  // Norteamérica
  [[-168,66],[-162,70],[-140,70],[-125,70],[-110,73],[-95,72],[-80,73],[-75,62],[-65,60],[-60,53],[-56,48],[-66,45],[-70,42],[-76,38],[-76,35],[-81,31],[-80,26],[-82,25],[-84,30],[-90,30],[-97,27],[-97,22],[-92,18],[-87,21],[-88,16],[-83,10],[-79,9],[-81,8],[-86,12],[-92,15],[-97,16],[-105,20],[-110,24],[-112,30],[-117,32],[-121,35],[-124,40],[-124,46],[-127,50],[-134,57],[-140,60],[-150,60],[-158,57],[-165,60]],
  // Groenlandia
  [[-55,60],[-44,60],[-40,65],[-22,70],[-20,78],[-30,83],[-55,82],[-70,78],[-60,75],[-55,68]],
  // Sudamérica
  [[-80,9],[-75,11],[-63,10],[-52,5],[-50,0],[-44,-2],[-35,-6],[-37,-12],[-40,-22],[-48,-26],[-53,-34],[-58,-38],[-65,-42],[-68,-50],[-70,-55],[-75,-50],[-74,-42],[-72,-30],[-71,-18],[-76,-14],[-81,-5],[-80,0],[-78,7]],
  // África
  [[-17,21],[-16,28],[-10,30],[-6,36],[10,37],[11,33],[20,31],[32,31],[34,28],[39,18],[43,12],[51,12],[46,2],[40,-5],[40,-15],[35,-22],[33,-27],[27,-34],[20,-35],[17,-29],[12,-18],[13,-8],[9,-1],[9,4],[3,6],[-8,4],[-13,8],[-17,14]],
  // Europa
  [[-10,36],[-9,43],[-2,44],[-5,48],[2,51],[5,53],[9,57],[5,58],[5,62],[14,68],[22,71],[30,70],[40,68],[45,68],[60,70],[60,55],[50,45],[40,42],[30,41],[26,40],[23,36],[20,40],[16,38],[15,41],[12,44],[8,44],[3,43],[0,39],[-6,36]],
  // Asia
  [[26,40],[36,36],[35,32],[43,13],[52,16],[57,22],[60,25],[67,25],[73,20],[77,8],[80,14],[87,22],[92,22],[98,16],[98,8],[103,1],[104,10],[109,12],[108,21],[117,23],[122,30],[121,38],[126,40],[129,35],[132,43],[140,48],[141,53],[136,55],[143,59],[156,57],[162,61],[178,65],[180,69],[160,70],[140,72],[113,74],[100,78],[80,73],[70,73],[60,70],[60,55],[50,45],[45,41],[40,42]],
  // Australia
  [[114,-22],[114,-34],[117,-35],[123,-34],[131,-31],[138,-35],[140,-38],[147,-38],[150,-37],[153,-28],[153,-25],[146,-19],[142,-11],[136,-12],[131,-11],[126,-14],[122,-18]],
  // islas
  [[-5,50],[1,51],[0,54],[-3,59],[-6,57],[-5,54]],
  [[130,31],[135,34],[140,36],[142,40],[141,45],[139,41],[134,35]],
  [[44,-25],[47,-25],[50,-15],[49,-12],[44,-17]],
  [[109,-2],[117,-4],[119,1],[117,7],[110,2]],
  [[95,5],[106,-6],[104,-5],[98,2]],
  [[131,-1],[141,-3],[150,-10],[141,-9],[134,-4]],
  [[172,-34],[178,-38],[174,-42],[167,-46],[170,-42]],
  [[-24,64],[-14,64],[-14,66],[-22,66]],
];

/** Mapa de la Tierra (color + rugosidad) y capa de nubes aparte. */
export function texturasTierra() {
  const W = 2048, H = 1024;
  const xy = (lon: number, lat: number): [number, number] => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H];
  const r = azar(2024);
  const trazar = (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    for (const poly of CONTINENTES) {
      // borde irregular: subdivide y desplaza un poco cada tramo
      poly.forEach(([lo, la], i) => {
        const [lo2, la2] = poly[(i + 1) % poly.length];
        for (let k = 0; k < 4; k++) {
          const f = k / 4;
          const [x, y] = xy(lo + (lo2 - lo) * f, la + (la2 - la) * f);
          const j = k === 0 ? 0 : 5;
          const p: [number, number] = [x + (r() - 0.5) * j, y + (r() - 0.5) * j];
          if (i === 0 && k === 0) ctx.moveTo(...p); else ctx.lineTo(...p);
        }
      });
      ctx.closePath();
    }
  };
  const [c, ctx] = lienzo(W, H);
  // océano: más claro en el ecuador, oscuro en lo profundo
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#123a7a"); g.addColorStop(0.5, "#1c5cc0"); g.addColorStop(1, "#123a7a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  manchas(ctx, r, 60, W, H, ["20,60,140", "40,110,200"], [60, 220], 0.25);
  // aguas poco profundas junto a la costa
  trazar(ctx);
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(70,170,220,0.35)"; ctx.lineWidth = 26; ctx.stroke();
  ctx.strokeStyle = "rgba(110,200,230,0.5)"; ctx.lineWidth = 10; ctx.stroke();
  // tierra
  ctx.save();
  trazar(ctx); ctx.clip();
  ctx.fillStyle = "#4b8f3c"; ctx.fillRect(0, 0, W, H);
  // bosque denso en el ecuador y en el norte
  const zona = (lat0: number, lat1: number, color: string, a: number) => {
    const [, y0] = xy(0, lat0), [, y1] = xy(0, lat1);
    const gz = ctx.createLinearGradient(0, y0, 0, y1);
    gz.addColorStop(0, `rgba(${color},0)`); gz.addColorStop(0.5, `rgba(${color},${a})`); gz.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = gz; ctx.fillRect(0, y0, W, y1 - y0);
  };
  zona(14, -14, "30,105,40", 0.85);
  zona(70, 48, "40,90,55", 0.7);
  zona(85, 62, "150,150,120", 0.6);
  // desiertos
  const desierto = (lon: number, lat: number, rx: number, ry: number) => {
    const [x, y] = xy(lon, lat);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? "214,180,120" : "196,150,95"},${0.35 + r() * 0.3})`;
      ctx.beginPath();
      ctx.ellipse(x + (r() - 0.5) * rx * 1.4, y + (r() - 0.5) * ry * 1.2, rx * (0.4 + r() * 0.5), ry * (0.4 + r() * 0.5), r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  desierto(10, 23, 230, 70); desierto(46, 23, 90, 50); desierto(130, -25, 120, 55); desierto(100, 42, 120, 30);
  desierto(-112, 33, 50, 30); desierto(-70, -24, 20, 40); desierto(20, -24, 50, 35); desierto(65, 40, 70, 25);
  manchas(ctx, r, 260, W, H, ["40,90,40", "110,140,70", "140,120,80"], [8, 40], 0.3);
  // montañas (Andes, Himalaya, Rocosas)
  ctx.strokeStyle = "rgba(120,100,80,0.55)"; ctx.lineCap = "round";
  for (const linea of [[[-78, 5], [-75, -15], [-70, -35], [-72, -50]], [[72, 36], [85, 29], [97, 28]], [[-120, 55], [-110, 42], [-106, 34]]]) {
    ctx.lineWidth = 14; ctx.beginPath();
    linea.forEach(([lo, la], i) => (i ? ctx.lineTo(...xy(lo, la)) : ctx.moveTo(...xy(lo, la)))); ctx.stroke();
  }
  ctx.restore();
  // hielo: Antártida, Groenlandia y el Ártico
  ctx.fillStyle = "#f2f6fa";
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 32) ctx.lineTo(x, xy(0, -68 - Math.sin(x / 90) * 3 - r() * 2)[1]);
  ctx.lineTo(W, H); ctx.fill();
  ctx.save(); trazar(ctx); ctx.clip();
  const [gx, gy] = xy(-42, 73); ctx.beginPath(); ctx.ellipse(gx, gy, 70, 48, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(235,242,250,0.9)"; ctx.fillRect(0, 0, W, xy(0, 82)[1]);

  // rugosidad: el mar brilla, la tierra no
  const [cr, cxr] = lienzo(1024, 512);
  cxr.fillStyle = "#555"; cxr.fillRect(0, 0, 1024, 512);
  cxr.scale(0.5, 0.5); trazar(cxr); cxr.fillStyle = "#f2f2f2"; cxr.fill();

  // nubes
  const [cn, cxn] = lienzo(W, H);
  const rn = azar(77);
  for (let i = 0; i < 70; i++) { // remolinos y frentes
    const x = rn() * W, y = H * (0.15 + rn() * 0.7);
    const largo = 80 + rn() * 260, inc = (rn() - 0.5) * 0.6;
    for (let j = 0; j < 18; j++) {
      const f = j / 18;
      cxn.fillStyle = `rgba(255,255,255,${0.1 + rn() * 0.25})`;
      const ex = (x + f * largo) % W, ey = y + Math.sin(f * 5 + i) * 14 + f * largo * inc, rx = 10 + rn() * 34, ry = 5 + rn() * 14;
      for (const dx of [-W, 0, W]) { cxn.beginPath(); cxn.ellipse(ex + dx, ey, rx, ry, inc, 0, Math.PI * 2); cxn.fill(); }
    }
  }
  for (let i = 0; i < 6; i++) { // ciclones
    const x = rn() * W, y = H * (rn() > 0.5 ? 0.3 : 0.68), sent = y < H / 2 ? 1 : -1;
    for (let a = 0; a < 14; a += 0.12) {
      const rad = 4 + a * 5;
      cxn.fillStyle = `rgba(255,255,255,${0.18 * (1 - a / 14) + 0.05})`;
      for (const dx of [-W, 0, W]) { cxn.beginPath(); cxn.arc(x + dx + Math.cos(a * sent) * rad, y + Math.sin(a * sent) * rad * 0.7, 6 + a * 0.9, 0, Math.PI * 2); cxn.fill(); }
    }
  }
  const mapa = textura(c); mapa.wrapS = THREE.RepeatWrapping;
  const rug = new THREE.CanvasTexture(cr); rug.wrapS = THREE.RepeatWrapping;
  const nubes = textura(cn); nubes.wrapS = THREE.RepeatWrapping;
  return { mapa, rug, nubes };
}

// ---------- texto ----------

type OpcTexto = { fondo?: string; color: string; borde?: string; ancho: number; alto: number; tam: number };

function dibujarTexto(c: HTMLCanvasElement, lineas: string[], o: OpcTexto) {
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, o.ancho, o.alto);
  if (o.fondo) { ctx.fillStyle = o.fondo; ctx.fillRect(0, 0, o.ancho, o.alto); }
  // achica la letra hasta que la línea más larga quepa con margen
  let tam = o.tam;
  ctx.font = `${tam}px ${FUENTE}`;
  const maximo = Math.max(...lineas.map((l) => ctx.measureText(l).width));
  if (maximo > o.ancho * 0.86) tam = Math.floor(tam * (o.ancho * 0.86) / maximo);
  const altoTotal = tam * 1.1 * lineas.length;
  if (altoTotal > o.alto * 0.86) tam = Math.floor(tam * (o.alto * 0.86) / altoTotal);
  ctx.font = `${tam}px ${FUENTE}`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const paso = tam * 1.1;
  lineas.forEach((l, i) => {
    const y = o.alto / 2 + (i - (lineas.length - 1) / 2) * paso;
    if (o.borde) { ctx.lineWidth = tam * 0.18; ctx.strokeStyle = o.borde; ctx.lineJoin = "round"; ctx.strokeText(l, o.ancho / 2, y); }
    ctx.fillStyle = o.color; ctx.fillText(l, o.ancho / 2, y);
  });
}

/** Parte un texto en 1 o 2 líneas parejas. */
export function enLineas(texto: string, maximo = 14): string[] {
  if (texto.length <= maximo || !texto.includes(" ")) return [texto];
  const ps = texto.split(" ");
  let mejor = [texto], dif = Infinity;
  for (let i = 1; i < ps.length; i++) {
    const a = ps.slice(0, i).join(" "), b = ps.slice(i).join(" ");
    if (Math.abs(a.length - b.length) < dif) { dif = Math.abs(a.length - b.length); mejor = [a, b]; }
  }
  return mejor;
}

/** Textura con texto. Se redibuja cuando la fuente termina de cargar. */
export function useTexturaTexto(lineas: string[], o: OpcTexto) {
  const clave = JSON.stringify([lineas, o]);
  const [canvas, tex] = useMemo(() => {
    const [c] = lienzo(o.ancho, o.alto);
    dibujarTexto(c, lineas, o);
    return [c, textura(c)] as const;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);
  useEffect(() => {
    const h = delayRender("fuente para texturas");
    document.fonts.load(`${o.tam}px ${FUENTE}`).catch(() => null).then(() => {
      dibujarTexto(canvas, lineas, o);
      tex.needsUpdate = true;
      continueRender(h);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvas, tex]);
  return tex;
}

/** Etiqueta flotante que siempre mira a la cámara (texto grande con borde). */
export const Etiqueta: React.FC<{
  t: number; desde: number; texto: string; p: [number, number, number]; ancho: number; color?: string; borde?: string;
}> = ({ t, desde, texto, p, ancho, color = "#ffffff", borde = "#1e1b4b" }) => {
  const tex = useTexturaTexto(enLineas(texto, 12), { color, borde, ancho: 1024, alto: 512, tam: 210 });
  const s = resorte(t, desde);
  if (s < 0.01) return null;
  return (
    <sprite position={[p[0], p[1] + Math.sin(t * 2) * 0.05, p[2]]} scale={[ancho * s, ancho * 0.5 * s, 1]} renderOrder={10}>
      <spriteMaterial map={tex} transparent depthWrite={false} depthTest={false} />
    </sprite>
  );
};

/** Letrero de madera con texto, que aparece con rebote. */
export const Letrero: React.FC<{ t: number; desde?: number; texto: string } & ThreeElements["group"]> = ({ t, desde = 0.4, texto, ...props }) => {
  const tex = useTexturaTexto(enLineas(texto, 13), { fondo: "#fff7e6", color: "#1f2937", ancho: 1024, alto: 490, tam: 160 });
  // brota del suelo en ~0,6 s y se pasa un poco (Gemini lo seguía viendo "de golpe" con solo estirarse en alto)
  const s = resorte(t, desde, 9, 55);
  const tambaleo = Math.sin(t * 6) * 0.04 * (1 - entre(t, desde, desde + 1.5));
  return (
    <group {...props}>
      <group rotation={[0, 0, tambaleo]} scale={[0.6 + 0.4 * s, Math.max(0.001, s), 1]}>
        {[-0.95, 0.95].map((x) => (
          <mesh key={x} position={[x, 0.8, 0]} castShadow><cylinderGeometry args={[0.07, 0.08, 1.6, 10]} />{suave("#7a4b2d")}</mesh>
        ))}
        <mesh position={[0, 1.75, 0]} castShadow><boxGeometry args={[2.45, 1.3, 0.12]} />{suave("#a86a3d", 0.75)}</mesh>
        <mesh position={[0, 1.75, 0.065]}>
          <planeGeometry args={[2.2, 1.05]} />
          <meshStandardMaterial map={tex} roughness={0.8} />
        </mesh>
        {[[-1.1, 2.3], [1.1, 2.3], [-1.1, 1.2], [1.1, 1.2]].map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0.07]}><sphereGeometry args={[0.035, 8, 6]} /><meshStandardMaterial color="#c9c9c9" metalness={0.8} roughness={0.3} /></mesh>
        ))}
      </group>
    </group>
  );
};

// ---------- cámara, cielo y espacio ----------

export const Camara: React.FC<{ pos: [number, number, number]; mira: [number, number, number]; fov?: number; t?: number }> = ({ pos, mira, fov = 40, t = 0 }) => {
  const { camera } = useThree();
  // leve movimiento de "cámara en mano" para que no se vea robótico
  camera.position.set(pos[0] + Math.sin(t * 0.9) * 0.05, pos[1] + Math.sin(t * 1.3 + 1) * 0.04, pos[2]);
  (camera as THREE.PerspectiveCamera).fov = fov;
  camera.lookAt(...mira);
  camera.updateProjectionMatrix();
  return null;
};

export const Cielo: React.FC<{ paradas: [number, string][]; radio?: number }> = ({ paradas, radio = 70 }) => {
  const tex = useMemo(() => texturaDegradado(paradas), [JSON.stringify(paradas)]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <mesh>
      <sphereGeometry args={[radio, 32, 16]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

function estrellasEnEsfera(n: number, semilla: number) {
  const r = azar(semilla);
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1), d = 40 + r() * 15;
    pos.set([d * Math.sin(ph) * Math.cos(th), d * Math.cos(ph), d * Math.sin(ph) * Math.sin(th)], i * 3);
  }
  return pos;
}

/** Fondo espacial: nebulosa + estrellas que titilan. */
export const FondoEspacio: React.FC<{ t: number }> = ({ t }) => {
  const nebulosa = useMemo(() => texturaNebulosa(), []);
  const chicas = useMemo(() => estrellasEnEsfera(1800, 11), []);
  const grandes = useMemo(() => estrellasEnEsfera(160, 12), []);
  return (
    <>
      <mesh>
        <sphereGeometry args={[60, 48, 24]} />
        <meshBasicMaterial map={nebulosa} side={THREE.BackSide} depthWrite={false} toneMapped={false} />
      </mesh>
      <points>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[chicas, 3]} /></bufferGeometry>
        <pointsMaterial size={0.1} color="#dfe8ff" sizeAttenuation />
      </points>
      <points>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[grandes, 3]} /></bufferGeometry>
        <pointsMaterial size={0.26} color="#fff6dd" sizeAttenuation transparent opacity={0.75 + 0.25 * Math.sin(t * 5)} />
      </points>
    </>
  );
};

/** Brillo de atmósfera en el borde de un planeta. */
export const Atmosfera: React.FC<{ radio: number; color: string; fuerza?: number }> = ({ radio, color, fuerza = 1 }) => {
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, fuerza: { value: fuerza } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 color; uniform float fuerza; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.6) * fuerza; gl_FragColor = vec4(color * f, f); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }), [color, fuerza]);
  return <mesh scale={1.07}><sphereGeometry args={[radio, 64, 48]} /><primitive object={material} attach="material" /></mesh>;
};

/** Planeta con su textura y atmósfera. giro: radianes ya calculados (negativo = al revés). */
export const Planeta: React.FC<{ nombre: NombrePlaneta; radio: number; giro: number } & ThreeElements["group"]> = ({ nombre, radio, giro, ...props }) => {
  const tex = useMemo(() => (nombre === "tierra" ? null : texturaPlaneta(nombre)), [nombre]);
  const tierra = useMemo(() => (nombre === "tierra" ? texturasTierra() : null), [nombre]);
  const atm = PLANETAS[nombre].atmosfera;
  return (
    <group {...props}>
      <mesh rotation={[0, giro + (tierra ? 2.4 : 0), 0]} castShadow receiveShadow>
        <sphereGeometry args={[radio, 96, 64]} />
        {tierra
          ? <meshStandardMaterial map={tierra.mapa} roughnessMap={tierra.rug} roughness={1} metalness={0.05} />
          : <meshStandardMaterial map={tex} roughness={0.95} />}
      </mesh>
      {tierra && (
        <mesh rotation={[0, giro * 1.12 + 2.8, 0]}>
          <sphereGeometry args={[radio * 1.012, 96, 64]} />
          <meshStandardMaterial map={tierra.nubes} transparent depthWrite={false} roughness={1} />
        </mesh>
      )}
      {atm && <Atmosfera radio={radio} color={atm} fuerza={1.4} />}
    </group>
  );
};

/** Sol: esfera brillante con rayos y halo. */
export const Sol: React.FC<{ radio?: number; halo?: number } & ThreeElements["group"]> = ({ radio = 1.4, halo = 10, ...props }) => {
  const rayos = useMemo(() => texturaBrillo("#ffd27a", 14), []);
  const naranja = useMemo(() => texturaBrillo("#ff9d4d"), []);
  return (
    <group {...props}>
      <mesh><sphereGeometry args={[radio, 32, 24]} /><meshBasicMaterial color="#fff6d8" toneMapped={false} /></mesh>
      <sprite scale={[halo, halo, 1]}><spriteMaterial map={rayos} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
      <sprite scale={[halo * 2.1, halo * 2.1, 1]}><spriteMaterial map={naranja} transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
    </group>
  );
};

/** Flecha curva alrededor de un planeta que muestra hacia dónde gira. */
export const FlechaGiro: React.FC<{ radio: number; t: number; reves?: boolean; color?: string; inclinacion?: number }> = ({ radio, t, reves, color = "#facc15", inclinacion = 0.25 }) => {
  const a = (t * 0.9) % (Math.PI * 2);
  return (
    <group rotation={[inclinacion, reves ? -a : a, 0]} scale={reves ? [1, 1, 1] : [1, 1, -1]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radio, radio * 0.026, 12, 96, Math.PI * 0.9]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
      </mesh>
      <mesh position={[radio, 0, 0]} rotation={[0, 0, Math.PI]}>
        <coneGeometry args={[radio * 0.087, radio * 0.225, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
      </mesh>
    </group>
  );
};

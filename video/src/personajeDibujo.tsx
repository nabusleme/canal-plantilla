/**
 * Dibujo del personaje armado por piezas (sin depender del canal: recibe colores y aspecto).
 * Copia del archivo de la plantilla (video/src/personajeDibujo.tsx): si cambias uno, cambia el otro.
 */
import React, { useId } from "react";

/** Postura del personaje en un cuadro. Ángulos en grados, desplazamientos en px del dibujo (400x500). */
export type Pose = {
  cuerpoY: number; // desplazamiento vertical de todo el personaje (negativo = arriba)
  escalaX: number; // aplastar / estirar (1 = normal)
  escalaY: number;
  cabeza: number; // inclinación de la cabeza
  cabezaY: number;
  ojos: number; // 1 = abiertos, 0.1 = cerrados
  ojosTam: number; // tamaño de los ojos (1 = normal, >1 = sorprendido)
  ojosFelices: boolean; // ojos cerrados en forma de ^ ^
  miradaX: number; // desplazamiento horizontal de la mirada (px)
  boca: number; // 0 = sonrisa cerrada, 1 = muy abierta
  brazoIzq: number;
  brazoDer: number;
  saludo: number | null; // si no es null, muestra el brazo levantado con ese ángulo
  piernaIzq: number;
  piernaDer: number;
  cola: number; // vaivén de la bufanda, la capa y la cola
  sombra: number; // escala de la sombra
};

export const POSE_BASE: Pose = {
  cuerpoY: 0, escalaX: 1, escalaY: 1, cabeza: 0, cabezaY: 0, ojos: 1, ojosTam: 1, ojosFelices: false, miradaX: 0, boca: 0,
  brazoIzq: 0, brazoDer: 0, saludo: null, piernaIzq: 0, piernaDer: 0, cola: 0, sombra: 1,
};

/** Las piezas que se pueden elegir (canal.json → "personaje": { "aspecto": { ... } }). */
export const PIEZAS = {
  piel: {
    blanco: "#ffffff", crema: "#fef3c7", amarillo: "#fde68a", naranjo: "#fdba74", durazno: "#fecaca",
    rosado: "#fbcfe8", lila: "#ddd6fe", celeste: "#bae6fd", azul: "#93c5fd", menta: "#bbf7d0",
    verde: "#86efac", gris: "#d4d4d8", canela: "#e9c9a6", chocolate: "#b08463",
  },
  cuerpo: { negro: "Negro", color: "Del color del canal", piel: "Igual que la cabeza", rayas: "A rayas" },
  forma: { redonda: "Redonda", alta: "Alta", ancha: "Ancha", cuadrada: "Cuadrada", gota: "Gota" },
  orejas: {
    ninguna: "Nada", gato: "Gato", oso: "Oso", conejo: "Conejo", perro: "Perro", raton: "Ratón",
    duende: "Duende", cuernos: "Cuernitos",
  },
  sombrero: {
    gorro: "Gorro de lana", gorra: "Gorra", corona: "Corona", copa: "Sombrero de copa", mago: "Mago",
    vaquero: "Vaquero", lazo: "Lazo", flor: "Flor", copete: "Copete", auriculares: "Audífonos",
    antena: "Antena", ninguno: "Nada",
  },
  ojos: {
    normales: "Normales", grandes: "Grandes", brillantes: "Brillantes", puntos: "Puntitos",
    dormilones: "Dormilones", ciclope: "Un ojo",
  },
  nariz: { nada: "Nada", boton: "Botón", gato: "Gatito", perro: "Perrito", cerdito: "Cerdito", pico: "Pico" },
  cara: {
    nada: "Nada", lentes: "Lentes", sol: "Lentes de sol", pecas: "Pecas", bigote: "Bigote",
    parche: "Parche", colmillos: "Colmillos",
  },
  accesorio: {
    bufanda: "Bufanda", mono: "Corbatín", corbata: "Corbata", collar: "Cascabel", panuelo: "Pañuelo",
    medalla: "Medalla", capa: "Capa", ninguno: "Nada",
  },
  cola: { ninguna: "Nada", gato: "Gato", perro: "Perro", conejo: "Pompón", zorro: "Zorro", dragon: "Dragón" },
} as const;

export type Aspecto = { [K in keyof typeof PIEZAS]: keyof (typeof PIEZAS)[K] };

export const ASPECTO_BASE: Aspecto = {
  piel: "blanco", cuerpo: "negro", forma: "redonda", orejas: "ninguna", sombrero: "gorro", ojos: "normales",
  nariz: "nada", cara: "nada", accesorio: "bufanda", cola: "ninguna",
};

/** Acepta lo que venga de canal.json y descarta valores desconocidos. */
export function leerAspecto(x: unknown): Aspecto {
  const a = { ...((x ?? {}) as Record<string, string>) };
  // versión anterior: las orejitas eran un "sombrero"
  if (a.sombrero === "orejas") {
    a.sombrero = "ninguno";
    a.orejas ??= "gato";
  }
  const r = {} as Record<string, string>;
  for (const k of Object.keys(PIEZAS) as (keyof Aspecto)[])
    r[k] = typeof a[k] === "string" && a[k] in PIEZAS[k] ? a[k] : (ASPECTO_BASE[k] as string);
  return r as Aspecto;
}

/** Un personaje al azar (las opciones "nada" salen menos, para que tenga gracia). */
export function aspectoAlAzar(): Aspecto {
  const r = {} as Record<string, string>;
  for (const k of Object.keys(PIEZAS) as (keyof Aspecto)[]) {
    let ids = Object.keys(PIEZAS[k]);
    const vacio = ids.find((i) => i === "nada" || i === "ninguno" || i === "ninguna");
    if (vacio && Math.random() < 0.6) ids = ids.filter((i) => i !== vacio);
    r[k] = ids[Math.floor(Math.random() * ids.length)];
  }
  return r as Aspecto;
}

export type ColoresPersonaje = { principal: string; oscuro: string; medio: string; acento: string };

const TINTA = "#1a1a1a";
const ROSA = "#f9a8b8";
const DORADO = "#facc15";
const rot = (a: number, x: number, y: number) => `rotate(${a} ${x} ${y})`;
const escalar = (sx: number, sy: number, x: number, y: number) =>
  `translate(${x} ${y}) scale(${sx} ${sy}) translate(${-x} ${-y})`;
const linea = { fill: "none", stroke: TINTA, strokeWidth: 6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const borde = { stroke: TINTA, strokeWidth: 6, strokeLinejoin: "round" } as const;

/** Estrella de 5 puntas centrada en (x, y). */
function estrella(x: number, y: number, r: number) {
  const p: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const d = i % 2 ? r * 0.45 : r;
    p.push(`${(x + d * Math.cos(a)).toFixed(1)} ${(y + d * Math.sin(a)).toFixed(1)}`);
  }
  return `M${p.join(" L")} Z`;
}

const FORMAS = {
  redonda: { rx: 92, ry: 85 }, alta: { rx: 80, ry: 98 }, ancha: { rx: 106, ry: 78 },
  cuadrada: { rx: 90, ry: 82 }, gota: { rx: 94, ry: 84 },
};

const CUERPO = "M200 290 C248 290 272 320 274 372 C276 420 250 434 200 434 C150 434 124 420 126 372 C128 320 152 290 200 290 Z";

export const PersonajeDibujo: React.FC<{
  pose: Pose; colores: ColoresPersonaje; aspecto?: Aspecto; style?: React.CSSProperties;
}> = ({ pose: p, colores, aspecto: a = ASPECTO_BASE, style }) => {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const { principal: AZUL, oscuro: AZUL_OSC, medio: AZUL_CLARO, acento } = colores;
  const piel = PIEZAS.piel[a.piel];
  const mano = { fill: piel, stroke: TINTA, strokeWidth: 5 };
  const { rx, ry } = FORMAS[a.forma];
  const k = rx / 92; // ancho de la cabeza respecto de la redonda
  // lo que va sobre la cabeza se dibujó para la cabeza redonda (borde superior en y=115)
  const sobreCabeza = `translate(0 ${200 - ry - 115}) ${escalar(k, 1, 200, 180)}`;
  const bocaAbierta = p.boca > 0.08;
  const colorCuerpo = { negro: TINTA, color: AZUL, piel, rayas: AZUL }[a.cuerpo];
  const ciclope = a.ojos === "ciclope";
  const ojosX = ciclope ? [200] : [168, 232];
  const bajarBoca = a.nariz === "pico" ? 8 : a.cara === "bigote" || a.nariz === "cerdito" ? 6 : 0;

  const cola = () => {
    const t = rot(p.cola * 0.8, 262, 410);
    const trazo = (d: string, ancho: number) => (
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} stroke={TINTA} strokeWidth={ancho + 11} />
        <path d={d} stroke={colorCuerpo} strokeWidth={ancho} />
      </g>
    );
    switch (a.cola) {
      case "gato": return <g transform={t}>{trazo("M250 412 Q322 424 318 364 Q315 334 338 320", 13)}</g>;
      case "perro": return <g transform={t}>{trazo("M250 405 Q296 396 304 352", 18)}</g>;
      case "conejo": return <circle cx={282} cy={414} r={21} fill="#fff" {...borde} transform={t} />;
      case "zorro": return (
        <g transform={t} {...borde}>
          <path fill={piel} d="M252 424 Q330 444 346 372 Q352 330 322 306 Q334 356 304 378 Q282 394 252 396 Z" />
          <path fill="#fff" d="M322 306 Q352 330 346 372 Q336 352 316 342 Q330 326 322 306 Z" />
        </g>
      );
      case "dragon": return (
        <g transform={t}>
          {trazo("M250 414 Q330 428 340 374", 14)}
          <g fill={acento} {...borde} strokeWidth={5}>
            <path d="M286 410 L300 390 L308 414 Z" />
            <path d="M314 404 L334 390 L332 414 Z" />
            <path d="M326 380 L342 340 L356 382 Z" />
          </g>
        </g>
      );
      default: return null;
    }
  };

  const cabeza = (props: React.SVGProps<SVGPathElement & SVGEllipseElement & SVGRectElement>) => {
    if (a.forma === "cuadrada")
      return <rect x={200 - rx} y={200 - ry} width={rx * 2} height={ry * 2} rx={36} {...props} />;
    if (a.forma === "gota")
      return <path d="M200 116 C264 116 296 196 294 238 C292 274 252 284 200 284 C148 284 108 274 106 238 C104 196 136 116 200 116 Z" {...props} />;
    return <ellipse cx={200} cy={200} rx={rx} ry={ry} {...props} />;
  };

  const ojos = () => {
    if (p.ojosFelices)
      return (
        <g>
          {ciclope ? <path {...linea} strokeWidth={7} d="M178 218 Q200 194 222 218" /> : (
            <>
              <path {...linea} d="M156 218 Q168 202 180 218" />
              <path {...linea} d="M220 218 Q232 202 244 218" />
            </>
          )}
        </g>
      );
    return (
      <g transform={`translate(${p.miradaX} 0)`}>
        {ojosX.map((x) => (
          <g key={x} transform={escalar(p.ojosTam, p.ojosTam * p.ojos, x, 214)}>
            {a.ojos === "normales" && (<>
              <ellipse cx={x} cy={214} rx={11} ry={15} fill={TINTA} />
              <circle cx={x - 4} cy={208} r={4} fill="#fff" />
            </>)}
            {a.ojos === "grandes" && (<>
              <ellipse cx={x} cy={212} rx={16} ry={21} fill={TINTA} />
              <circle cx={x - 5} cy={204} r={6} fill="#fff" />
              <circle cx={x + 5} cy={220} r={2.5} fill="#fff" />
            </>)}
            {a.ojos === "brillantes" && (<>
              <ellipse cx={x} cy={212} rx={15} ry={20} fill={TINTA} />
              <ellipse cx={x} cy={217} rx={10} ry={12} fill={AZUL} />
              <circle cx={x - 5} cy={204} r={6} fill="#fff" />
              <circle cx={x + 6} cy={221} r={3} fill="#fff" />
            </>)}
            {a.ojos === "puntos" && <circle cx={x} cy={216} r={7.5} fill={TINTA} />}
            {a.ojos === "dormilones" && (<>
              <ellipse cx={x} cy={216} rx={13} ry={13} fill={TINTA} />
              <circle cx={x - 4} cy={221} r={3} fill="#fff" />
              <path fill={piel} d={`M${x - 16} 216 A16 16 0 0 1 ${x + 16} 216 Z`} />
              <path {...linea} strokeWidth={5} d={`M${x - 16} 216 L${x + 16} 216`} />
            </>)}
            {a.ojos === "ciclope" && (<>
              <ellipse cx={200} cy={210} rx={30} ry={32} fill="#fff" stroke={TINTA} strokeWidth={5} />
              <ellipse cx={200} cy={213} rx={14} ry={17} fill={TINTA} />
              <circle cx={194} cy={205} r={5} fill="#fff" />
            </>)}
          </g>
        ))}
      </g>
    );
  };

  return (
    <svg viewBox="0 -90 400 590" style={style}>
      <defs>
        <clipPath id={`cuerpo-${id}`}><path d={CUERPO} /></clipPath>
      </defs>
      <ellipse cx={200} cy={474} rx={95} ry={10} fill="#000" opacity={0.1 * p.sombra}
        transform={escalar(p.sombra, 1, 200, 474)} />

      <g transform={`translate(0 ${p.cuerpoY}) ${escalar(p.escalaX, p.escalaY, 200, 470)}`}>
        {a.accesorio === "capa" && (
          <path fill={AZUL} {...borde} strokeWidth={5} transform={rot(p.cola * 0.3, 200, 296)}
            d="M156 296 Q124 380 104 448 Q200 466 296 448 Q276 380 244 296 Z" />
        )}
        {cola()}

        <g transform={rot(p.piernaIzq, 175, 418)}>
          <rect x={163} y={410} width={24} height={50} rx={12} fill={TINTA} />
          <ellipse cx={168} cy={462} rx={30} ry={11} fill={TINTA} />
        </g>
        <g transform={rot(p.piernaDer, 225, 418)}>
          <rect x={213} y={410} width={24} height={50} rx={12} fill={TINTA} />
          <ellipse cx={232} cy={462} rx={30} ry={11} fill={TINTA} />
        </g>

        <g transform={rot(p.brazoIzq, 140, 345)}>
          <path {...linea} d="M140 345 Q115 375 122 405" />
          <circle cx={122} cy={410} r={13} {...mano} />
        </g>

        <path fill={colorCuerpo} d={CUERPO} {...(a.cuerpo === "negro" ? {} : borde)} />
        {a.cuerpo === "rayas" && (
          <g clipPath={`url(#cuerpo-${id})`} fill={AZUL_OSC}>
            {[318, 350, 382, 414].map((y) => <rect key={y} x={110} y={y} width={180} height={14} />)}
          </g>
        )}
        {a.cuerpo === "rayas" && <path fill="none" d={CUERPO} {...borde} />}
        {(a.cuerpo === "piel" || a.cuerpo === "color") && (
          <ellipse cx={200} cy={378} rx={42} ry={36} fill="#fff" opacity={0.35} />
        )}

        {p.saludo === null && (
          <g transform={rot(p.brazoDer, 260, 345)}>
            <path {...linea} d="M260 345 Q285 375 278 405" />
            <circle cx={278} cy={410} r={13} {...mano} />
          </g>
        )}

        {/* Accesorio del cuello */}
        {a.accesorio === "bufanda" && (
          <g>
            <g transform={rot(p.cola, 167, 300)}>
              <path fill={AZUL_OSC} d="M150 300 L184 300 L180 378 L146 372 Z" />
              <rect fill={AZUL_CLARO} x={149} y={322} width={33} height={8} transform="rotate(3 165 326)" />
              <rect fill={AZUL_CLARO} x={147} y={345} width={33} height={8} transform="rotate(3 163 349)" />
              <path fill="none" stroke={AZUL_OSC} strokeWidth={4} strokeLinecap="round"
                d="M150 373 L148 388 M158 374 L157 390 M166 376 L166 391 M174 377 L175 391" />
            </g>
            <rect fill={AZUL} x={122} y={270} width={156} height={40} rx={20} />
            <rect fill={AZUL_CLARO} x={130} y={278} width={140} height={7} rx={3.5} opacity={0.7} />
          </g>
        )}
        {a.accesorio === "corbata" && (
          <g transform={rot(p.cola * 0.4, 200, 292)}>
            <path fill={AZUL} stroke={TINTA} strokeWidth={5} strokeLinejoin="round"
              d="M193 300 L207 300 L203 312 L216 372 L200 392 L184 372 L197 312 Z" />
            <path fill={AZUL_OSC} stroke={TINTA} strokeWidth={5} strokeLinejoin="round" d="M186 284 L214 284 L208 304 L192 304 Z" />
          </g>
        )}
        {a.accesorio === "mono" && (
          <g>
            <path fill={AZUL} stroke={TINTA} strokeWidth={5} strokeLinejoin="round"
              d="M200 296 L160 274 Q150 296 160 318 Z M200 296 L240 274 Q250 296 240 318 Z" />
            <circle cx={200} cy={296} r={11} fill={AZUL_OSC} stroke={TINTA} strokeWidth={5} />
          </g>
        )}
        {a.accesorio === "collar" && (
          <g stroke={TINTA} strokeWidth={5}>
            <rect fill={AZUL} x={138} y={278} width={124} height={18} rx={9} />
            <circle fill={DORADO} cx={200} cy={308} r={15} />
            <path fill="none" strokeLinecap="round" d="M200 310 L200 320 M190 304 L210 304" strokeWidth={4} />
          </g>
        )}
        {a.accesorio === "panuelo" && (
          <g transform={rot(p.cola * 0.3, 200, 284)}>
            <path fill={AZUL} {...borde} strokeWidth={5} d="M136 280 Q200 296 264 280 L200 350 Z" />
            {[[184, 300], [214, 300], [200, 322], [168, 292], [232, 292]].map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r={4} fill="#fff" />
            ))}
          </g>
        )}
        {a.accesorio === "medalla" && (
          <g>
            <path fill="none" stroke={AZUL} strokeWidth={12} d="M176 286 L196 334 M224 286 L204 334" />
            <circle cx={200} cy={346} r={21} fill={DORADO} stroke={TINTA} strokeWidth={5} />
            <path fill="#fff" opacity={0.85} d={estrella(200, 346, 11)} />
          </g>
        )}
        {a.accesorio === "capa" && <circle cx={200} cy={294} r={10} fill={acento} stroke={TINTA} strokeWidth={5} />}

        {/* Cabeza */}
        <g transform={`translate(0 ${p.cabezaY}) ${rot(p.cabeza, 200, 285)}`}>
          {/* piezas que van detrás de la cabeza */}
          <g transform={sobreCabeza} {...borde}>
            {a.orejas === "gato" && [[-1, 140], [1, 260]].map(([l, x]) => (
              <g key={x}>
                <path fill={piel} d={`M${x - 34 * l} 150 L${x + 6 * l} 70 L${x + 40 * l} 135 Z`} />
                <path fill={ROSA} stroke="none" d={`M${x - 16 * l} 138 L${x + 4 * l} 94 L${x + 24 * l} 132 Z`} />
              </g>
            ))}
            {a.orejas === "oso" && [138, 262].map((x) => (
              <g key={x}>
                <circle cx={x} cy={128} r={32} fill={piel} />
                <circle cx={x} cy={130} r={16} fill={ROSA} stroke="none" />
              </g>
            ))}
            {a.orejas === "raton" && [124, 276].map((x) => (
              <g key={x}>
                <circle cx={x} cy={118} r={46} fill={piel} />
                <circle cx={x} cy={120} r={28} fill={ROSA} stroke="none" />
              </g>
            ))}
            {a.orejas === "conejo" && [[-1, 168], [1, 232]].map(([l, x]) => (
              <g key={x} transform={rot(l * 10, x, 130)}>
                <ellipse cx={x} cy={64} rx={22} ry={62} fill={piel} />
                <ellipse cx={x} cy={70} rx={10} ry={44} fill={ROSA} stroke="none" />
              </g>
            ))}
            {a.orejas === "cuernos" && [[-1, 152], [1, 248]].map(([l, x]) => (
              <path key={x} fill="#f5f5f4" d={`M${x - 16 * l} 132 Q${x - 6 * l} 80 ${x + 20 * l} 66 Q${x + 8 * l} 96 ${x + 16 * l} 128 Z`} />
            ))}
            {a.sombrero === "antena" && (
              <g>
                <path {...linea} d="M200 120 Q195 90 212 62" />
                <circle cx={214} cy={56} r={15} fill={acento} strokeWidth={5} />
              </g>
            )}
          </g>
          {a.orejas === "duende" && [-1, 1].map((l) => (
            <path key={l} fill={piel} {...borde}
              d={`M${200 + l * (rx - 12)} 186 L${200 + l * (rx + 46)} 156 L${200 + l * (rx - 8)} 232 Z`} />
          ))}

          {cabeza({ fill: piel, stroke: TINTA, strokeWidth: 6 })}
          {a.orejas === "perro" && [-1, 1].map((l) => (
            <ellipse key={l} cx={200 + l * (rx - 4)} cy={196} rx={24} ry={54} fill={AZUL_OSC} {...borde}
              transform={rot(-l * 14, 200 + l * (rx - 4), 150)} />
          ))}
          <ellipse cx={200 - 58 * k} cy={240} rx={15} ry={10} fill={ROSA} opacity={0.75} />
          <ellipse cx={200 + 58 * k} cy={240} rx={15} ry={10} fill={ROSA} opacity={0.75} />
          {a.cara === "pecas" && [-1, 1].map((l) => (
            <g key={l} fill="#c2410c" opacity={0.55}>
              <circle cx={200 + l * 52 * k} cy={232} r={3} />
              <circle cx={200 + l * 62 * k} cy={228} r={3} />
              <circle cx={200 + l * 60 * k} cy={238} r={3} />
            </g>
          ))}

          {ojos()}

          {a.cara === "lentes" && (
            <g fill="#fff" fillOpacity={0.18} stroke={TINTA} strokeWidth={6}>
              {ciclope ? <circle cx={200} cy={210} r={42} /> : (<>
                <circle cx={168} cy={214} r={26} />
                <circle cx={232} cy={214} r={26} />
                <path fill="none" d="M194 212 Q200 206 206 212" />
              </>)}
              <path fill="none" d={ciclope ? "M158 206 L120 200 M242 206 L280 200" : "M142 210 L120 202 M258 210 L280 202"} />
            </g>
          )}
          {a.cara === "sol" && (
            <g stroke={TINTA} strokeWidth={6} strokeLinejoin="round">
              <path fill="none" d="M120 204 L140 208 M260 208 L280 204" />
              {ciclope ? <rect x={150} y={190} width={100} height={42} rx={18} fill={TINTA} /> : (<>
                <rect x={140} y={196} width={54} height={36} rx={14} fill={TINTA} />
                <rect x={206} y={196} width={54} height={36} rx={14} fill={TINTA} />
                <path fill="none" d="M194 208 L206 208" />
              </>)}
              <path fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.6}
                d={ciclope ? "M162 200 L178 200" : "M150 204 L162 204 M216 204 L228 204"} />
            </g>
          )}
          {a.cara === "parche" && (
            <g>
              <path {...linea} strokeWidth={5} d={`M${200 - rx + 4} 176 L232 204 L${200 + rx - 2} 228`} />
              <ellipse cx={ciclope ? 200 : 232} cy={213} rx={ciclope ? 34 : 22} ry={ciclope ? 34 : 20} fill={TINTA} />
            </g>
          )}

          {/* nariz */}
          {a.nariz === "boton" && <ellipse cx={200} cy={233} rx={8} ry={6} fill="#f87171" stroke={TINTA} strokeWidth={3} />}
          {a.nariz === "gato" && (
            <g>
              <path fill={ROSA} stroke={TINTA} strokeWidth={3} strokeLinejoin="round" d="M192 229 L208 229 L200 238 Z" />
              <path {...linea} strokeWidth={3} d="M176 236 L142 228 M176 242 L142 248 M224 236 L258 228 M224 242 L258 248" />
            </g>
          )}
          {a.nariz === "perro" && (
            <g>
              <ellipse cx={200} cy={233} rx={13} ry={9} fill={TINTA} />
              <ellipse cx={196} cy={230} rx={4} ry={2.5} fill="#fff" opacity={0.7} />
            </g>
          )}
          {a.nariz === "cerdito" && (
            <g>
              <ellipse cx={200} cy={234} rx={16} ry={11} fill={ROSA} stroke={TINTA} strokeWidth={4} />
              <ellipse cx={194} cy={234} rx={2.5} ry={4} fill={TINTA} />
              <ellipse cx={206} cy={234} rx={2.5} ry={4} fill={TINTA} />
            </g>
          )}
          {a.nariz === "pico" && (
            <path fill="#fb923c" stroke={TINTA} strokeWidth={4} strokeLinejoin="round" d="M184 226 L216 226 L200 246 Z" />
          )}

          {a.cara === "bigote" && (
            <path fill={TINTA} transform={a.nariz === "pico" || a.nariz === "cerdito" ? "translate(0 6)" : undefined}
              d="M200 236 Q186 226 172 232 Q162 240 168 246 Q178 238 200 244 Q222 238 232 246 Q238 240 228 232 Q214 226 200 236 Z" />
          )}
          {/* boca (baja un poco si hay bigote, pico u hocico) */}
          <g transform={bajarBoca ? `translate(0 ${bajarBoca})` : undefined}>
            {bocaAbierta ? (
              <g transform={escalar(0.85 + 0.15 * p.boca, 0.25 + 0.85 * p.boca, 200, 246)}>
                <ellipse cx={200} cy={248} rx={13} ry={11} fill={TINTA} />
                <ellipse cx={200} cy={254} rx={8} ry={4} fill="#f87171" />
              </g>
            ) : (
              <path {...linea} strokeWidth={5} d="M186 244 Q200 258 214 244" />
            )}
            {a.cara === "colmillos" && (
              <g fill="#fff" stroke={TINTA} strokeWidth={3} strokeLinejoin="round">
                <path d="M187 247 L192 260 L197 250 Z" />
                <path d="M203 250 L208 260 L213 247 Z" />
              </g>
            )}
          </g>

          {/* Sombrero (delante) */}
          <g transform={sobreCabeza}>
            {a.sombrero === "gorro" && (
              <g>
                <path fill={AZUL} d="M112 178 Q108 110 165 92 Q215 78 262 92 Q300 70 338 58 Q345 66 334 80 Q306 110 290 140 Q293 160 288 178 Z" />
                <path fill={AZUL_OSC} opacity={0.6} d="M296 82 Q320 66 338 58 Q345 66 334 80 Q318 94 305 108 Z" />
                <circle cx={340} cy={62} r={13} fill="#fff" stroke={TINTA} strokeWidth={4} />
                <rect fill={AZUL_OSC} x={104} y={166} width={192} height={28} rx={14} />
                <path stroke={AZUL_CLARO} strokeWidth={4} strokeLinecap="round" opacity={0.7}
                  d="M124 172 L124 188 M144 172 L144 188 M164 172 L164 188 M184 172 L184 188 M204 172 L204 188 M224 172 L224 188 M244 172 L244 188 M264 172 L264 188 M284 172 L284 188" />
              </g>
            )}
            {a.sombrero === "gorra" && (
              <g {...borde}>
                <path fill={AZUL_OSC} d="M240 168 Q310 156 352 174 Q338 192 250 188 Z" />
                <path fill={AZUL} d="M110 176 Q108 100 200 94 Q292 100 290 176 Z" />
                <path fill="none" stroke={AZUL_CLARO} strokeWidth={5} opacity={0.8} d="M200 98 L200 172 M150 104 Q140 140 146 174" />
                <circle cx={200} cy={94} r={9} fill={AZUL_OSC} />
              </g>
            )}
            {a.sombrero === "corona" && (
              <g {...borde}>
                <path fill={acento} d="M128 168 L118 92 L160 128 L200 76 L240 128 L282 92 L272 168 Z" />
                <rect fill={acento} x={124} y={156} width={152} height={22} rx={6} />
                <circle cx={200} cy={130} r={9} fill={AZUL} strokeWidth={4} />
                <circle cx={160} cy={150} r={6} fill={AZUL_CLARO} strokeWidth={3} />
                <circle cx={240} cy={150} r={6} fill={AZUL_CLARO} strokeWidth={3} />
              </g>
            )}
            {a.sombrero === "copa" && (
              <g {...borde} transform={rot(-6, 200, 170)}>
                <rect fill={TINTA} x={146} y={46} width={108} height={124} rx={8} />
                <rect fill={AZUL} x={146} y={128} width={108} height={22} strokeWidth={5} />
                <rect fill={TINTA} x={112} y={160} width={176} height={22} rx={11} />
                <path fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.35} d="M160 60 L160 118" />
              </g>
            )}
            {a.sombrero === "mago" && (
              <g {...borde}>
                <path fill={AZUL} d="M122 176 Q170 120 196 50 Q214 12 252 6 Q226 40 232 80 Q252 140 278 176 Z" />
                <path fill={DORADO} strokeWidth={3} d={estrella(205, 120, 15)} />
                <path fill={DORADO} strokeWidth={3} d={estrella(238, 150, 9)} />
                <path fill={DORADO} strokeWidth={3} d={estrella(170, 156, 8)} />
                <ellipse fill={AZUL_OSC} cx={200} cy={178} rx={104} ry={18} />
              </g>
            )}
            {a.sombrero === "vaquero" && (
              <g {...borde}>
                <path fill={AZUL} d="M130 166 Q118 96 160 90 Q200 112 240 90 Q282 96 270 166 Z" />
                <rect fill={AZUL_OSC} x={130} y={142} width={140} height={18} strokeWidth={5} />
                <path fill={AZUL} d="M74 162 Q90 186 200 186 Q310 186 326 162 Q336 150 318 150 Q290 172 200 172 Q110 172 82 150 Q64 150 74 162 Z" />
              </g>
            )}
            {a.sombrero === "lazo" && (
              <g {...borde} strokeWidth={5} transform={rot(18, 252, 126)}>
                <path fill={acento} d="M252 126 L212 100 Q200 126 212 152 Z M252 126 L292 100 Q304 126 292 152 Z" />
                <circle fill={acento} cx={252} cy={126} r={12} />
              </g>
            )}
            {a.sombrero === "flor" && (
              <g {...borde} strokeWidth={4}>
                {[0, 72, 144, 216, 288].map((g) => (
                  <circle key={g} fill="#fff" cx={256 + 17 * Math.cos((g * Math.PI) / 180)} cy={122 + 17 * Math.sin((g * Math.PI) / 180)} r={14} />
                ))}
                <circle fill={DORADO} cx={256} cy={122} r={11} />
              </g>
            )}
            {a.sombrero === "copete" && (
              <path fill={AZUL_OSC} {...borde} strokeWidth={5}
                d="M166 128 Q150 84 188 66 Q180 94 202 112 Q196 66 240 56 Q216 90 226 116 Q244 96 266 100 Q240 110 238 132 Q200 120 166 128 Z" />
            )}
            {a.sombrero === "auriculares" && (
              <g>
                <path fill="none" stroke={TINTA} strokeWidth={22} strokeLinecap="round" d="M106 196 Q102 92 200 90 Q298 92 294 196" />
                <path fill="none" stroke={AZUL_OSC} strokeWidth={11} strokeLinecap="round" d="M106 196 Q102 92 200 90 Q298 92 294 196" />
                <rect fill={AZUL} {...borde} x={84} y={178} width={36} height={62} rx={16} />
                <rect fill={AZUL} {...borde} x={280} y={178} width={36} height={62} rx={16} />
              </g>
            )}
          </g>
        </g>

        {p.saludo !== null && (
          <g transform={rot(p.saludo, 262, 340)}>
            <path {...linea} d="M262 340 Q305 322 312 272" />
            <circle cx={313} cy={262} r={13} {...mano} />
          </g>
        )}
      </g>
    </svg>
  );
};

/**
 * Dibujo del personaje armado por piezas (sin depender del canal: recibe colores y aspecto).
 * La app web "Fábrica de Canales" usa una copia idéntica de este archivo para la vista previa:
 * si lo cambias, copia el cambio allá (src/lib/personajeDibujo.tsx).
 */
import React from "react";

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
  cola: number; // cola de la bufanda
  sombra: number; // escala de la sombra
};

export const POSE_BASE: Pose = {
  cuerpoY: 0, escalaX: 1, escalaY: 1, cabeza: 0, cabezaY: 0, ojos: 1, ojosTam: 1, ojosFelices: false, miradaX: 0, boca: 0,
  brazoIzq: 0, brazoDer: 0, saludo: null, piernaIzq: 0, piernaDer: 0, cola: 0, sombra: 1,
};

/** Las piezas que se pueden elegir (canal.json → "personaje": { "aspecto": { ... } }). */
export const PIEZAS = {
  piel: {
    blanco: "#ffffff", amarillo: "#fde68a", celeste: "#bae6fd", rosado: "#fbcfe8",
    menta: "#bbf7d0", canela: "#e9c9a6", lila: "#ddd6fe",
  },
  forma: { redonda: "Redonda", alta: "Alta", ancha: "Ancha" },
  sombrero: { gorro: "Gorro de lana", gorra: "Gorra", corona: "Corona", orejas: "Orejitas", antena: "Antena", ninguno: "Nada" },
  accesorio: { bufanda: "Bufanda", mono: "Corbatín", corbata: "Corbata", ninguno: "Nada" },
  cara: { nada: "Nada", lentes: "Lentes", pecas: "Pecas", bigote: "Bigote" },
} as const;

export type Aspecto = {
  piel: keyof typeof PIEZAS.piel;
  forma: keyof typeof PIEZAS.forma;
  sombrero: keyof typeof PIEZAS.sombrero;
  accesorio: keyof typeof PIEZAS.accesorio;
  cara: keyof typeof PIEZAS.cara;
};

export const ASPECTO_BASE: Aspecto = { piel: "blanco", forma: "redonda", sombrero: "gorro", accesorio: "bufanda", cara: "nada" };

/** Acepta lo que venga de canal.json y descarta valores desconocidos. */
export function leerAspecto(x: unknown): Aspecto {
  const a = (x ?? {}) as Record<string, string>;
  const pieza = <K extends keyof Aspecto>(k: K): Aspecto[K] =>
    (a[k] in PIEZAS[k] ? a[k] : ASPECTO_BASE[k]) as Aspecto[K];
  return { piel: pieza("piel"), forma: pieza("forma"), sombrero: pieza("sombrero"), accesorio: pieza("accesorio"), cara: pieza("cara") };
}

export type ColoresPersonaje = { principal: string; oscuro: string; medio: string; acento: string };

const TINTA = "#1a1a1a";
const rot = (a: number, x: number, y: number) => `rotate(${a} ${x} ${y})`;
const escalar = (sx: number, sy: number, x: number, y: number) =>
  `translate(${x} ${y}) scale(${sx} ${sy}) translate(${-x} ${-y})`;
const linea = { fill: "none", stroke: TINTA, strokeWidth: 6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const FORMAS = { redonda: { rx: 92, ry: 85 }, alta: { rx: 80, ry: 98 }, ancha: { rx: 106, ry: 78 } };

export const PersonajeDibujo: React.FC<{
  pose: Pose; colores: ColoresPersonaje; aspecto?: Aspecto; style?: React.CSSProperties;
}> = ({ pose: p, colores, aspecto = ASPECTO_BASE, style }) => {
  const { principal: AZUL, oscuro: AZUL_OSC, medio: AZUL_CLARO, acento } = colores;
  const piel = PIEZAS.piel[aspecto.piel];
  const mano = { fill: piel, stroke: TINTA, strokeWidth: 5 };
  const { rx, ry } = FORMAS[aspecto.forma];
  const k = rx / 92; // ancho de la cabeza respecto de la redonda
  // lo que va sobre la cabeza se dibujó para la cabeza redonda (borde superior en y=115)
  const sobreCabeza = `translate(0 ${200 - ry - 115}) ${escalar(k, 1, 200, 180)}`;
  const bocaAbierta = p.boca > 0.08;

  return (
    <svg viewBox="0 -90 400 590" style={style}>
      <ellipse cx={200} cy={474} rx={95} ry={10} fill="#000" opacity={0.1 * p.sombra}
        transform={escalar(p.sombra, 1, 200, 474)} />

      <g transform={`translate(0 ${p.cuerpoY}) ${escalar(p.escalaX, p.escalaY, 200, 470)}`}>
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

        <path fill={TINTA} d="M200 290 C248 290 272 320 274 372 C276 420 250 434 200 434 C150 434 124 420 126 372 C128 320 152 290 200 290 Z" />

        {p.saludo === null && (
          <g transform={rot(p.brazoDer, 260, 345)}>
            <path {...linea} d="M260 345 Q285 375 278 405" />
            <circle cx={278} cy={410} r={13} {...mano} />
          </g>
        )}

        {/* Accesorio del cuello */}
        {aspecto.accesorio === "bufanda" && (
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
        {aspecto.accesorio === "corbata" && (
          <g transform={rot(p.cola * 0.4, 200, 292)}>
            <path fill={AZUL} stroke={TINTA} strokeWidth={5} strokeLinejoin="round"
              d="M193 300 L207 300 L203 312 L216 372 L200 392 L184 372 L197 312 Z" />
            <path fill={AZUL_OSC} stroke={TINTA} strokeWidth={5} strokeLinejoin="round" d="M186 284 L214 284 L208 304 L192 304 Z" />
          </g>
        )}
        {aspecto.accesorio === "mono" && (
          <g>
            <path fill={AZUL} stroke={TINTA} strokeWidth={5} strokeLinejoin="round"
              d="M200 296 L160 274 Q150 296 160 318 Z M200 296 L240 274 Q250 296 240 318 Z" />
            <circle cx={200} cy={296} r={11} fill={AZUL_OSC} stroke={TINTA} strokeWidth={5} />
          </g>
        )}

        {/* Cabeza */}
        <g transform={`translate(0 ${p.cabezaY}) ${rot(p.cabeza, 200, 285)}`}>
          {/* piezas que van detrás de la cabeza */}
          {aspecto.sombrero === "orejas" && (
            <g transform={sobreCabeza}>
              {[[-1, 140], [1, 260]].map(([lado, x]) => (
                <g key={x}>
                  <path fill={piel} stroke={TINTA} strokeWidth={6} strokeLinejoin="round"
                    d={`M${x - 34 * lado} 150 L${x + 6 * lado} 70 L${x + 40 * lado} 135 Z`} />
                  <path fill="#f9a8b8" d={`M${x - 16 * lado} 138 L${x + 4 * lado} 94 L${x + 24 * lado} 132 Z`} />
                </g>
              ))}
            </g>
          )}
          {aspecto.sombrero === "antena" && (
            <g transform={sobreCabeza}>
              <path {...linea} d="M200 120 Q195 90 212 62" />
              <circle cx={214} cy={56} r={15} fill={acento} stroke={TINTA} strokeWidth={5} />
            </g>
          )}

          <ellipse cx={200} cy={200} rx={rx} ry={ry} fill={piel} stroke={TINTA} strokeWidth={6} />
          <ellipse cx={200 - 58 * k} cy={240} rx={15} ry={10} fill="#f9a8b8" opacity={0.75} />
          <ellipse cx={200 + 58 * k} cy={240} rx={15} ry={10} fill="#f9a8b8" opacity={0.75} />
          {aspecto.cara === "pecas" && [-1, 1].map((lado) => (
            <g key={lado} fill="#c2410c" opacity={0.55}>
              <circle cx={200 + lado * 52 * k} cy={232} r={3} />
              <circle cx={200 + lado * 62 * k} cy={228} r={3} />
              <circle cx={200 + lado * 60 * k} cy={238} r={3} />
            </g>
          ))}

          {p.ojosFelices ? (
            <g>
              <path {...linea} strokeWidth={6} d="M156 218 Q168 202 180 218" />
              <path {...linea} strokeWidth={6} d="M220 218 Q232 202 244 218" />
            </g>
          ) : (
            <g transform={`translate(${p.miradaX} 0)`}>
              {[168, 232].map((x) => (
                <g key={x} transform={escalar(p.ojosTam, p.ojosTam * p.ojos, x, 214)}>
                  <ellipse cx={x} cy={214} rx={11} ry={15} fill={TINTA} />
                  <circle cx={x - 4} cy={208} r={4} fill="#fff" />
                </g>
              ))}
            </g>
          )}
          {aspecto.cara === "lentes" && (
            <g fill="#fff" fillOpacity={0.18} stroke={TINTA} strokeWidth={6}>
              <circle cx={168} cy={214} r={26} />
              <circle cx={232} cy={214} r={26} />
              <path fill="none" d="M194 212 Q200 206 206 212 M142 210 L120 202 M258 210 L280 202" />
            </g>
          )}
          {aspecto.cara === "bigote" && (
            <path fill={TINTA} d="M200 236 Q186 226 172 232 Q162 240 168 246 Q178 238 200 244 Q222 238 232 246 Q238 240 228 232 Q214 226 200 236 Z" />
          )}
          {/* boca (con bigote baja un poco para que se vea) */}
          <g transform={aspecto.cara === "bigote" ? "translate(0 6)" : undefined}>
            {bocaAbierta ? (
              <g transform={escalar(0.85 + 0.15 * p.boca, 0.25 + 0.85 * p.boca, 200, 246)}>
                <ellipse cx={200} cy={248} rx={13} ry={11} fill={TINTA} />
                <ellipse cx={200} cy={254} rx={8} ry={4} fill="#f87171" />
              </g>
            ) : (
              <path {...linea} strokeWidth={5} d="M186 244 Q200 258 214 244" />
            )}
          </g>

          {/* Sombrero (delante) */}
          <g transform={sobreCabeza}>
            {aspecto.sombrero === "gorro" && (
              <g>
                <path fill={AZUL} d="M112 178 Q108 110 165 92 Q215 78 262 92 Q300 70 338 58 Q345 66 334 80 Q306 110 290 140 Q293 160 288 178 Z" />
                <path fill={AZUL_OSC} opacity={0.6} d="M296 82 Q320 66 338 58 Q345 66 334 80 Q318 94 305 108 Z" />
                <circle cx={340} cy={62} r={13} fill="#fff" stroke={TINTA} strokeWidth={4} />
                <rect fill={AZUL_OSC} x={104} y={166} width={192} height={28} rx={14} />
                <path stroke={AZUL_CLARO} strokeWidth={4} strokeLinecap="round" opacity={0.7}
                  d="M124 172 L124 188 M144 172 L144 188 M164 172 L164 188 M184 172 L184 188 M204 172 L204 188 M224 172 L224 188 M244 172 L244 188 M264 172 L264 188 M284 172 L284 188" />
              </g>
            )}
            {aspecto.sombrero === "gorra" && (
              <g stroke={TINTA} strokeWidth={6} strokeLinejoin="round">
                <path fill={AZUL_OSC} d="M240 168 Q310 156 352 174 Q338 192 250 188 Z" />
                <path fill={AZUL} d="M110 176 Q108 100 200 94 Q292 100 290 176 Z" />
                <path fill="none" stroke={AZUL_CLARO} strokeWidth={5} opacity={0.8} d="M200 98 L200 172 M150 104 Q140 140 146 174" />
                <circle cx={200} cy={94} r={9} fill={AZUL_OSC} />
              </g>
            )}
            {aspecto.sombrero === "corona" && (
              <g stroke={TINTA} strokeWidth={6} strokeLinejoin="round">
                <path fill={acento} d="M128 168 L118 92 L160 128 L200 76 L240 128 L282 92 L272 168 Z" />
                <rect fill={acento} x={124} y={156} width={152} height={22} rx={6} />
                <circle cx={200} cy={130} r={9} fill={AZUL} strokeWidth={4} />
                <circle cx={160} cy={150} r={6} fill={AZUL_CLARO} strokeWidth={3} />
                <circle cx={240} cy={150} r={6} fill={AZUL_CLARO} strokeWidth={3} />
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

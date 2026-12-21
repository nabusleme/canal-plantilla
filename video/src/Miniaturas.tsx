/**
 * Carátulas (miniaturas) llamativas: rayos de color, dibujo grande del tema, texto corto enorme
 * y el personaje sorprendido. Pocas palabras y mucho contraste: se ven en chico en el celular.
 *  - MiniaturaShort: 1080×1920, para cada Short.
 *  - MiniaturaLarga: 1280×720, para la recopilación y la trivia larga.
 */
import React from "react";
import { AbsoluteFill } from "remotion";
import { Busto, texto } from "./Marca";
import { POSE_BASE, Pose } from "./Personaje";
import { SvgIA } from "./Ilustraciones";
import { FUENTE, PESO } from "./fuente";
import { alfa, C as P, ROJO } from "./estilo";


const SORPRESA: Pose = { ...POSE_BASE, ojosTam: 1.35, boca: 0.75, cabeza: 7 };

/** Fondo de rayos (estilo "explosión") que salen desde (x, y). */
export const Rayos: React.FC<{ x: string; y: string; a: string; b: string; centro: string }> = ({ x, y, a, b, centro }) => (
  <AbsoluteFill>
    <AbsoluteFill style={{ background: `repeating-conic-gradient(from 0deg at ${x} ${y}, ${a} 0deg 9deg, ${b} 9deg 18deg)` }} />
    <AbsoluteFill style={{ background: `radial-gradient(circle at ${x} ${y}, ${centro} 0%, transparent 45%)` }} />
  </AbsoluteFill>
);

/** Tarjeta blanca con un dibujo de la IA (o un signo de pregunta si no hay). */
const Tarjeta: React.FC<{ svg?: string; tam: number; giro: number; style?: React.CSSProperties }> = ({ svg, tam, giro, style }) => (
  <div style={{
    position: "absolute", width: tam, height: tam, background: "#fff", borderRadius: tam * 0.12,
    border: `${tam * 0.025}px solid ${P.tinta}`, boxShadow: `0 ${tam * 0.04}px 0 ${P.tinta}`,
    transform: `rotate(${giro}deg)`, display: "flex", alignItems: "center", justifyContent: "center", ...style,
  }}>
    <div style={{ width: tam * 0.84, height: tam * 0.84 }}>
      {svg ? <SvgIA svg={svg} t={0} /> : (
        <div style={{ ...texto(tam * 0.7, P.principal), textAlign: "center", lineHeight: 1.2 }}>?</div>
      )}
    </div>
  </div>
);

/** Texto en varias líneas; la última palabra va en color de acento. */
/** porPalabra: estilo extra de cada palabra (el gancho del Short las anima una por una). */
export const Titular: React.FC<{
  texto: string; tam: number; ancho: number; alinear?: "center" | "left";
  porPalabra?: (i: number, n: number) => React.CSSProperties;
}> = ({ texto: t, tam, ancho, alinear = "center", porPalabra }) => {
  const palabras = t.toUpperCase().split(/\s+/).filter(Boolean);
  return (
    <div style={{
      width: ancho, display: "flex", flexWrap: "wrap", gap: `0 ${tam * 0.25}px`, lineHeight: 1.02,
      justifyContent: alinear === "center" ? "center" : "flex-start", textAlign: alinear,
    }}>
      {palabras.map((p, i) => (
        <span key={i} style={{
          ...texto(tam, i === palabras.length - 1 ? P.acento : "#ffffff", tam * 0.16),
          ...(porPalabra ? { display: "inline-block", ...porPalabra(i, palabras.length) } : {}),
        }}>{p}</span>
      ))}
    </div>
  );
};

/** Flecha curva que apunta al dibujo. */
export const Flecha: React.FC<{ style: React.CSSProperties; giro?: number }> = ({ style, giro = 0 }) => (
  <svg viewBox="0 0 200 200" style={{ position: "absolute", transform: `rotate(${giro}deg)`, overflow: "visible", ...style }}>
    <path d="M30 170 Q 40 60 150 45" fill="none" stroke={P.tinta} strokeWidth={34} strokeLinecap="round" />
    <path d="M30 170 Q 40 60 150 45" fill="none" stroke={ROJO} strokeWidth={20} strokeLinecap="round" />
    <path d="M118 10 L 185 42 L 128 88 Z" fill={ROJO} stroke={P.tinta} strokeWidth={9} strokeLinejoin="round" />
  </svg>
);

export const largoTitular = (t: string) => Math.max(...t.split(/\s+/).map((p) => p.length), 1);

export type DatosMiniaturaShort = { texto: string; svg?: string; trivia?: boolean };

export const MiniaturaShort: React.FC<DatosMiniaturaShort> = ({ texto: t, svg, trivia = false }) => {
  // que la palabra más larga quepa en el ancho (letra gruesa: ~0,8 del tamaño por letra)
  const tam = Math.min(165, 940 / (largoTitular(t) * 0.8));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: P.principal }}>
      <Rayos x="50%" y="34%" a={P.principal} b={P.medio} centro={P.claro} />
      {trivia && (
        <div style={{
          position: "absolute", top: 90, width: "100%", display: "flex", justifyContent: "center",
        }}>
          <div style={{
            fontFamily: FUENTE, fontWeight: PESO, fontSize: 80, color: P.tinta, background: P.acento, padding: "14px 56px",
            borderRadius: 999, border: `8px solid ${P.tinta}`, boxShadow: `0 10px 0 ${P.tinta}`, transform: "rotate(-3deg)",
          }}>TRIVIA</div>
        </div>
      )}
      <Tarjeta svg={svg} tam={600} giro={-5} style={{ left: 240, top: 250 }} />
      <Flecha style={{ left: 50, top: 640, width: 220 }} giro={-20} />
      <div style={{ position: "absolute", top: 870, left: 40, right: 40, display: "flex", justifyContent: "center", transform: "rotate(-3deg)" }}>
        <Titular texto={t} tam={tam} ancho={1000} />
      </div>
      {/* personaje sorprendido abajo, sobre un círculo claro (que no se pierda en el fondo) */}
      <div style={{
        position: "absolute", right: -90, bottom: -210, width: 580, height: 580, borderRadius: "50%",
        background: P.claro, border: `12px solid ${P.tinta}`,
      }} />
      <div style={{ position: "absolute", right: 0, bottom: -20 }}>
        <Busto ancho={450} pose={SORPRESA} />
      </div>
    </AbsoluteFill>
  );
};

export type DatosMiniaturaLarga = {
  total: number;
  linea1: string; // "DATOS" / "PREGUNTAS"
  linea2: string; // "CURIOSOS" / "DE ANIMALES"
  gancho: string; // frase corta arriba: "¿CUÁNTAS SABES?", "TIBURÓN ANTIGUO"
  svgs: string[]; // hasta 3 dibujos del video
};

export const MiniaturaLarga: React.FC<DatosMiniaturaLarga> = ({ total, linea1, linea2, gancho, svgs }) => {
  const dibujos = svgs.slice(0, 3);
  const posiciones = [
    { left: 880, top: 270, tam: 330, giro: 8 },
    { left: 800, top: 40, tam: 260, giro: -10 },
    { left: 1030, top: 30, tam: 220, giro: 14 },
  ];
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: P.acento }}>
      <Rayos x="78%" y="45%" a={P.acento} b={alfa("#ffffff", 0.25)} centro="#ffffff" />
      {/* dibujos, el principal adelante */}
      {[...dibujos.keys()].reverse().map((i) => (
        <Tarjeta key={i} svg={dibujos[i]} tam={posiciones[i].tam} giro={posiciones[i].giro}
          style={{ left: posiciones[i].left, top: posiciones[i].top }} />
      ))}
      {dibujos.length === 0 && <Tarjeta tam={360} giro={8} style={{ left: 860, top: 180 }} />}
      {/* número + título */}
      <div style={{ position: "absolute", left: 36, top: 36, display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{
          width: 190, height: 190, borderRadius: "50%", background: ROJO, border: `10px solid ${P.tinta}`,
          boxShadow: `0 10px 0 ${P.tinta}`, display: "flex", alignItems: "center", justifyContent: "center",
          transform: "rotate(-8deg)", flexShrink: 0,
        }}>
          <span style={texto(total > 9 ? 105 : 130, "#ffffff")}>{total}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, transform: "rotate(-3deg)" }}>
          <span style={texto(Math.min(104, 540 / (linea1.length * 0.8)), "#ffffff", 13)}>{linea1}</span>
          <span style={texto(Math.min(84, 540 / (linea2.length * 0.8)), P.principal, 11)}>{linea2}</span>
        </div>
      </div>
      {/* gancho */}
      <div style={{
        position: "absolute", left: 50, top: 270, maxWidth: 640, fontFamily: FUENTE, fontWeight: PESO, fontSize: gancho.length > 18 ? 52 : 62,
        color: "#fff", background: P.tinta, padding: "14px 34px", borderRadius: 26, transform: "rotate(-2deg)",
        lineHeight: 1.1,
      }}>{gancho.toUpperCase()}</div>
      <div style={{ position: "absolute", left: 230, bottom: -20 }}>
        <Busto ancho={420} pose={SORPRESA} />
      </div>
      <Flecha style={{ left: 680, top: 420, width: 150 }} giro={10} />
    </AbsoluteFill>
  );
};

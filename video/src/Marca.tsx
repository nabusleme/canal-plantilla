import React from "react";
import { FUENTE, PESO } from "./fuente";
import { C, patron, alfa } from "./estilo";
import canal from "../../canal.json";
import { AbsoluteFill } from "remotion";
import { Personaje, POSE_BASE, Pose } from "./Personaje";
import { CORAZON, Gota, Pulpo } from "./Ilustraciones";

/** Nombre del canal en dos líneas, para poder cambiarlo al exportar. */
export type Marca = { linea1: string; linea2: string; lema: string };
// Se cambia en canal.json (carpeta principal del proyecto)
export const MARCA_POR_DEFECTO: Marca = canal.marca;

const TINTA = C.tinta;
const AMARILLO = C.acento;
const AZUL = C.principal;

const POSE_FELIZ: Pose = { ...POSE_BASE, cabeza: -6, boca: 0 };

/** Solo la cabeza y la bufanda del personaje, recortado. `ancho` en px. */
export const Busto: React.FC<{ ancho: number; pose?: Pose }> = ({ ancho, pose = POSE_FELIZ }) => {
  const s = ancho / 400; // escala del dibujo
  const desdeY = 28; // sobre la punta del pompón
  const hastaY = 306; // borde inferior de la bufanda
  return (
    <div style={{ width: ancho, height: (hastaY - desdeY) * s, overflow: "hidden", position: "relative", flexShrink: 0 }}>
      <Personaje pose={pose} style={{ position: "absolute", width: ancho, top: -(desdeY + 90) * s, left: 0 }} />
    </div>
  );
};

export const texto = (tam: number, color: string, borde = tam * 0.12): React.CSSProperties => ({
  fontFamily: FUENTE, fontWeight: PESO, fontSize: tam, lineHeight: 1, color,
  WebkitTextStroke: `${borde}px ${TINTA}`, paintOrder: "stroke fill",
  textShadow: `0 ${tam * 0.08}px 0 ${TINTA}`, letterSpacing: tam * 0.02,
});

export const Interrogacion: React.FC<{ x: number; y: number; tam: number; giro: number; color?: string }> =
  ({ x, y, tam, giro, color = "#ffffff" }) => (
    <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${giro}deg)`, ...texto(tam, color) }}>?</div>
  );

/** Foto de perfil: 800×800. YouTube la recorta en círculo. */
export const Logo: React.FC<Marca> = () => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 40%, #ffffff 0%, ${AMARILLO} 55%, ${AMARILLO} 100%)` }}>
    <Interrogacion x={120} y={175} tam={140} giro={-18} />
    <Interrogacion x={590} y={500} tam={115} giro={16} />
    <div style={{ position: "absolute", left: 75, top: 165 }}>
      <Busto ancho={660} />
    </div>
  </AbsoluteFill>
);

/**
 * Banner: 2560×1440. Lo que se ve en todos los dispositivos es la franja central
 * de 1546×423 (x 507–2053, y 508–931); lo de afuera solo se ve en pantallas grandes / TV.
 */
export const Banner: React.FC<Marca> = ({ linea1, linea2, lema }) => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.medio} 0%, ${AZUL} 60%, ${C.oscuro} 100%)`, overflow: "hidden" }}>
    {/* Patrón de puntos */}
    <AbsoluteFill style={patron(alfa("#ffffff", 0.14), 70)} />
    {/* Franja clara detrás del contenido seguro */}
    <div style={{
      position: "absolute", left: -100, right: -100, top: 470, height: 500,
      background: C.claro, transform: "rotate(-2deg)", borderTop: `10px solid ${TINTA}`, borderBottom: `10px solid ${TINTA}`,
    }} />

    {/* Decoración fuera de la zona segura (se ve en escritorio ancho y TV) */}
    <div style={{ position: "absolute", left: 140, top: 470, width: 340, height: 340, transform: "rotate(-8deg)" }}>
      <Pulpo t={0.3} />
    </div>
    <div style={{ position: "absolute", left: 2120, top: 520, width: 300, height: 300, transform: "rotate(10deg)" }}>
      <Gota t={0} />
    </div>
    {[[300, 300, 1.4, -15], [2200, 330, 1.2, 12], [2380, 880, 1.0, -10], [190, 900, 1.1, 8]].map(([x, y, s, g], i) => (
      <svg key={i} viewBox="-40 -40 80 80" style={{ position: "absolute", left: x, top: y, width: 110 * s, transform: `rotate(${g}deg)` }}>
        <path d={CORAZON} fill="#ef4444" stroke={TINTA} strokeWidth={4} />
      </svg>
    ))}
    <Interrogacion x={620} y={250} tam={150} giro={-14} color={AMARILLO} />
    <Interrogacion x={1880} y={1000} tam={170} giro={12} color={AMARILLO} />

    {/* Contenido seguro: personaje + nombre */}
    <div style={{
      position: "absolute", left: 507, top: 508, width: 1546, height: 423,
      display: "flex", alignItems: "center", justifyContent: "center", gap: 50,
    }}>
      <div style={{ margin: "0 -40px 0 -150px", flexShrink: 0 }}>
        <Busto ancho={580} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 18 }}>
        <div style={{ display: "flex", gap: 28, alignItems: "baseline", whiteSpace: "nowrap" }}>
          <span style={texto(104, "#ffffff")}>{linea1}</span>
          <span style={texto(104, AMARILLO)}>{linea2}</span>
        </div>
        <div style={{
          fontFamily: FUENTE, fontWeight: PESO, fontSize: 42, color: "#fff", background: TINTA, whiteSpace: "nowrap",
          padding: "14px 34px", borderRadius: 999, transform: "rotate(-1.5deg)",
        }}>
          {lema}
        </div>
      </div>
    </div>
  </AbsoluteFill>
);

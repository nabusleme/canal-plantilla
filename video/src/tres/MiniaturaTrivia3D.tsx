/**
 * Carátula de una trivia: el reto en grande, las 3 opciones (sin marcar la correcta: invita a
 * adivinar) y el personaje 3D pensando. Nunca muestra la respuesta ni sus dibujos.
 *   npx remotion still MiniaturaTrivia3D out.jpg --props=props.json --gl=angle
 */
import React from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill } from "remotion";
import { FUENTE } from "../fuente";
import { largoTitular, Rayos, Titular } from "../Miniaturas";
import { Personaje3D } from "./Personaje3D";

export type DatosMiniaturaTrivia3D = { texto: string; opciones: string[] };

const TINTA = "#1a1a1a";
const COLORES = ["#3b82f6", "#facc15", "#ef4444"]; // A, B, C

const Opcion: React.FC<{ letra: string; texto: string; color: string; giro: number }> = ({ letra, texto, color, giro }) => (
  <div style={{
    display: "flex", alignItems: "center", gap: 28, background: "#ffffff", border: `9px solid ${TINTA}`,
    borderRadius: 999, padding: "14px 40px 14px 14px", boxShadow: `0 12px 0 ${TINTA}`, transform: `rotate(${giro}deg)`,
    maxWidth: 960,
  }}>
    <div style={{
      width: 112, height: 112, borderRadius: "50%", background: color, border: `8px solid ${TINTA}`, flexShrink: 0,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: FUENTE, fontSize: 76, color: "#fff", WebkitTextStroke: `10px ${TINTA}`, paintOrder: "stroke fill",
    }}>{letra}</div>
    <div style={{
      fontFamily: FUENTE, fontSize: texto.length > 18 ? 46 : texto.length > 13 ? 60 : 78, color: TINTA, whiteSpace: "nowrap",
      overflow: "hidden", textOverflow: "ellipsis",
    }}>{texto.toUpperCase()}</div>
  </div>
);

export const MiniaturaTrivia3D: React.FC<DatosMiniaturaTrivia3D> = ({ texto, opciones }) => {
  const tam = Math.min(150, 960 / (largoTitular(texto) * 0.8), 2700 / Math.max(texto.length, 1));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#2563eb" }}>
      <Rayos x="50%" y="40%" a="#2563eb" b="#3b82f6" centro="#dbeafe" />
      <div style={{ position: "absolute", top: 110, width: "100%", display: "flex", justifyContent: "center" }}>
        <div style={{
          fontFamily: FUENTE, fontSize: 84, color: TINTA, background: "#facc15", padding: "14px 60px",
          borderRadius: 999, border: `9px solid ${TINTA}`, boxShadow: `0 12px 0 ${TINTA}`, transform: "rotate(-3deg)",
        }}>TRIVIA</div>
      </div>
      <div style={{ position: "absolute", top: 300, left: 40, right: 40, display: "flex", justifyContent: "center", transform: "rotate(-2deg)" }}>
        <Titular texto={texto} tam={tam} ancho={1000} />
      </div>
      <div style={{
        position: "absolute", top: 680, left: 60, display: "flex", flexDirection: "column", gap: 44, alignItems: "flex-start",
      }}>
        {opciones.slice(0, 3).map((o, i) => (
          <Opcion key={i} letra={"ABC"[i]} texto={o} color={COLORES[i]} giro={[-2, 1.5, -1][i]} />
        ))}
      </div>
      {/* el personaje pensando, abajo a la derecha */}
      <div style={{ position: "absolute", right: -40, bottom: -70, width: 640, height: 780 }}>
        <ThreeCanvas width={640} height={780} dpr={1}
          gl={{ antialias: true, preserveDrawingBuffer: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}>
          <hemisphereLight args={["#ffffff", "#93c5fd", 1.0]} />
          <directionalLight position={[3, 5, 6]} intensity={2.3} color="#fff6e8" />
          <directionalLight position={[-4, 2, -3]} intensity={0.9} color="#bfdbfe" />
          <Pensando />
        </ThreeCanvas>
      </div>
      {[[330, 1380, 170, -14], [180, 1560, 120, -24]].map(([x, y, s, g], i) => (
        <div key={i} style={{
          position: "absolute", left: x, top: y, transform: `rotate(${g}deg)`, fontFamily: FUENTE, fontSize: s, lineHeight: 1,
          color: "#facc15", WebkitTextStroke: `${s * 0.12}px ${TINTA}`, paintOrder: "stroke fill",
        }}>?</div>
      ))}
    </AbsoluteFill>
  );
};

const Pensando: React.FC = () => {
  const { camera } = useThree();
  React.useLayoutEffect(() => {
    camera.position.set(0.3, 1.75, 5.8);
    camera.lookAt(0, 1.55, 0);
    (camera as THREE.PerspectiveCamera).fov = 30;
    camera.updateProjectionMatrix();
  }, [camera]);
  return (
    <Personaje3D sombra={false} rotation={[0, -0.45, 0]}
      pose={{ cejas: 0.9, boca: 0.35, ladeo: 0.22, parpadeo: 1, saludo: 0.75, saludoFase: Math.PI / 2 }} />
  );
};

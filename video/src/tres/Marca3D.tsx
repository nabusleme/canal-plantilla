/**
 * Logo y banner del canal con el el personaje 3D (el mismo de los videos).
 *   npx remotion still Logo3D ../marca/logo.png --gl=angle
 *   npx remotion still Banner3D ../marca/banner.png --gl=angle
 */
import React from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill } from "remotion";
import { FUENTE } from "../fuente";
import { Interrogacion, Marca, texto } from "../Marca";
import { CORAZON } from "../Ilustraciones";
import { Camara, Planeta } from "./comun";
import { Personaje3D, Pose3D } from "./Personaje3D";
import { Animal, NombreAnimal } from "./animales";

const TINTA = "#1a1a1a";
const AMARILLO = "#facc15";
const AZUL = "#2563eb";

/** Un lienzo 3D transparente con su cámara y luces de estudio. */
const Vitrina: React.FC<{
  ancho: number; alto: number; pos: [number, number, number]; mira: [number, number, number]; fov?: number;
  style?: React.CSSProperties; children: React.ReactNode;
}> = ({ ancho, alto, pos, mira, fov = 30, style, children }) => (
  <div style={{ position: "absolute", width: ancho, height: alto, ...style }}>
    <ThreeCanvas width={ancho} height={alto} dpr={1}
      gl={{ antialias: true, preserveDrawingBuffer: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}>
      <Camara pos={pos} mira={mira} fov={fov} t={0} />
      <hemisphereLight args={["#ffffff", "#93c5fd", 1.0]} />
      <directionalLight position={[3, 5, 6]} intensity={2.3} color="#fff6e8" />
      <directionalLight position={[-4, 2, -3]} intensity={0.9} color="#bfdbfe" />
      {children}
    </ThreeCanvas>
  </div>
);

const FELIZ: Partial<Pose3D> = { boca: 0, cejas: 0.5, parpadeo: 1, ladeo: 0.1 };

/** Foto de perfil 800×800 (YouTube la recorta en círculo): el personaje 3D sobre amarillo. */
export const Logo3D: React.FC<Marca> = () => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, #fef3c7 0%, #fde047 35%, ${AMARILLO} 60%, #eab308 100%)` }}>
    <Interrogacion x={95} y={150} tam={130} giro={-18} />
    <Interrogacion x={610} y={470} tam={110} giro={16} />
    <Vitrina ancho={800} alto={800} pos={[0.3, 2.35, 7.4]} mira={[0, 2.3, 0]} fov={30} style={{ left: 0, top: 0 }}>
      <Personaje3D sombra={false} rotation={[0, -0.18, 0]} pose={FELIZ} />
    </Vitrina>
  </AbsoluteFill>
);

/** Animalito 3D de decoración, girado hacia la cámara. */
const Bicho: React.FC<{ nombre: NombreAnimal; tam: number; x: number; y: number; giro?: number; t?: number }> =
  ({ nombre, tam, x, y, giro = 0.5, t = 0.4 }) => (
    <Vitrina ancho={tam} alto={tam} pos={[0, 0.75, 3.1]} mira={[0, 0.45, 0]} fov={30} style={{ left: x, top: y }}>
      <Animal nombre={nombre} t={t} rotation={[0.1, giro, 0]} />
    </Vitrina>
  );

/**
 * Banner 2560×1440. En todos los dispositivos se ve solo la franja central de 1546×423
 * (x 507–2053, y 508–931): ahí van el personaje y el nombre; lo demás es decoración para pantallas grandes.
 */
export const Banner3D: React.FC<Marca> = ({ linea1, linea2, lema }) => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, #3b82f6 0%, ${AZUL} 60%, #1d4ed8 100%)`, overflow: "hidden" }}>
    <AbsoluteFill style={{
      backgroundImage: "radial-gradient(rgba(255,255,255,.14) 6px, transparent 7px)", backgroundSize: "70px 70px",
    }} />
    <div style={{
      position: "absolute", left: -100, right: -100, top: 470, height: 500,
      background: "#dbeafe", transform: "rotate(-2deg)", borderTop: `10px solid ${TINTA}`, borderBottom: `10px solid ${TINTA}`,
    }} />

    {/* decoración fuera de la zona segura */}
    <Bicho nombre="pulpo" tam={420} x={90} y={470} giro={0.35} />
    <Bicho nombre="tortuga" tam={330} x={260} y={1020} giro={0.9} t={1.1} />
    <Bicho nombre="trex" tam={380} x={2130} y={1000} giro={-0.7} t={0.8} />
    <Vitrina ancho={360} alto={360} pos={[0, 0, 4.2]} mira={[0, 0, 0]} fov={30} style={{ left: 2170, top: 510 }}>
      <Planeta nombre="tierra" radio={1} giro={0.6} rotation={[0.35, 0, 0.1]} />
    </Vitrina>
    {[[330, 290, 1.3, -15], [2230, 300, 1.2, 12], [1950, 1180, 0.9, -10], [700, 1150, 1.0, 8]].map(([x, y, s, g], i) => (
      <svg key={i} viewBox="-40 -40 80 80" style={{ position: "absolute", left: x, top: y, width: 110 * s, transform: `rotate(${g}deg)` }}>
        <path d={CORAZON} fill="#ef4444" stroke={TINTA} strokeWidth={4} />
      </svg>
    ))}
    <Interrogacion x={640} y={250} tam={150} giro={-14} color={AMARILLO} />
    <Interrogacion x={1500} y={1010} tam={160} giro={12} color={AMARILLO} />

    {/* zona segura: el personaje saludando + nombre */}
    <Vitrina ancho={640} alto={560} pos={[0.2, 1.68, 8.2]} mira={[0.15, 1.63, 0]} fov={30} style={{ left: 450, top: 440 }}>
      <Personaje3D sombra={false} rotation={[0, 0.2, 0]} pose={{ ...FELIZ, ladeo: -0.08 }} />
    </Vitrina>
    <div style={{
      position: "absolute", left: 940, top: 508, height: 423,
      display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start", gap: 18,
    }}>
      <div style={{ display: "flex", gap: 28, alignItems: "baseline", whiteSpace: "nowrap" }}>
        <span style={texto(96, "#ffffff")}>{linea1}</span>
        <span style={texto(96, AMARILLO)}>{linea2}</span>
      </div>
      <div style={{
        fontFamily: FUENTE, fontWeight: 400, fontSize: 42, color: "#fff", background: TINTA, whiteSpace: "nowrap",
        padding: "14px 34px", borderRadius: 999, transform: "rotate(-1.5deg)",
      }}>
        {lema}
      </div>
    </div>
  </AbsoluteFill>
);

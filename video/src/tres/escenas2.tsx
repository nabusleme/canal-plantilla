/**
 * Más escenas del catálogo: fondo del mar, paisajes, laboratorio, microscopio y cuerpo humano.
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";
import { interpolate, Easing } from "remotion";
import {
  azar, Camara, Cielo, entre, parpadeo, Etiqueta, low, resorte, Sol, suave, suaveS, useTexturaTexto, enLineas,
} from "./comun";
import { Animal, NombreAnimal } from "./animales";
import { Personaje3D } from "./Personaje3D";
import type { PropsEscena } from "./escenas";

/** Forma del tardígrado en la toma: "barril" se seca a mitad de toma; "revive" vuelve a la vida. */
export const formaToma = (toma: PropsEscena["toma"], t: number, dur: number) => {
  if (!toma.transforma) return 0;
  const k = suaveS(entre(t, dur * 0.25, dur * 0.7));
  return toma.transforma === "barril" ? k : 1 - k;
};

const PARPADEO = parpadeo;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** el personaje de pie explicando (apunta hacia el centro). */
const PomponExplica: React.FC<{ t: number; boca: number; casco?: boolean; lado?: number } & ThreeElements["group"]> = ({ t, boca, casco, lado = -1, ...props }) => (
  <Personaje3D casco={casco} {...props} pose={{
    boca, parpadeo: PARPADEO(t), cejas: 0.5, giro: -lado * 0.45,
    saludo: interpolate(t, [0.3, 0.7], [0, 0.6], { ...clamp, easing: Easing.inOut(Easing.cubic) }), saludoFase: Math.PI / 2 + Math.sin(t * 3) * 0.25,
  }} />
);

/** Partículas que suben (burbujas, humo, chispas) en un volumen. */
const Subiendo: React.FC<{ t: number; n: number; caja: [number, number, number]; color: string; tam: number; vel: number; semilla: number; opacidad?: number; desde?: [number, number, number] }> = ({ t, n, caja, color, tam, vel, semilla, opacidad = 0.6, desde = [0, 0, 0] }) => {
  const datos = useMemo(() => { const r = azar(semilla); return Array.from({ length: n }, () => [r(), r(), r(), r()]); }, [n, semilla]);
  return (
    <>
      {datos.map(([a, b, c, d], i) => {
        const f = (b + t * vel * (0.6 + d * 0.8) / caja[1]) % 1;
        return (
          <mesh key={i} position={[desde[0] + (a - 0.5) * caja[0] + Math.sin(t * 2 + i) * 0.05, desde[1] + f * caja[1], desde[2] + (c - 0.5) * caja[2]]} scale={tam * (0.6 + d * 0.8)}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color={color} transparent opacity={opacidad * Math.min(1, (1 - f) * 3)} roughness={0.2} depthWrite={false} />
          </mesh>
        );
      })}
    </>
  );
};

// ============ MAR ============

const Alga: React.FC<{ p: [number, number, number]; t: number; alto?: number; color?: string }> = ({ p, t, alto = 8, color = "#16a34a" }) => (
  <group position={p}>
    {Array.from({ length: alto }, (_, j) => (
      <mesh key={j} position={[Math.sin(t * 1.4 + p[0] + j * 0.5) * 0.04 * j, 0.15 + j * 0.25, 0]} rotation={[0, j, Math.sin(t + j) * 0.2]} scale={[0.09, 0.16, 0.025]}>
        <sphereGeometry args={[1, 10, 8]} />{suave(color, 0.7)}
      </mesh>
    ))}
  </group>
);

const Coral: React.FC<{ p: [number, number, number]; color: string; s?: number }> = ({ p, color, s = 1 }) => (
  <group position={p} scale={s}>
    {[[0, 0.3, 0, 0], [0.15, 0.45, 0.05, -0.5], [-0.17, 0.4, -0.03, 0.6], [0.05, 0.55, -0.1, -0.2], [-0.05, 0.52, 0.12, 0.3]].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} rotation={[r * 0.5, 0, r]} castShadow>
        <capsuleGeometry args={[0.055, 0.45 - i * 0.04, 6, 10]} />{suave(color, 0.55)}
      </mesh>
    ))}
    {[[0.18, 0.75], [-0.25, 0.68], [0.06, 0.85], [-0.08, 0.82]].map(([x, y], i) => (
      <mesh key={i} position={[x, y, 0]}><sphereGeometry args={[0.07, 12, 10]} />{suave(color, 0.5)}</mesh>
    ))}
  </group>
);

export const EscenaMar: React.FC<PropsEscena> = ({ t, dur, boca, toma }) => {
  const animal: NombreAnimal | undefined = toma.animal; // sin animal: solo el cardumen de fondo
  const k = suaveS(entre(t, 0, dur));
  const grande = animal === "ballena";
  const cardumen = useMemo(() => { const r = azar(9); return Array.from({ length: 12 }, () => [r(), r(), r()]); }, []);
  return (
    <>
      <Camara pos={[0.3 - 0.3 * k, 1.6, 6.2 - 1.2 * k]} mira={[0, 1.4, 0]} fov={44} t={t} />
      <Cielo paradas={[[0, "#7dd8f5"], [0.3, "#2a9fd6"], [0.5, "#11679f"], [1, "#0b3a6e"]]} />
      <fog attach="fog" args={["#1a74ad", 5, 26]} />
      <hemisphereLight args={["#a5f3fc", "#0c4a6e", 1.1]} />
      <directionalLight position={[2, 10, 3]} intensity={2.2} color="#d9f6ff" castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-radius={6} shadow-bias={-0.0004} />
      {/* rayos de luz desde la superficie */}
      {[-3, -1.2, 0.8, 2.6, 4.2].map((x, i) => (
        <mesh key={i} position={[x + Math.sin(t * 0.5 + i) * 0.3, 5, -3 - i * 0.7]} rotation={[0, 0, 0.18]}>
          <cylinderGeometry args={[0.25, 1.3, 11, 16, 1, true]} />
          <meshBasicMaterial color="#d9f6ff" transparent opacity={0.07 + 0.03 * Math.sin(t * 1.3 + i)} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[40, 48]} />{suave("#e4cf9e", 1)}</mesh>
      {[[-2.8, -1.2, 0.8], [3.0, -2.0, 1.1], [-1.2, -3.5, 0.9], [2.2, 0.8, 0.5]].map(([x, z, s], i) => (
        <mesh key={i} position={[x, s * 0.3, z]} scale={[s, s * 0.6, s]} castShadow receiveShadow><dodecahedronGeometry args={[1, 1]} />{low("#7c8a96")}</mesh>
      ))}
      <Coral p={[-2.2, 0, -0.6]} color="#fb7185" s={1.3} />
      <Coral p={[2.6, 0, -0.9]} color="#fb923c" s={1.1} />
      <Coral p={[1.2, 0, -3]} color="#c084fc" s={1.5} />
      <Coral p={[-3.6, 0, -2.6]} color="#facc15" s={1.2} />
      <mesh position={[-1.0, 0.25, 0.6]} scale={[1, 0.7, 1]} castShadow><sphereGeometry args={[0.35, 20, 14]} />{suave("#f472b6", 0.8)}</mesh>
      {[[-3.2, 0, 0.4], [3.4, 0, 0.2], [0.4, 0, -4], [-0.4, 0, -2.2], [4.6, 0, -3]].map((p, i) => (
        <Alga key={i} p={p as [number, number, number]} t={t} alto={7 + (i % 3) * 2} color={i % 2 ? "#15803d" : "#22c55e"} />
      ))}
      {/* cardumen de fondo */}
      {cardumen.map(([a, b, c], i) => {
        const ang = t * 0.4 + a * Math.PI * 2;
        return (
          <Animal key={i} nombre="pez" t={t + i} scale={0.22}
            position={[Math.cos(ang) * (4 + c), 2.2 + b * 1.6, -4 + Math.sin(ang) * 1.5]} rotation={[0, -ang, 0]} />
        );
      })}
      <Subiendo t={t} n={26} caja={[8, 6, 4]} color="#e0f7ff" tam={0.045} vel={0.9} semilla={3} desde={[0, 0, -1]} />
      {animal && <Animal forma={formaToma(toma, t, dur)} nombre={animal} t={t} position={grande ? [0.3, 1.8, -2.5] : [0.25, 1.15 + Math.sin(t * 1.3) * 0.08, 0.6]}
        rotation={[0, grande ? 1.2 : -0.35 + Math.sin(t * 0.6) * 0.2, 0]} scale={grande ? 1.8 : 1.35} />}
      {toma.pompon !== false && (
        <PomponExplica t={t} boca={boca} casco position={[-0.5, 0.35 + Math.sin(t * 1.4) * 0.08, 2.3]} scale={0.38} />
      )}
      {toma.texto && <Etiqueta t={t} desde={0.35} texto={toma.texto} p={[0, 2.95, 0]} ancho={2.4} />}
      {toma.texto2 && <Etiqueta t={t} desde={Math.min(1.4, dur * 0.4)} texto={toma.texto2} color="#facc15" p={[0, -0.35, 2.4]} ancho={2.0} />}
    </>
  );
};

// ============ PAISAJES ============

export type Lugar = "montana" | "volcan" | "desierto" | "polo" | "selva";

const Palmera: React.FC<{ p: [number, number, number]; s?: number; t: number }> = ({ p, s = 1, t }) => (
  <group position={p} scale={s}>
    {Array.from({ length: 7 }, (_, i) => (
      <mesh key={i} position={[i * i * 0.012, 0.2 + i * 0.36, 0]} rotation={[0, 0, -i * 0.04]} castShadow>
        <cylinderGeometry args={[0.13 - i * 0.008, 0.15 - i * 0.008, 0.34, 10]} />{suave(i % 2 ? "#a16207" : "#854d0e")}
      </mesh>
    ))}
    {Array.from({ length: 7 }, (_, i) => (
      <group key={i} position={[0.58, 2.65, 0]} rotation={[0, (i / 7) * Math.PI * 2, 0]}>
        <mesh position={[0.6, -0.15, 0]} rotation={[0, 0, -0.45 + Math.sin(t * 1.5 + i) * 0.05]} scale={[0.75, 0.04, 0.22]} castShadow>
          <sphereGeometry args={[1, 14, 8]} />{suave(i % 2 ? "#16a34a" : "#22c55e", 0.8)}
        </mesh>
      </group>
    ))}
  </group>
);

const Cactus: React.FC<{ p: [number, number, number]; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.7, 0]} castShadow><capsuleGeometry args={[0.18, 1.1, 8, 14]} />{suave("#4d9b45", 0.7)}</mesh>
    <mesh position={[0.3, 0.85, 0]} rotation={[0, 0, -0.1]} castShadow><capsuleGeometry args={[0.1, 0.4, 6, 10]} />{suave("#4d9b45", 0.7)}</mesh>
    <mesh position={[0.22, 0.62, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[0.09, 0.14, 6, 10]} />{suave("#4d9b45", 0.7)}</mesh>
    <mesh position={[-0.28, 1.05, 0]} castShadow><capsuleGeometry args={[0.09, 0.3, 6, 10]} />{suave("#4d9b45", 0.7)}</mesh>
    <mesh position={[0, 1.45, 0]}><sphereGeometry args={[0.07, 10, 8]} />{suave("#f472b6", 0.6)}</mesh>
  </group>
);

const MontanaNevada: React.FC<{ p: [number, number, number]; h: number }> = ({ p, h }) => (
  <group position={p}>
    <mesh position={[0, h / 2, 0]} castShadow><coneGeometry args={[h * 0.9, h, 7]} />{low("#7c8796")}</mesh>
    <mesh position={[0, h * 0.82, 0]}><coneGeometry args={[h * 0.33, h * 0.37, 7]} />{low("#f8fafc")}</mesh>
  </group>
);

const DATOS_LUGAR: Record<Lugar, { cielo: [number, string][]; niebla: string; suelo: string; luz: string; animal: NombreAnimal | null }> = {
  montana: { cielo: [[0, "#2f8fe6"], [0.35, "#8fd0fa"], [0.5, "#e2f3ff"], [1, "#e2f3ff"]], niebla: "#d6ecff", suelo: "#7fbf5c", luz: "#fff0d8", animal: "conejo" },
  volcan: { cielo: [[0, "#3b2a4a"], [0.3, "#a3523a"], [0.48, "#f59e0b"], [0.5, "#6b4a3a"], [1, "#3b2a2a"]], niebla: "#7a4a3a", suelo: "#4a3a36", luz: "#ffb070", animal: null },
  desierto: { cielo: [[0, "#3b9be0"], [0.35, "#9fd4f5"], [0.48, "#fde7c2"], [0.5, "#f5d29a"], [1, "#f5d29a"]], niebla: "#f8dcae", suelo: "#e9c58a", luz: "#fff1d0", animal: null },
  polo: { cielo: [[0, "#5aa7e0"], [0.35, "#bfe0f7"], [0.5, "#f0f8ff"], [1, "#f0f8ff"]], niebla: "#e8f4ff", suelo: "#f4f8fc", luz: "#ffffff", animal: "pinguino" },
  selva: { cielo: [[0, "#4f9fd0"], [0.35, "#a8dcc0"], [0.5, "#d8f0d0"], [1, "#d8f0d0"]], niebla: "#b8e0bc", suelo: "#3f7d35", luz: "#fff2cc", animal: "rana" },
};

export const EscenaPaisaje: React.FC<PropsEscena> = ({ t, dur, boca, toma }) => {
  const lugar: Lugar = toma.lugar ?? "montana";
  const d = DATOS_LUGAR[lugar];
  const animal = toma.animal; // nunca uno "típico" del lugar que el guion no nombra
  const k = suaveS(entre(t, 0, dur));
  const r = useMemo(() => azar(lugar.length * 13), [lugar]);
  const puntos = useMemo(() => Array.from({ length: 30 }, () => [(r() - 0.5) * 18, -2 - r() * 12, r()]), [r]);
  return (
    <>
      <Camara pos={[0.4 - 0.4 * k, 2.2 - 0.2 * k, 9.5 - 1.8 * k]} mira={[0, 1.6, -2]} fov={44} t={t} />
      <Cielo paradas={d.cielo} />
      <fog attach="fog" args={[d.niebla, lugar === "volcan" ? 12 : 22, lugar === "volcan" ? 40 : 60]} />
      <hemisphereLight args={["#ffffff", d.suelo, lugar === "volcan" ? 0.5 : 0.95]} />
      <directionalLight position={[6, 9, 7]} intensity={lugar === "volcan" ? 1.4 : 2.6} color={d.luz} castShadow shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={6}
        shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={11} shadow-camera-bottom={-11} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[60, 64]} />{suave(d.suelo, 1)}</mesh>

      {lugar === "montana" && (
        <>
          <MontanaNevada p={[-7, 0, -20]} h={11} />
          <MontanaNevada p={[3, 0, -24]} h={14} />
          <MontanaNevada p={[12, 0, -19]} h={9} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.5, 0.02, -4]}><circleGeometry args={[2.6, 40]} />
            <meshPhysicalMaterial color="#3b9be0" roughness={0.05} clearcoat={1} /></mesh>
          {puntos.slice(0, 16).map(([x, z, v], i) => (
            <group key={i} position={[x, 0, z - 2]} scale={1 + v}>
              <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.08, 0.1, 0.6, 6]} />{suave("#7a4b2d")}</mesh>
              <mesh position={[0, 1.0, 0]} castShadow><coneGeometry args={[0.5, 1.2, 7]} />{low("#2f8f4e")}</mesh>
            </group>
          ))}
        </>
      )}
      {lugar === "volcan" && (
        <>
          <group position={[0, 0, -12]}>
            <mesh position={[0, 3.5, 0]} castShadow><cylinderGeometry args={[1.6, 7.5, 7, 12]} />{low("#3a2c2a")}</mesh>
            <mesh position={[0, 7.0, 0]}><cylinderGeometry args={[1.5, 1.5, 0.1, 16]} /><meshBasicMaterial color="#ff6a00" toneMapped={false} /></mesh>
            {/* rocas incandescentes alrededor del cráter */}
            {[-0.9, -0.3, 0.4, 1.0, 1.6, 2.3].map((a, i) => (
              <mesh key={i} position={[Math.sin(a) * 1.9, 6.75, Math.cos(a) * 1.9]} scale={0.35 + (i % 3) * 0.12}>
                <dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#3a2420" emissive="#ff5a00" emissiveIntensity={0.9} flatShading />
              </mesh>
            ))}
            <pointLight position={[0, 8, 2]} intensity={120} color="#ff7a1a" decay={1.5} />
            <Subiendo t={t} n={18} caja={[2.5, 9, 2.5]} color="#5b5050" tam={0.9} vel={1.3} semilla={8} opacidad={0.55} desde={[0, 7.2, 0]} />
            <Subiendo t={t} n={24} caja={[1.6, 3, 1.6]} color="#ffb020" tam={0.08} vel={2.5} semilla={9} opacidad={0.95} desde={[0, 7.1, 0]} />
          </group>
          {puntos.map(([x, z, v], i) => (
            <mesh key={i} position={[x, 0.15 + v * 0.2, z]} rotation={[v, v * 3, 0]} scale={0.3 + v * 0.5} castShadow><dodecahedronGeometry args={[1, 0]} />{low("#2a2220")}</mesh>
          ))}
        </>
      )}
      {lugar === "desierto" && (
        <>
          {[[-8, -14, 6], [6, -18, 8], [16, -12, 5], [-16, -20, 7]].map(([x, z, s], i) => (
            <mesh key={i} position={[x, -s * 0.45, z]} scale={[2, 0.6, 1]}><sphereGeometry args={[s, 32, 16]} />{suave("#e2b877", 1)}</mesh>
          ))}
          {[[-4, -16, 5], [1.5, -20, 6.5], [6.5, -17, 4]].map(([x, z, h], i) => (
            <mesh key={i} position={[x, h / 2, z]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[h * 0.85, h, 4]} />{low("#d9a95e")}</mesh>
          ))}
          <Sol position={[12, 14, -40]} radio={2} halo={14} />
          <Cactus p={[-3.2, 0, -1.5]} s={1.2} />
          <Cactus p={[3.8, 0, -3.5]} s={1.0} />
          <Cactus p={[-6, 0, -6]} s={1.4} />
          {puntos.slice(0, 10).map(([x, z, v], i) => (
            <mesh key={i} position={[x, 0.08, z]} scale={0.15 + v * 0.2} castShadow><dodecahedronGeometry args={[1, 0]} />{low("#b08a5a")}</mesh>
          ))}
        </>
      )}
      {lugar === "polo" && (
        <>
          {[[-6, -14, 4], [5, -18, 6], [14, -13, 3.5]].map(([x, z, h], i) => (
            <mesh key={i} position={[x, h / 2 - 0.3, z]} rotation={[0, i, 0]}><dodecahedronGeometry args={[h * 0.8, 0]} />
              <meshPhysicalMaterial color="#dbeefe" roughness={0.2} clearcoat={1} flatShading /></mesh>
          ))}
          {puntos.slice(0, 12).map(([x, z, v], i) => (
            <mesh key={i} position={[x, 0.2 + v * 0.2, z]} rotation={[0, v * 3, 0]} scale={[0.5 + v, 0.4 + v * 0.5, 0.5 + v]} castShadow>
              <boxGeometry args={[1, 1, 1]} /><meshPhysicalMaterial color="#cfe8fb" roughness={0.15} clearcoat={1} /></mesh>
          ))}
          {/* nieve cayendo */}
          {Array.from({ length: 60 }, (_, i) => {
            const rr = azar(200 + i);
            const x = (rr() - 0.5) * 14, z = -rr() * 10 + 3, y = 7 - ((rr() * 7 + t * (0.6 + rr() * 0.4)) % 7);
            return <mesh key={i} position={[x + Math.sin(t + i) * 0.2, y, z]}><sphereGeometry args={[0.04, 6, 5]} /><meshBasicMaterial color="#ffffff" /></mesh>;
          })}
        </>
      )}
      {lugar === "selva" && (
        <>
          <Palmera p={[-3.5, 0, -3]} s={1.3} t={t} />
          <Palmera p={[4.2, 0, -5]} s={1.6} t={t + 1} />
          <Palmera p={[-7, 0, -9]} s={1.8} t={t + 2} />
          <Palmera p={[8, 0, -11]} s={2} t={t + 3} />
          <mesh rotation={[-Math.PI / 2, 0, 0.3]} position={[1, 0.02, -6]}><planeGeometry args={[3, 30]} />
            <meshPhysicalMaterial color="#2a8fc4" roughness={0.05} clearcoat={1} /></mesh>
          {puntos.map(([x, z, v], i) => (
            <mesh key={i} position={[x, 0.3 + v * 0.3, z]} rotation={[0.6, v * 6, 0]} scale={[0.5 + v * 0.6, 0.05, 0.25 + v * 0.3]} castShadow>
              <sphereGeometry args={[1, 12, 8]} />{suave(v > 0.5 ? "#15803d" : "#22c55e", 0.8)}
            </mesh>
          ))}
          {[[-2.2, 0.6], [2.6, 0.9], [0.3, -1.2]].map(([x, z], i) => (
            <mesh key={i} position={[x, 0.25, z]} rotation={[0, i * 2, 0]} scale={[0.32, 0.22, 0.32]}><sphereGeometry args={[0.5, 16, 10]} />{suave("#f472b6", 0.6)}</mesh>
          ))}
        </>
      )}

      {animal && <Animal forma={formaToma(toma, t, dur)} nombre={animal} t={t} position={[0.95, 0, 1.0]} rotation={[0, -0.4, 0]} scale={1.2} />}
      {toma.pompon !== false && <PomponExplica t={t} boca={boca} lado={-1} position={[-0.9, 0, 1.3]} scale={0.7} />}
      {toma.texto && <Etiqueta t={t} desde={0.35} texto={toma.texto} p={[0, 4.2, -1]} ancho={3.2} />}
      {toma.texto2 && <Etiqueta t={t} desde={Math.min(1.4, dur * 0.4)} texto={toma.texto2} color="#facc15" p={[0, 3.1, -1]} ancho={2.4} />}
    </>
  );
};

// ============ LABORATORIO ============

function texturaAzulejos() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#e6f2f5"; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#c3d9df"; ctx.lineWidth = 4;
  for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 64, 0); ctx.lineTo(i * 64, 256); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * 64); ctx.lineTo(256, i * 64); ctx.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(8, 4);
  return t;
}

const Matraz: React.FC<{ p: [number, number, number]; liquido: string; t: number; burbujas?: boolean; s?: number }> = ({ p, liquido, t, burbujas, s = 1 }) => {
  const geo = useMemo(() => new THREE.LatheGeometry(
    [[0.001, 0], [0.28, 0.01], [0.3, 0.05], [0.1, 0.45], [0.08, 0.5], [0.08, 0.72], [0.1, 0.74]].map(([x, y]) => new THREE.Vector2(x, y)), 32), []);
  const geoLiq = useMemo(() => new THREE.LatheGeometry(
    [[0.001, 0.015], [0.27, 0.02], [0.285, 0.05], [0.16, 0.28], [0.001, 0.28]].map(([x, y]) => new THREE.Vector2(x, y)), 32), []);
  return (
    <group position={p} scale={s}>
      <mesh geometry={geoLiq}><meshStandardMaterial color={liquido} emissive={liquido} emissiveIntensity={0.35} roughness={0.2} /></mesh>
      <mesh geometry={geo}><meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.28} roughness={0.05} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      {burbujas && <Subiendo t={t} n={10} caja={[0.12, 0.9, 0.12]} color={liquido} tam={0.035} vel={0.8} semilla={5} opacidad={0.9} desde={[0, 0.25, 0]} />}
    </group>
  );
};

const Microscopio: React.FC<{ p: [number, number, number]; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.04, 0]} castShadow><boxGeometry args={[0.5, 0.08, 0.6]} /><meshStandardMaterial color="#f1f5f9" roughness={0.4} /></mesh>
    <mesh position={[0, 0.45, -0.2]} rotation={[0.2, 0, 0]} castShadow><boxGeometry args={[0.12, 0.8, 0.14]} /><meshStandardMaterial color="#f1f5f9" roughness={0.4} /></mesh>
    <mesh position={[0, 0.32, 0.02]} castShadow><boxGeometry args={[0.36, 0.04, 0.3]} /><meshStandardMaterial color="#1f2937" roughness={0.5} /></mesh>
    <mesh position={[0, 0.75, -0.02]} rotation={[0.45, 0, 0]} castShadow><cylinderGeometry args={[0.07, 0.07, 0.5, 20]} /><meshStandardMaterial color="#1f2937" roughness={0.4} /></mesh>
    <mesh position={[0, 0.98, -0.13]} rotation={[0.45, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.12, 16]} /><meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.3} /></mesh>
    <mesh position={[0, 0.48, 0.1]}><cylinderGeometry args={[0.035, 0.035, 0.18, 12]} /><meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} /></mesh>
  </group>
);

const Pizarra: React.FC<{ texto: string; t: number } & ThreeElements["group"]> = ({ texto, t, ...props }) => {
  const tex = useTexturaTexto(enLineas(texto, 14), { fondo: "#1f4d3a", color: "#f8fafc", ancho: 1024, alto: 560, tam: 150 });
  const s = resorte(t, 0.3, 12, 160);
  return (
    <group {...props} scale={[s, s, 1]}>
      <mesh><boxGeometry args={[3.1, 1.75, 0.08]} />{suave("#9a6a3a")}</mesh>
      <mesh position={[0, 0, 0.045]}><planeGeometry args={[2.9, 1.58]} /><meshStandardMaterial map={tex} roughness={0.9} /></mesh>
    </group>
  );
};

export const EscenaLaboratorio: React.FC<PropsEscena> = ({ t, dur, boca, toma }) => {
  const azulejos = useMemo(() => texturaAzulejos(), []);
  const k = suaveS(entre(t, 0, dur));
  return (
    <>
      <Camara pos={[0.2, 2.4 - 0.15 * k, 8.0 - 1.0 * k]} mira={[0, 1.85, 0]} fov={44} t={t} />
      <color attach="background" args={["#dbeaf0"]} />
      <hemisphereLight args={["#ffffff", "#9fb4bd", 1.0]} />
      <directionalLight position={[3, 6, 5]} intensity={2.0} color="#ffffff" castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-radius={5} shadow-bias={-0.0004} />
      <pointLight position={[-2, 3.5, 2]} intensity={8} color="#e0f2fe" />
      <mesh position={[0, 3, -2]} receiveShadow><planeGeometry args={[20, 8]} /><meshStandardMaterial map={azulejos} roughness={0.5} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[20, 12]} />{suave("#cbd5e1", 0.6)}</mesh>
      {/* mesón */}
      <mesh position={[0, 0.55, 0.2]} castShadow receiveShadow><boxGeometry args={[5.6, 1.1, 1.4]} />{suave("#94a3b8", 0.5)}</mesh>
      <mesh position={[0, 1.13, 0.2]} castShadow receiveShadow><boxGeometry args={[5.8, 0.08, 1.5]} /><meshStandardMaterial color="#f8fafc" roughness={0.25} /></mesh>
      {[-2, -0.7, 0.7, 2].map((x) => (
        <mesh key={x} position={[x, 0.6, 0.91]}><boxGeometry args={[1.15, 0.9, 0.02]} />{suave("#a8b6c6", 0.5)}</mesh>
      ))}
      {/* repisa con frascos */}
      <mesh position={[2.45, 2.5, -1.75]} castShadow><boxGeometry args={[2.8, 0.06, 0.4]} />{suave("#f8fafc", 0.4)}</mesh>
      {["#22c55e", "#3b82f6", "#f43f5e", "#facc15", "#a855f7"].map((c, i) => (
        <group key={c} position={[1.35 + i * 0.55, 2.53, -1.75]}>
          <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.13, 0.13, 0.4, 16]} /><meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.3} depthWrite={false} /></mesh>
          <mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.12, 0.12, 0.25, 16]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.25} /></mesh>
          <mesh position={[0, 0.43, 0]}><cylinderGeometry args={[0.07, 0.07, 0.06, 12]} />{suave("#64748b")}</mesh>
        </group>
      ))}
      <Pizarra texto={toma.texto ?? ""} t={t} position={[-0.55, 2.72, -1.9]} />
      <Matraz p={[-1.6, 1.17, 0.3]} liquido="#22c55e" t={t} burbujas />
      <Matraz p={[-1.05, 1.17, 0.55]} liquido="#3b82f6" t={t + 2} burbujas s={0.75} />
      <Microscopio p={[0.55, 1.17, 0.15]} s={1.1} />
      {/* tubos de ensayo */}
      <mesh position={[-0.55, 1.25, 0.6]} castShadow><boxGeometry args={[0.7, 0.12, 0.18]} />{suave("#e2e8f0")}</mesh>
      {["#f43f5e", "#facc15", "#22c55e", "#3b82f6"].map((c, i) => (
        <group key={c} position={[-0.8 + i * 0.17, 1.42, 0.6]}>
          <mesh><cylinderGeometry args={[0.045, 0.045, 0.45, 12]} /><meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.3} depthWrite={false} /></mesh>
          <mesh position={[0, -0.1, 0]}><cylinderGeometry args={[0.04, 0.04, 0.22, 12]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.3} /></mesh>
        </group>
      ))}
      {toma.animal && <Animal forma={formaToma(toma, t, dur)} nombre={toma.animal} t={t} position={[-0.1, 1.17, 0.6]} scale={0.72} />}
      {toma.pompon !== false && <PomponExplica t={t} boca={boca} lado={1} position={[0.8, 0.0, 1.25]} scale={0.7} />}
      {toma.texto2 && <Etiqueta t={t} desde={Math.min(1.4, dur * 0.4)} texto={toma.texto2} color="#facc15" p={[0, 4.0, 0]} ancho={2.6} />}
    </>
  );
};

// ============ MICROSCOPIO (vista por el lente) ============

export const EscenaMicroscopio: React.FC<PropsEscena> = ({ t, dur, toma }) => {
  const animal: NombreAnimal | undefined = toma.animal; // sin animal: solo células (nunca uno inventado)
  const k = suaveS(entre(t, 0, dur));
  const celulas = useMemo(() => { const r = azar(77); return Array.from({ length: 22 }, () => [r(), r(), r(), r()]); }, []);
  return (
    <>
      <Camara pos={[0, 0.6, 3.4 - 0.5 * k]} mira={[0, 0.35, 0]} fov={42} t={t} />
      <color attach="background" args={["#d9f3ee"]} />
      <ambientLight intensity={1.2} color="#f0fffb" />
      <directionalLight position={[0, 3, 4]} intensity={1.6} />
      {celulas.map(([a, b, c, d], i) => (
        <mesh key={i} position={[(a - 0.5) * 5 + Math.sin(t * 0.5 + i) * 0.1, (b - 0.4) * 3.5, -1.5 - c * 2]} scale={[0.15 + d * 0.3, 0.12 + d * 0.22, 0.05]}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial color={i % 3 ? "#9fe0c8" : "#c4b5fd"} transparent opacity={0.45} roughness={0.3} depthWrite={false} />
        </mesh>
      ))}
      <Subiendo t={t} n={30} caja={[4, 3.5, 2]} color="#ffffff" tam={0.025} vel={0.25} semilla={12} opacidad={0.7} desde={[0, -1.2, -0.5]} />
      {animal && <Animal forma={formaToma(toma, t, dur)} nombre={animal} t={t} position={[0, 0.0 + Math.sin(t * 0.9) * 0.05, 0]} rotation={[0.15, -0.5 + Math.sin(t * 0.5) * 0.5 * (1 - formaToma(toma, t, dur)) + formaToma(toma, t, dur) * 1.35, 0]} scale={1.25} />}
      {toma.texto && <Etiqueta t={t} desde={0.5} texto={toma.texto} color="#ffffff" p={[0, 1.35, 0]} ancho={1.5} />}
    </>
  );
};

// ============ CUERPO HUMANO ============

export type Organo = "corazon" | "cerebro" | "pulmones" | "estomago" | "huesos" | "ojo";

const POS_ORGANO: Record<Organo, [number, number, number]> = {
  corazon: [0.1, 2.05, 0.1], cerebro: [0, 2.82, 0], pulmones: [0, 2.05, 0], estomago: [0.12, 1.7, 0.08],
  huesos: [0, 1.6, 0], ojo: [0.12, 2.75, 0.28],
};

export const EscenaCuerpo: React.FC<PropsEscena> = ({ t, dur, toma }) => {
  const organo: Organo = toma.organo ?? "corazon";
  const k = suaveS(entre(t, 0, dur));
  const foco = POS_ORGANO[organo];
  const lejos = organo === "huesos" ? 6.2 : 5.6 - 2.3 * k;
  const latido = 1 + 0.12 * Math.max(0, Math.sin(t * 7.5)) ** 8;
  const respira = 1 + 0.08 * Math.sin(t * 2);
  const piel = (
    <meshPhysicalMaterial color="#7dd3fc" emissive="#0ea5e9" emissiveIntensity={0.25} transparent opacity={organo === "huesos" ? 0.18 : 0.26}
      roughness={0.2} depthWrite={false} side={THREE.DoubleSide} />
  );
  const brillo = (c: string, activo: boolean) => (
    <meshStandardMaterial color={c} emissive={c} emissiveIntensity={activo ? 0.55 + 0.25 * Math.sin(t * 4) : 0.05} roughness={0.45}
      transparent={!activo} opacity={activo ? 1 : 0.35} />
  );
  const hueso = <meshStandardMaterial color="#f8fafc" emissive="#ffffff" emissiveIntensity={organo === "huesos" ? 0.35 : 0} roughness={0.5} transparent={organo !== "huesos"} opacity={organo === "huesos" ? 1 : 0.25} />;
  const giro = organo === "huesos" ? Math.sin(t * 0.6) * 0.5 : Math.sin(t * 0.5) * 0.25;
  return (
    <>
      <Camara pos={[0, foco[1] + 0.1 + (organo === "huesos" ? 0.2 : 0), lejos]} mira={[foco[0] * 0.5, foco[1], 0]} fov={42} t={t} />
      <Cielo paradas={[[0, "#020617"], [0.5, "#0b2a4a"], [1, "#020617"]]} radio={30} />
      {/* rejilla de "holograma" */}
      <gridHelper args={[20, 40, "#1e6fa8", "#0f3a5e"]} position={[0, 0, 0]} />
      <ambientLight intensity={0.6} color="#bfe3ff" />
      <directionalLight position={[2, 5, 5]} intensity={1.6} />
      <group rotation={[0, giro, 0]}>
        {/* silueta */}
        <mesh position={[0, 2.78, 0]}><sphereGeometry args={[0.34, 32, 24]} />{piel}</mesh>
        <mesh position={[0, 2.38, 0]}><cylinderGeometry args={[0.11, 0.13, 0.2, 16]} />{piel}</mesh>
        <mesh position={[0, 1.88, 0]} scale={[1, 1, 0.62]}><capsuleGeometry args={[0.42, 0.75, 10, 24]} />{piel}</mesh>
        {[-1, 1].map((l) => (
          <group key={l}>
            <mesh position={[l * 0.58, 1.92, 0]} rotation={[0, 0, l * 0.12]}><capsuleGeometry args={[0.11, 0.95, 8, 14]} />{piel}</mesh>
            <mesh position={[l * 0.21, 0.72, 0]}><capsuleGeometry args={[0.15, 1.15, 8, 14]} />{piel}</mesh>
          </group>
        ))}
        {/* esqueleto simple */}
        <mesh position={[0, 1.85, -0.08]}><cylinderGeometry args={[0.045, 0.05, 1.2, 10]} />{hueso}</mesh>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[0, 2.25 - i * 0.11, -0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.62, 1]}>
            <torusGeometry args={[0.3 - Math.abs(i - 2) * 0.02, 0.018, 6, 24]} />{hueso}
          </mesh>
        ))}
        <mesh position={[0, 1.32, 0]} scale={[1, 0.5, 0.7]}><torusGeometry args={[0.24, 0.05, 8, 20]} />{hueso}</mesh>
        {[-1, 1].map((l) => (
          <group key={l}>
            <mesh position={[l * 0.21, 0.72, 0]}><cylinderGeometry args={[0.04, 0.04, 1.3, 8]} />{hueso}</mesh>
            <mesh position={[l * 0.6, 1.92, 0]} rotation={[0, 0, l * 0.12]}><cylinderGeometry args={[0.03, 0.03, 1.0, 8]} />{hueso}</mesh>
          </group>
        ))}
        <mesh position={[0, 2.8, 0]} scale={[0.85, 0.9, 0.9]}><sphereGeometry args={[0.3, 20, 16]} />{hueso}</mesh>
        {/* órganos */}
        <group position={POS_ORGANO.cerebro} scale={organo === "cerebro" ? 1 : 0.95}>
          {Array.from({ length: 14 }, (_, i) => {
            const a = i * 2.4, y = (i % 4) * 0.04;
            return <mesh key={i} position={[Math.cos(a) * 0.12, y, Math.sin(a) * 0.14]}><sphereGeometry args={[0.11, 14, 10]} />{brillo("#f9a8d4", organo === "cerebro")}</mesh>;
          })}
        </group>
        {[-1, 1].map((l) => (
          <mesh key={l} position={[l * 0.19, 2.05, 0]} scale={[0.15 * respira, 0.3 * respira, 0.14 * respira]}><sphereGeometry args={[1, 20, 16]} />{brillo("#fda4af", organo === "pulmones")}</mesh>
        ))}
        <group position={POS_ORGANO.corazon} scale={latido * 0.85} rotation={[0, 0, -0.3]}>
          {[-1, 1].map((l) => <mesh key={l} position={[l * 0.06, 0.04, 0]}><sphereGeometry args={[0.085, 16, 12]} />{brillo("#ef4444", organo === "corazon")}</mesh>)}
          <mesh position={[0, -0.07, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.135, 0.2, 16]} />{brillo("#ef4444", organo === "corazon")}</mesh>
        </group>
        <mesh position={POS_ORGANO.estomago} rotation={[0, 0, 0.5]} scale={[0.2, 0.12, 0.1]}><sphereGeometry args={[1, 18, 14]} />{brillo("#fb923c", organo === "estomago")}</mesh>
        {[-1, 1].map((l) => (
          <group key={l} position={[l * 0.12, 2.75, 0.28]}>
            <mesh><sphereGeometry args={[0.055, 14, 10]} />{brillo("#ffffff", organo === "ojo")}</mesh>
            <mesh position={[0, 0, 0.04]}><sphereGeometry args={[0.025, 10, 8]} />{brillo("#2563eb", organo === "ojo")}</mesh>
          </group>
        ))}
      </group>
      {toma.texto && <Etiqueta t={t} desde={0.4} texto={toma.texto} p={[0, foco[1] + (organo === "huesos" ? 1.8 : 1.0 - 0.3 * k), 0.5]} ancho={organo === "huesos" ? 2.6 : 2.0 - 0.6 * k} />}
      {toma.texto2 && <Etiqueta t={t} desde={Math.min(1.4, dur * 0.4)} texto={toma.texto2} color="#facc15" p={[0, foco[1] - (organo === "huesos" ? 1.9 : 0.95 - 0.3 * k), 0.5]} ancho={organo === "huesos" ? 2.2 : 1.7 - 0.5 * k} />}
    </>
  );
};

// ============ HISTORIA (épocas) ============

export type Epoca = "prehistoria" | "hielo" | "egipto" | "roma" | "medieval";

const Helecho: React.FC<{ p: [number, number, number]; s?: number; t: number }> = ({ p, s = 1, t }) => (
  <group position={p} scale={s}>
    {Array.from({ length: 7 }, (_, i) => (
      <group key={i} rotation={[0, (i / 7) * Math.PI * 2, 0]}>
        <mesh position={[0.35, 0.35, 0]} rotation={[0, 0, -0.7 + Math.sin(t * 1.2 + i) * 0.05]} scale={[0.5, 0.06, 0.13]} castShadow>
          <sphereGeometry args={[1, 12, 8]} />{suave(i % 2 ? "#3f8f3a" : "#4fa64a", 0.8)}
        </mesh>
      </group>
    ))}
  </group>
);

const Columna: React.FC<{ p: [number, number, number]; h?: number; s?: number }> = ({ p, h = 2.4, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.08, 0]} castShadow receiveShadow><boxGeometry args={[0.5, 0.16, 0.5]} />{suave("#ece4d4", 0.7)}</mesh>
    <mesh position={[0, h / 2, 0]} castShadow><cylinderGeometry args={[0.17, 0.2, h, 16]} />{suave("#f3ecdf", 0.7)}</mesh>
    <mesh position={[0, h + 0.08, 0]} castShadow><boxGeometry args={[0.48, 0.16, 0.48]} />{suave("#ece4d4", 0.7)}</mesh>
  </group>
);

const Torre: React.FC<{ p: [number, number, number]; h: number; r?: number; techo?: string; t: number }> = ({ p, h, r = 0.7, techo = "#2f6bf0", t }) => (
  <group position={p}>
    <mesh position={[0, h / 2, 0]} castShadow receiveShadow><cylinderGeometry args={[r, r * 1.05, h, 20]} />{low("#b8b2a6")}</mesh>
    {Array.from({ length: 8 }, (_, i) => (
      <mesh key={i} position={[Math.cos(i * 0.785) * r * 0.95, h + 0.12, Math.sin(i * 0.785) * r * 0.95]} castShadow><boxGeometry args={[0.2, 0.25, 0.2]} />{low("#a8a296")}</mesh>
    ))}
    <mesh position={[0, h + 0.85, 0]} castShadow><coneGeometry args={[r * 1.12, 1.4, 20]} />{suave(techo, 0.6)}</mesh>
    <mesh position={[0, h + 1.9, 0]}><cylinderGeometry args={[0.02, 0.02, 0.8, 6]} />{suave("#57534e")}</mesh>
    <mesh position={[0.25, h + 2.1, 0]} rotation={[0, Math.sin(t * 3) * 0.3, 0]} scale={[1, 1, 1]}>
      <planeGeometry args={[0.5, 0.3]} /><meshStandardMaterial color="#ef4444" side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, h * 0.62, r * 0.98]}><boxGeometry args={[0.16, 0.35, 0.05]} />{suave("#3b3530")}</mesh>
  </group>
);

const Fogata: React.FC<{ p: [number, number, number]; t: number }> = ({ p, t }) => (
  <group position={p}>
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[0, 0.06, 0]} rotation={[0, i * 0.8, Math.PI / 2 - 0.25]}><cylinderGeometry args={[0.05, 0.05, 0.6, 8]} />{suave("#5b3a22")}</mesh>
    ))}
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[Math.sin(t * 7 + i * 2) * 0.03, 0.22 + i * 0.1, 0]} scale={[0.14 - i * 0.03, 0.22 + Math.sin(t * 11 + i) * 0.04, 0.14 - i * 0.03]}>
        <sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color={["#ff7a1a", "#ffb020", "#fff1a0"][i]} toneMapped={false} />
      </mesh>
    ))}
    <pointLight position={[0, 0.5, 0]} intensity={6 + Math.sin(t * 13) * 1.5} color="#ff9a3c" distance={6} />
    <Subiendo t={t} n={10} caja={[0.3, 1.6, 0.3]} color="#ffb020" tam={0.025} vel={1.2} semilla={31} opacidad={0.9} desde={[0, 0.4, 0]} />
  </group>
);

const DATOS_EPOCA: Record<Epoca, { cielo: [number, string][]; niebla: string; suelo: string; luz: string; animal: NombreAnimal | null }> = {
  prehistoria: { cielo: [[0, "#4b8fc9"], [0.35, "#a9d6c6"], [0.5, "#f1e7c0"], [1, "#f1e7c0"]], niebla: "#cfe3c4", suelo: "#5d8f3e", luz: "#fff0cf", animal: "trex" },
  hielo: { cielo: [[0, "#6b9cd6"], [0.35, "#c3dcf2"], [0.5, "#eef6ff"], [1, "#eef6ff"]], niebla: "#e6f0fa", suelo: "#eef4f9", luz: "#ffffff", animal: "mamut" },
  egipto: { cielo: [[0, "#2f86d6"], [0.35, "#8fcaf0"], [0.48, "#fde3b5"], [0.5, "#f0c98a"], [1, "#f0c98a"]], niebla: "#f6d9a6", suelo: "#e4bf82", luz: "#fff0cc", animal: null },
  roma: { cielo: [[0, "#3d8de0"], [0.35, "#a5d3f5"], [0.5, "#eaf5ff"], [1, "#eaf5ff"]], niebla: "#e2eef5", suelo: "#9fbf6a", luz: "#fff3d6", animal: null },
  medieval: { cielo: [[0, "#4a86c8"], [0.35, "#a9cdee"], [0.5, "#e8f2fb"], [1, "#e8f2fb"]], niebla: "#d9e8f2", suelo: "#6fa84f", luz: "#fff0d0", animal: null },
};

export const EscenaHistoria: React.FC<PropsEscena> = ({ t, dur, boca, toma }) => {
  const epoca: Epoca = toma.epoca ?? "egipto";
  const d = DATOS_EPOCA[epoca];
  const animal = toma.animal; // el dinosaurio/mamut grande solo si el guion lo nombra (al fondo igual hay)
  const k = suaveS(entre(t, 0, dur));
  const r = useMemo(() => azar(epoca.length * 31), [epoca]);
  const puntos = useMemo(() => Array.from({ length: 24 }, () => [(r() - 0.5) * 20, -2 - r() * 12, r()]), [r]);
  const grande = animal === "trex" || animal === "mamut" || animal === "sauropodo";
  return (
    <>
      <Camara pos={[0.4 - 0.4 * k, 2.2 - 0.2 * k, 9.5 - 1.8 * k]} mira={[0, 1.7, -2]} fov={44} t={t} />
      <Cielo paradas={d.cielo} />
      <fog attach="fog" args={[d.niebla, 24, 65]} />
      <hemisphereLight args={["#ffffff", d.suelo, 0.95]} />
      <directionalLight position={[6, 9, 7]} intensity={2.6} color={d.luz} castShadow shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={6}
        shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={11} shadow-camera-bottom={-11} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[60, 64]} />{suave(d.suelo, 1)}</mesh>

      {epoca === "prehistoria" && (
        <>
          <group position={[7, 0, -22]}>
            <mesh position={[0, 3, 0]}><cylinderGeometry args={[1.3, 6, 6, 12]} />{low("#5a4a44")}</mesh>
            <Subiendo t={t} n={14} caja={[2, 8, 2]} color="#6b6060" tam={0.8} vel={1} semilla={8} opacidad={0.5} desde={[0, 6.2, 0]} />
          </group>
          <Animal nombre="sauropodo" t={t} position={[-2.2, 0, -11]} rotation={[0, 0.7, 0]} scale={3} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.5, 0.02, -5]}><circleGeometry args={[2.4, 36]} />
            <meshPhysicalMaterial color="#3b9be0" roughness={0.05} clearcoat={1} /></mesh>
          {puntos.map(([x, z, v], i) => <Helecho key={i} p={[x, 0, z - 1.5]} s={0.6 + v * 0.9} t={t + i} />)}
          <Palmera p={[5.5, 0, -9]} s={1.6} t={t} />
          <Palmera p={[-8, 0, -12]} s={1.9} t={t + 2} />
        </>
      )}
      {epoca === "hielo" && (
        <>
          <MontanaNevada p={[-6, 0, -20]} h={10} />
          <MontanaNevada p={[5, 0, -24]} h={13} />
          {/* cueva */}
          <group position={[-4.2, 0, -4]}>
            <mesh scale={[2.6, 2.2, 2]} castShadow><dodecahedronGeometry args={[1, 1]} />{low("#8b8f96")}</mesh>
            <mesh position={[0.4, 0.55, 1.6]} scale={[0.9, 1.0, 0.5]}><sphereGeometry args={[1, 20, 14]} /><meshBasicMaterial color="#1f1a18" /></mesh>
          </group>
          <Fogata p={[-2.2, 0, -1.4]} t={t} />
          {puntos.slice(0, 10).map(([x, z, v], i) => (
            <mesh key={i} position={[x, 0.2, z]} scale={[0.5 + v, 0.35 + v * 0.4, 0.5 + v]} castShadow><dodecahedronGeometry args={[1, 0]} />
              <meshPhysicalMaterial color="#dbeefe" roughness={0.2} clearcoat={1} flatShading /></mesh>
          ))}
          {Array.from({ length: 50 }, (_, i) => {
            const rr = azar(300 + i);
            const x = (rr() - 0.5) * 14, z = -rr() * 10 + 3, y = 7 - ((rr() * 7 + t * (0.6 + rr() * 0.4)) % 7);
            return <mesh key={i} position={[x + Math.sin(t + i) * 0.2, y, z]}><sphereGeometry args={[0.04, 6, 5]} /><meshBasicMaterial color="#ffffff" /></mesh>;
          })}
        </>
      )}
      {epoca === "egipto" && (
        <>
          {[[-3.5, -14, 6], [3, -17, 8], [9, -15, 5]].map(([x, z, h], i) => (
            <group key={i} position={[x, 0, z]} rotation={[0, Math.PI / 4, 0]}>
              <mesh position={[0, h / 2, 0]} castShadow><coneGeometry args={[h * 0.85, h, 4]} />{low("#d9a95e")}</mesh>
              <mesh position={[0, h - h * 0.08, 0]}><coneGeometry args={[h * 0.85 * 0.16, h * 0.16, 4]} /><meshStandardMaterial color="#ffd34d" metalness={0.6} roughness={0.3} /></mesh>
            </group>
          ))}
          {/* obelisco */}
          <group position={[2.3, 0, -5.5]}>
            <mesh position={[0, 0.15, 0]} castShadow><boxGeometry args={[1.0, 0.3, 1.0]} />{low("#c9a063")}</mesh>
            <mesh position={[0, 2.2, 0]} castShadow><cylinderGeometry args={[0.24, 0.36, 3.8, 4]} />{low("#dcb072")}</mesh>
            <mesh position={[0, 4.35, 0]} castShadow><coneGeometry args={[0.24, 0.5, 4]} /><meshStandardMaterial color="#ffd34d" metalness={0.6} roughness={0.3} flatShading /></mesh>
          </group>
          <mesh rotation={[-Math.PI / 2, 0, -0.25]} position={[4, 0.02, -6]}><planeGeometry args={[2.6, 30]} />
            <meshPhysicalMaterial color="#2a8fc4" roughness={0.05} clearcoat={1} /></mesh>
          <Palmera p={[-3.4, 0, -5.5]} s={1.2} t={t} />
          <Palmera p={[6.5, 0, -8]} s={1.5} t={t + 1} />
          <Sol position={[-14, 15, -40]} radio={2} halo={14} />
        </>
      )}
      {epoca === "roma" && (
        <>
          {/* coliseo */}
          <group position={[3, 0, -14]}>
            {[0, 1, 2].map((piso) => (
              <group key={piso} position={[0, piso * 1.4, 0]} scale={[1, 1, 0.8]}>
                <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
                  <cylinderGeometry args={[5, 5, 1.4, 48, 1, true, piso === 2 ? 0.9 : 0, piso === 2 ? Math.PI * 2 - 1.6 : Math.PI * 2]} />
                  <meshStandardMaterial color={piso % 2 ? "#d9c29a" : "#e0caa2"} roughness={0.85} side={THREE.DoubleSide} />
                </mesh>
                {piso < 2 && <mesh position={[0, 1.42, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[5, 0.08, 6, 48]} />{low("#cdb48a")}</mesh>}
                {Array.from({ length: 30 }, (_, i) => {
                  const a2 = (i / 30) * Math.PI * 2;
                  if (piso === 2 && (a2 < 0.95 || a2 > Math.PI * 2 - 0.75)) return null;
                  return (
                    <mesh key={i} position={[Math.sin(a2) * 5.02, 0.62, Math.cos(a2) * 5.02]} rotation={[0, a2, 0]}>
                      <planeGeometry args={[0.5, 0.85]} /><meshBasicMaterial color="#6b5a43" side={THREE.DoubleSide} />
                    </mesh>
                  );
                })}
              </group>
            ))}
          </group>
          {/* templo */}
          <group position={[-2.6, 0, -8]} rotation={[0, 0.3, 0]}>
            <mesh position={[0, 0.15, 0]} receiveShadow castShadow><boxGeometry args={[3.6, 0.3, 2]} />{suave("#e8dfcd", 0.7)}</mesh>
            {[-1.4, -0.47, 0.47, 1.4].map((x) => <Columna key={x} p={[x, 0.3, 0.7]} h={2.3} />)}
            <mesh position={[0, 2.85, 0.1]} castShadow><boxGeometry args={[3.7, 0.3, 2.1]} />{suave("#ece4d4", 0.7)}</mesh>
            <mesh position={[0, 3.35, 0.1]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.42]} castShadow><coneGeometry args={[2.6, 0.7, 4]} />{suave("#e2d5bd", 0.7)}</mesh>
          </group>
          {[[-7, -9], [7.5, -7], [-2, -12], [9, -12]].map(([x, z], i) => (
            <group key={i} position={[x, 0, z]}>
              <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.06, 0.08, 0.6, 6]} />{suave("#6b4a2d")}</mesh>
              <mesh position={[0, 1.8, 0]} scale={[0.45, 1.6, 0.45]} castShadow><sphereGeometry args={[1, 12, 10]} />{suave("#2f5d34", 0.9)}</mesh>
            </group>
          ))}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}><planeGeometry args={[2.2, 40]} />{suave("#cbbf9f", 0.9)}</mesh>
        </>
      )}
      {epoca === "medieval" && (
        <>
          <group position={[1.5, 0, -12]}>
            <mesh position={[0, 0.6, 0]} scale={[9, 1.2, 7]}><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />{suave("#5f9a45", 1)}</mesh>
            <group position={[0, 1.6, 0]}>
              <mesh position={[0, 1.3, 1.9]} castShadow receiveShadow><boxGeometry args={[4.4, 2.6, 0.5]} />{low("#c2bcb0")}</mesh>
              <mesh position={[0, 1.3, -1.9]} castShadow><boxGeometry args={[4.4, 2.6, 0.5]} />{low("#c2bcb0")}</mesh>
              <mesh position={[-2.1, 1.3, 0]} castShadow><boxGeometry args={[0.5, 2.6, 3.8]} />{low("#c2bcb0")}</mesh>
              <mesh position={[2.1, 1.3, 0]} castShadow><boxGeometry args={[0.5, 2.6, 3.8]} />{low("#c2bcb0")}</mesh>
              {Array.from({ length: 9 }, (_, i) => (
                <mesh key={i} position={[-2 + i * 0.5, 2.75, 1.9]} castShadow><boxGeometry args={[0.25, 0.3, 0.52]} />{low("#b5afa3")}</mesh>
              ))}
              <mesh position={[0, 0.65, 2.16]}><boxGeometry args={[1, 1.3, 0.05]} />{suave("#5b3a22")}</mesh>
              <mesh position={[0, 1.3, 2.16]} rotation={[0, 0, 0]}><cylinderGeometry args={[0.5, 0.5, 0.05, 20, 1, false, 0, Math.PI]} />{suave("#5b3a22")}</mesh>
              <Torre p={[-2.2, 0, 2]} h={3.6} t={t} />
              <Torre p={[2.2, 0, 2]} h={3.6} t={t + 1} techo="#dc2626" />
              <Torre p={[-2.2, 0, -2]} h={3.6} t={t + 2} techo="#dc2626" />
              <Torre p={[2.2, 0, -2]} h={3.6} t={t + 3} />
              <Torre p={[0, 0, -0.5]} h={5.2} r={0.95} t={t + 4} techo="#7c3aed" />
            </group>
          </group>
          {puntos.slice(0, 14).map(([x, z, v], i) => (
            <group key={i} position={[x, 0, z + 1]} scale={1 + v}>
              <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.08, 0.1, 0.6, 6]} />{suave("#7a4b2d")}</mesh>
              <mesh position={[0, 0.95, 0]} castShadow><icosahedronGeometry args={[0.5, 1]} />{low("#3f8f3a")}</mesh>
            </group>
          ))}
        </>
      )}

      {animal && (
        <Animal forma={formaToma(toma, t, dur)} nombre={animal} t={t}
          position={grande ? [1.15, 0, -1.3] : [0.95, 0, 1.0]} rotation={[0, -0.55, 0]} scale={grande ? 1.6 : 1.2} />
      )}
      {toma.pompon !== false && <PomponExplica t={t} boca={boca} lado={-1} position={[-0.9, 0, 1.3]} scale={0.7} />}
      {toma.texto && <Etiqueta t={t} desde={0.35} texto={toma.texto} p={[0, 4.2, -1]} ancho={3.2} />}
      {toma.texto2 && <Etiqueta t={t} desde={Math.min(1.4, dur * 0.4)} texto={toma.texto2} color="#facc15" p={[0, 3.1, -1]} ancho={2.4} />}
    </>
  );
};

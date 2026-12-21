/**
 * El personaje del canal en 3D, hecho solo con formas simples (sin modelos descargados).
 * Mide ~2,9 unidades de alto con los pies en y = 0, mirando hacia +z.
 *
 * Se arma desde canal.json:
 *   "personaje_3d": { "piel": "#fbf8f2", "principal": "#2f6bf0", "cuerpo": "#272733", "gorro": true, "bufanda": true, "orejas": "ninguna" }
 * Lo que falte sale del personaje 2D ("personaje" → "aspecto": piel, sombrero, accesorio, orejas) y del color
 * principal del estilo. orejas: "ninguna", "gato", "oso" o "conejo".
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";
import canal from "../../../canal.json";
import { C as ESTILO_C } from "../estilo";
import { leerAspecto, PIEZAS } from "../personajeDibujo";

/** Mezcla un color con negro (t < 0) o con blanco (t > 0). */
function tono(hex: string, t: number) {
  const n = parseInt(hex.replace("#", ""), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t));
  return "#" + ch.map((v) => v.toString(16).padStart(2, "0")).join("");
}

type Config3D = { piel?: string; principal?: string; cuerpo?: string; gorro?: boolean; bufanda?: boolean; orejas?: string };
const CONF: Config3D = ((canal as Record<string, unknown>).personaje_3d ?? {}) as Config3D;
const ASPECTO = leerAspecto((canal as { personaje?: { aspecto?: unknown } }).personaje?.aspecto);
const PRINCIPAL = CONF.principal ?? ESTILO_C.principal;

export const ARMADO_3D = {
  gorro: CONF.gorro ?? ASPECTO.sombrero === "gorro",
  bufanda: CONF.bufanda ?? ASPECTO.accesorio === "bufanda",
  orejas: (CONF.orejas ?? (["gato", "oso", "conejo"].includes(ASPECTO.orejas) ? ASPECTO.orejas : "ninguna")) as string,
};

export const COLORES_3D = {
  tinta: "#272733",
  zapato: "#3a3a4a",
  piel: CONF.piel ?? (ASPECTO.piel === "blanco" ? "#fbf8f2" : PIEZAS.piel[ASPECTO.piel]),
  principal: PRINCIPAL,
  oscuro: tono(PRINCIPAL, -0.25),
  claro: tono(PRINCIPAL, 0.55),
  rosa: "#f7a1b4",
};
// cuerpo: el color de canal.json → personaje_3d.cuerpo, o el del 2D (negro, del color del canal o igual que la cabeza)
const CUERPO = CONF.cuerpo ?? ({ color: PRINCIPAL, rayas: PRINCIPAL, piel: COLORES_3D.piel } as Record<string, string>)[ASPECTO.cuerpo]
  ?? COLORES_3D.tinta;

export type Pose3D = {
  paso: number; // fase de caminata en radianes (0 = quieto)
  caminando: number; // 0..1 cuánto se nota la caminata
  saludo: number; // 0..1 brazo derecho arriba saludando
  saludoFase: number; // para mover la mano
  giro: number; // rotación del cuerpo en y (radianes)
  salto: number; // altura extra
  estira: number; // -1..1: negativo aplasta, positivo estira (para saltos)
  ladeo: number; // inclinación de la cabeza (radianes)
  cejas: number; // 0..1 cejas arriba (sorpresa)
  boca: number; // 0..1
  parpadeo: number; // 1 abierto, 0 cerrado
};

export const POSE3D_BASE: Pose3D = {
  paso: 0, caminando: 0, saludo: 0, saludoFase: 0, giro: 0, salto: 0, estira: 0, ladeo: 0, cejas: 0,
  boca: 0, parpadeo: 1,
};

const Mat: React.FC<{ color: string; rugoso?: number }> = ({ color, rugoso = 0.65 }) => (
  <meshStandardMaterial color={color} roughness={rugoso} metalness={0} />
);

/** Textura de tejido para el gorro (canales verticales). */
function texturaTejido(color: string, oscuro: string, horizontal = false) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = color; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) {
    const g = horizontal
      ? ctx.createLinearGradient(0, i * 16, 0, i * 16 + 16)
      : ctx.createLinearGradient(i * 16, 0, i * 16 + 16, 0);
    g.addColorStop(0, oscuro); g.addColorStop(0.35, color); g.addColorStop(0.65, color); g.addColorStop(1, oscuro);
    ctx.fillStyle = g;
    if (horizontal) ctx.fillRect(0, i * 16, 256, 16); else ctx.fillRect(i * 16, 0, 16, 256);
  }
  // puntitos de lana
  for (let y = 0; y < 256; y += 8) for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.beginPath(); ctx.ellipse(x + 8 + (y % 16 ? 0 : 0), y + 4, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Bolitas para que el pompón se vea esponjoso (siempre iguales). */
const BOLITAS: [number, number, number, number][] = Array.from({ length: 22 }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / 22);
  const th = Math.PI * (1 + Math.sqrt(5)) * i;
  return [Math.sin(phi) * Math.cos(th) * 0.13, Math.cos(phi) * 0.13, Math.sin(phi) * Math.sin(th) * 0.13, 0.075 + ((i * 7) % 5) * 0.006];
});

export const Personaje3D: React.FC<{ pose?: Partial<Pose3D>; casco?: boolean; sombra?: boolean } & ThreeElements["group"]> = ({
  pose: parcial, casco = false, sombra = true, ...props
}) => {
  const p = { ...POSE3D_BASE, ...parcial };
  const C = COLORES_3D;
  const tejido = useMemo(() => {
    const t = texturaTejido(C.principal, C.oscuro); t.repeat.set(3, 1); return t;
  }, [C.principal, C.oscuro]);
  const borde = useMemo(() => {
    const t = texturaTejido(C.oscuro, tono(C.oscuro, -0.3), true); t.repeat.set(1, 6); return t;
  }, [C.oscuro]);
  const bufanda = useMemo(() => {
    const t = texturaTejido(C.principal, C.oscuro); t.repeat.set(8, 1); return t;
  }, [C.principal, C.oscuro]);

  const vaiven = Math.sin(p.paso) * 0.55 * p.caminando;
  const rebote = Math.abs(Math.sin(p.paso)) * 0.08 * p.caminando;
  const balanceo = Math.sin(p.paso) * 0.06 * p.caminando;
  const brazoDer = 0.35 + 2.3 * p.saludo + Math.sin(p.saludoFase) * 0.3 * p.saludo;
  const sy = 1 + 0.18 * p.estira;
  const sxz = 1 - 0.09 * p.estira;

  return (
    <group {...props}>
      <group position={[0, p.salto + rebote, 0]} rotation={[0, p.giro, balanceo]} scale={[sxz, sy, sxz]}>
        {/* piernas */}
        {[-1, 1].map((lado) => (
          <group key={lado} position={[lado * 0.2, 0.62, 0]} rotation={[lado * vaiven, 0, 0]}>
            <mesh position={[0, -0.3, 0]} castShadow>
              <capsuleGeometry args={[0.11, 0.36, 8, 16]} />
              <Mat color={C.tinta} rugoso={0.55} />
            </mesh>
            <mesh position={[0, -0.55, 0.08]} scale={[1, 0.62, 1.45]} castShadow>
              <sphereGeometry args={[0.17, 24, 16]} />
              <Mat color={C.zapato} rugoso={0.45} />
            </mesh>
          </group>
        ))}

        {/* cuerpo */}
        <mesh position={[0, 1.02, 0]} scale={[1, 1.05, 0.9]} castShadow receiveShadow>
          <sphereGeometry args={[0.5, 48, 32]} />
          <meshPhysicalMaterial color={CUERPO} roughness={0.45} clearcoat={0.35} clearcoatRoughness={0.4} />
        </mesh>
        {/* pancita más clara */}
        <mesh position={[0, 0.96, 0.3]} scale={[0.58, 0.6, 0.34]}>
          <sphereGeometry args={[0.5, 32, 24]} />
          <Mat color={tono(CUERPO, 0.08)} rugoso={0.6} />
        </mesh>

        {/* brazos */}
        <group position={[-0.47, 1.22, 0]} rotation={[vaiven * 0.8, 0, -0.35]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.42, 8, 12]} />
            <Mat color={C.tinta} />
          </mesh>
          <mesh position={[0, -0.58, 0]} castShadow>
            <sphereGeometry args={[0.125, 20, 16]} />
            <Mat color={C.piel} rugoso={0.5} />
          </mesh>
        </group>
        <group position={[0.47, 1.22, 0]} rotation={[-vaiven * 0.8 * (1 - p.saludo), 0, brazoDer]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.42, 8, 12]} />
            <Mat color={C.tinta} />
          </mesh>
          <mesh position={[0, -0.58, 0]} castShadow>
            <sphereGeometry args={[0.125, 20, 16]} />
            <Mat color={C.piel} rugoso={0.5} />
          </mesh>
        </group>

        {ARMADO_3D.bufanda && <>
        {/* bufanda tejida */}
        <mesh position={[0, 1.42, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.4, 0.13, 16, 40]} />
          <meshStandardMaterial map={bufanda} roughness={0.95} />
        </mesh>
        <group position={[-0.2, 1.36, 0.45]} rotation={[0.28, 0, 0.12 + vaiven * 0.2]}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <boxGeometry args={[0.21, 0.48, 0.08]} />
            <meshStandardMaterial map={bufanda} roughness={0.95} />
          </mesh>
          {[-0.07, 0, 0.07].map((x) => (
            <mesh key={x} position={[x, -0.52, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.1, 6]} />
              <Mat color={C.claro} />
            </mesh>
          ))}
        </group>
        </>}

        {/* cabeza */}
        <group position={[0, 2.08, 0]} rotation={[0, 0, p.ladeo]}>
          <mesh castShadow>
            <sphereGeometry args={[0.72, 64, 48]} />
            <meshPhysicalMaterial color={C.piel} roughness={0.55} sheen={0.4} sheenColor="#ffe4d6" />
          </mesh>
          {/* ojos */}
          {[-1, 1].map((lado) => (
            <group key={lado} position={[lado * 0.24, 0.03, 0.635]} rotation={[0, lado * 0.33, 0]} scale={[1, p.parpadeo, 1]}>
              <mesh scale={[0.095, 0.135, 0.05]}>
                <sphereGeometry args={[1, 24, 18]} />
                <meshPhysicalMaterial color="#15151c" roughness={0.15} clearcoat={1} />
              </mesh>
              <mesh position={[-0.032, 0.05, 0.042]}>
                <sphereGeometry args={[0.03, 12, 8]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              <mesh position={[0.028, -0.045, 0.045]}>
                <sphereGeometry args={[0.014, 10, 8]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          ))}
          {/* cejas */}
          {[-1, 1].map((lado) => (
            <mesh key={lado} position={[lado * 0.25, 0.24 + 0.06 * p.cejas, 0.66]}
              rotation={[0.3, lado * 0.33, Math.PI / 2 + lado * (0.15 - 0.15 * p.cejas)]}>
              <capsuleGeometry args={[0.02, 0.1, 4, 8]} />
              <Mat color={C.tinta} />
            </mesh>
          ))}
          {/* mejillas */}
          {[-1, 1].map((lado) => (
            <mesh key={lado} position={[lado * 0.42, -0.15, 0.555]} rotation={[0, lado * 0.65, 0]} scale={[0.12, 0.075, 0.03]}>
              <sphereGeometry args={[1, 20, 14]} />
              <meshBasicMaterial color={C.rosa} transparent opacity={0.75} />
            </mesh>
          ))}
          {/* boca */}
          {p.boca > 0.08 ? (
            <group position={[0, -0.27, 0.655]}>
              <mesh scale={[0.11, 0.05 + 0.09 * p.boca, 0.04]}>
                <sphereGeometry args={[1, 20, 14]} />
                <meshStandardMaterial color="#5a1420" roughness={0.5} />
              </mesh>
              <mesh position={[0, -0.02 - 0.03 * p.boca, 0.012]} scale={[0.065, 0.03 + 0.03 * p.boca, 0.03]}>
                <sphereGeometry args={[1, 14, 10]} />
                <meshStandardMaterial color="#f07a8c" roughness={0.6} />
              </mesh>
            </group>
          ) : (
            <mesh position={[0, -0.235, 0.665]} rotation={[0.25, 0, Math.PI]}>
              <torusGeometry args={[0.11, 0.024, 10, 24, Math.PI]} />
              <Mat color={C.tinta} />
            </mesh>
          )}
          {ARMADO_3D.gorro && <>
          {/* gorro tejido */}
          <mesh position={[0, 0.05, 0]} castShadow>
            <sphereGeometry args={[0.76, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2.35]} />
            <meshStandardMaterial map={tejido} roughness={0.95} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.71, 0.11, 16, 48]} />
            <meshStandardMaterial map={borde} roughness={1} />
          </mesh>
          {/* pompón esponjoso */}
          <group position={[0.1, 0.9, -0.05]}>
            {BOLITAS.map(([x, y, z, r], i) => (
              <mesh key={i} position={[x, y, z]} castShadow>
                <sphereGeometry args={[r, 12, 10]} />
                <meshStandardMaterial color={i % 3 ? "#ffffff" : "#eef3ff"} roughness={1} />
              </mesh>
            ))}
          </group>
          </>}
          {/* orejas (canal.json → personaje_3d.orejas) */}
          {ARMADO_3D.orejas !== "ninguna" && !ARMADO_3D.gorro && [-1, 1].map((lado) => (
            <group key={lado} position={[lado * 0.45, 0.5, 0]} rotation={[0, 0, -lado * 0.35]}>
              {ARMADO_3D.orejas === "gato" && (
                <mesh castShadow position={[0, 0.12, 0]}>
                  <coneGeometry args={[0.2, 0.38, 24]} />
                  <meshPhysicalMaterial color={C.piel} roughness={0.55} />
                </mesh>
              )}
              {ARMADO_3D.orejas === "oso" && (
                <mesh castShadow position={[0, 0.06, 0]} scale={[1, 1, 0.6]}>
                  <sphereGeometry args={[0.2, 24, 16]} />
                  <meshPhysicalMaterial color={C.piel} roughness={0.55} />
                </mesh>
              )}
              {ARMADO_3D.orejas === "conejo" && (
                <mesh castShadow position={[0, 0.34, 0]} scale={[0.13, 0.42, 0.07]}>
                  <sphereGeometry args={[1, 24, 16]} />
                  <meshPhysicalMaterial color={C.piel} roughness={0.55} />
                </mesh>
              )}
            </group>
          ))}
          {/* casco de astronauta (opcional) */}
          {casco && (
            <>
              <mesh>
                <sphereGeometry args={[1.18, 48, 32]} />
                <meshPhysicalMaterial color="#cfe8ff" transparent opacity={0.14} roughness={0.05} clearcoat={1} depthWrite={false} />
              </mesh>
              <mesh position={[-0.42, 0.5, 0.88]} rotation={[0, -0.4, 0.5]} scale={[0.14, 0.32, 0.02]}>
                <sphereGeometry args={[1, 16, 12]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.55} />
              </mesh>
              <mesh position={[0, -0.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.72, 0.09, 12, 40]} />
                <meshStandardMaterial color="#d7dbe4" metalness={0.6} roughness={0.3} />
              </mesh>
            </>
          )}
        </group>
      </group>
      {/* sombra de contacto suave bajo los pies */}
      {sombra && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} scale={1 - Math.min(0.5, p.salto * 0.6)}>
        <circleGeometry args={[0.55, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.18} depthWrite={false} />
      </mesh>}
    </group>
  );
};

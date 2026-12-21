/**
 * Animales hechos con formas simples, en el mismo estilo "juguete" que el personaje.
 * Todos miden ~1 unidad de alto (o de largo), miran hacia +z y se animan con `t` (segundos).
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";

export type NombreAnimal =
  | "pez" | "pulpo" | "tortuga" | "ballena" | "medusa" | "perro" | "gato" | "pajaro" | "rana"
  | "abeja" | "tardigrado" | "pinguino" | "conejo" | "trex" | "sauropodo" | "mamut"
  | "koala" | "mono" | "elefante" | "leon" | "jirafa" | "oso" | "tiburon" | "delfin"
  | "serpiente" | "cocodrilo" | "buho" | "murcielago" | "caballo" | "cebra" | "vaca" | "gallina" | "hormiga" | "mariposa" | "arana" | "caracol" | "cangrejo" | "camello" | "canguro" | "panda" | "zorro" | "perezoso" | "ajolote" | "hipopotamo" | "foca" | "estrella";

export const ANIMALES: NombreAnimal[] = [
  "pez", "pulpo", "tortuga", "ballena", "medusa", "perro", "gato", "pajaro", "rana", "abeja", "tardigrado", "pinguino", "conejo", "trex", "sauropodo", "mamut",
  "koala", "mono", "elefante", "leon", "jirafa", "oso", "tiburon", "delfin",
  "serpiente", "cocodrilo", "buho", "murcielago", "caballo", "cebra", "vaca", "gallina", "hormiga", "mariposa", "arana", "caracol", "cangrejo", "camello", "canguro", "panda", "zorro", "perezoso", "ajolote", "hipopotamo", "foca", "estrella",
];

/** Dónde vive cada animal (para elegir la escena si la toma no lo dice). */
export const ACUATICOS: NombreAnimal[] = ["pez", "pulpo", "tortuga", "ballena", "medusa", "tiburon", "delfin", "cangrejo", "estrella"];

const M: React.FC<{ c: string; r?: number; e?: string; o?: number }> = ({ c, r = 0.6, e, o }) => (
  <meshStandardMaterial color={c} roughness={r} emissive={e ?? "#000000"} emissiveIntensity={e ? 0.4 : 0}
    transparent={o !== undefined} opacity={o ?? 1} depthWrite={o === undefined} />
);

/** Ojo brillante de dibujo animado. */
const Ojo: React.FC<{ p: [number, number, number]; r?: number; parpadeo?: number }> = ({ p, r = 0.07, parpadeo = 1 }) => (
  <group position={p} scale={[1, parpadeo, 1]}>
    <mesh><sphereGeometry args={[r, 16, 12]} /><meshStandardMaterial color="#ffffff" roughness={0.3} /></mesh>
    <mesh position={[0, 0, r * 0.65]}><sphereGeometry args={[r * 0.55, 14, 10]} /><meshPhysicalMaterial color="#15151c" roughness={0.1} clearcoat={1} /></mesh>
    <mesh position={[-r * 0.2, r * 0.25, r * 1.1]}><sphereGeometry args={[r * 0.17, 8, 6]} /><meshBasicMaterial color="#ffffff" /></mesh>
  </group>
);

const parp = (t: number, p = 3.3) => ((t % p) < 0.12 ? 0.15 : 1);

// ---------- acuáticos ----------

const Pez: React.FC<{ t: number; color?: string }> = ({ t, color = "#fb923c" }) => {
  const cola = Math.sin(t * 9) * 0.45;
  return (
    <group rotation={[0, Math.sin(t * 9) * 0.08, 0]}>
      <mesh scale={[0.32, 0.4, 0.55]} castShadow><sphereGeometry args={[1, 24, 18]} /><M c={color} r={0.35} /></mesh>
      {/* rayas */}
      {[-0.12, 0.08].map((z) => (
        <mesh key={z} position={[0, 0, z]} scale={[0.33, 0.405, 0.06]}><sphereGeometry args={[1, 20, 14]} /><M c="#ffffff" r={0.4} /></mesh>
      ))}
      <group position={[0, 0, -0.5]} rotation={[0, cola, 0]}>
        <mesh position={[0, 0, -0.18]} rotation={[Math.PI / 2, 0, 0]} scale={[0.12, 1, 1]}><coneGeometry args={[0.3, 0.38, 3]} /><M c={color} r={0.4} /></mesh>
      </group>
      <mesh position={[0, 0.38, -0.05]} rotation={[0.3, 0, 0]} scale={[0.06, 0.25, 0.3]}><sphereGeometry args={[1, 12, 10]} /><M c={color} /></mesh>
      {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.22, 0.1, 0.36]} r={0.085} parpadeo={parp(t)} />)}
    </group>
  );
};

const Pulpo: React.FC<{ t: number; color?: string }> = ({ t, color = "#f472b6" }) => (
  <group position={[0, 0.25, 0]}>
    <mesh position={[0, 0.45, -0.05]} scale={[0.42, 0.52, 0.42]} castShadow><sphereGeometry args={[1, 32, 24]} /><M c={color} r={0.45} /></mesh>
    {Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return (
        <group key={i} position={[Math.sin(a) * 0.25, 0.12, Math.cos(a) * 0.25]} rotation={[0, a, 0]}>
          {Array.from({ length: 6 }, (_, j) => {
            const ola = Math.sin(t * 3 + i + j * 0.7) * 0.06 * j;
            return (
              <mesh key={j} position={[ola, -j * 0.07, j * 0.08]} castShadow>
                <sphereGeometry args={[0.075 - j * 0.009, 12, 10]} /><M c={color} r={0.45} />
              </mesh>
            );
          })}
        </group>
      );
    })}
    {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.16, 0.32, 0.33]} r={0.09} parpadeo={parp(t)} />)}
    <mesh position={[0, 0.17, 0.37]} rotation={[0.3, 0, Math.PI]}><torusGeometry args={[0.05, 0.012, 8, 16, Math.PI]} /><M c="#7a1f4a" /></mesh>
  </group>
);

function texturaCaparazon() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#4d7c3a"; ctx.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) {
    const cx = x * 60 + (y % 2) * 30, cy = y * 55 + 20;
    ctx.fillStyle = "#6b9b4b"; ctx.strokeStyle = "#2f5a24"; ctx.lineWidth = 5;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) ctx.lineTo(cx + Math.cos((k / 6) * Math.PI * 2) * 24, cy + Math.sin((k / 6) * Math.PI * 2) * 22);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const Tortuga: React.FC<{ t: number }> = ({ t }) => {
  const tex = useMemo(() => texturaCaparazon(), []);
  const remo = Math.sin(t * 3) * 0.5;
  return (
    <group position={[0, 0.2, 0]}>
      <mesh scale={[0.55, 0.32, 0.65]} castShadow>
        <sphereGeometry args={[1, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial map={tex} roughness={0.6} />
      </mesh>
      <mesh scale={[0.56, 0.06, 0.66]}><sphereGeometry args={[1, 32, 10]} /><M c="#d9c27a" /></mesh>
      <group position={[0, 0.05, 0.68]} rotation={[-0.2 + Math.sin(t * 1.5) * 0.1, 0, 0]}>
        <mesh scale={[0.2, 0.17, 0.24]} castShadow><sphereGeometry args={[1, 20, 16]} /><M c="#8bbf5a" /></mesh>
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.1, 0.06, 0.14]} r={0.05} parpadeo={parp(t)} />)}
      </group>
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([lx, lz], i) => (
        <mesh key={i} position={[lx * 0.48, -0.02, lz * 0.42]} rotation={[0, lx * lz * (0.5 + remo * lz), 0]} scale={[0.26, 0.06, 0.14]} castShadow>
          <sphereGeometry args={[1, 14, 10]} /><M c="#8bbf5a" />
        </mesh>
      ))}
    </group>
  );
};

const Ballena: React.FC<{ t: number }> = ({ t }) => (
  <group rotation={[Math.sin(t * 1.2) * 0.05, 0, 0]}>
    <mesh scale={[0.55, 0.5, 1.1]} castShadow><sphereGeometry args={[1, 40, 28]} /><M c="#3b6fb6" r={0.4} /></mesh>
    <mesh position={[0, -0.18, 0.15]} scale={[0.45, 0.33, 0.95]}><sphereGeometry args={[1, 32, 20]} /><M c="#dbe7f7" r={0.5} /></mesh>
    <group position={[0, 0.05, -1.05]} rotation={[Math.sin(t * 2) * 0.35, 0, 0]}>
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 0.28, 0, -0.15]} rotation={[0, l * 0.5, 0]} scale={[0.35, 0.05, 0.18]}><sphereGeometry args={[1, 16, 10]} /><M c="#3b6fb6" /></mesh>
      ))}
    </group>
    {[-1, 1].map((l) => (
      <mesh key={l} position={[l * 0.5, -0.2, 0.25]} rotation={[0, 0, l * (0.6 + Math.sin(t * 2) * 0.2)]} scale={[0.3, 0.05, 0.15]}><sphereGeometry args={[1, 14, 10]} /><M c="#3b6fb6" /></mesh>
    ))}
    {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.42, 0.05, 0.62]} r={0.07} parpadeo={parp(t)} />)}
    {/* chorro */}
    {[0, 1, 2, 3, 4].map((i) => {
      const f = (t * 0.9 + i / 5) % 1;
      return (
        <mesh key={i} position={[Math.sin(i * 2) * f * 0.2, 0.5 + f * 0.7, 0.3]} scale={0.05 + f * 0.06}>
          <sphereGeometry args={[1, 10, 8]} /><M c="#e0f2fe" o={0.8 * (1 - f)} />
        </mesh>
      );
    })}
  </group>
);

const Medusa: React.FC<{ t: number }> = ({ t }) => {
  const pulso = 1 + Math.sin(t * 3) * 0.08;
  return (
    <group position={[0, 0.4 + Math.sin(t * 1.5) * 0.08, 0]}>
      <mesh scale={[0.45 * pulso, 0.38 / pulso, 0.45 * pulso]}>
        <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color="#c084fc" emissive="#a855f7" emissiveIntensity={0.5} transparent opacity={0.6} roughness={0.2} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <group key={i} position={[Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3]}>
            {Array.from({ length: 6 }, (_, j) => (
              <mesh key={j} position={[Math.sin(t * 2 + i + j * 0.5) * 0.03 * j, -0.08 - j * 0.1, 0]}>
                <sphereGeometry args={[0.022, 8, 6]} /><M c="#e9d5ff" e="#c084fc" o={0.85} />
              </mesh>
            ))}
          </group>
        );
      })}
      {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.13, 0.12, 0.38]} r={0.05} parpadeo={parp(t)} />)}
    </group>
  );
};

// ---------- terrestres ----------

const Perro: React.FC<{ t: number; color?: string; gato?: boolean }> = ({ t, color = "#c68a4e", gato }) => {
  const cola = Math.sin(t * (gato ? 2 : 12)) * (gato ? 0.25 : 0.6);
  return (
    <group>
      <mesh position={[0, 0.45, -0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.22, 0.45, 8, 16]} /><M c={color} /></mesh>
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([lx, lz], i) => (
        <mesh key={i} position={[lx * 0.13, 0.17, lz * 0.22 - 0.05]} castShadow><capsuleGeometry args={[0.065, 0.22, 6, 10]} /><M c={color} /></mesh>
      ))}
      <group position={[0, 0.78, 0.3]} rotation={[0, Math.sin(t * 1.3) * 0.2, Math.sin(t * 0.9) * 0.08]}>
        <mesh castShadow><sphereGeometry args={[0.26, 28, 20]} /><M c={color} /></mesh>
        <mesh position={[0, -0.07, 0.2]} scale={[1, 0.8, 1]}><sphereGeometry args={[gato ? 0.1 : 0.13, 18, 14]} /><M c={gato ? color : "#f3dfc4"} /></mesh>
        <mesh position={[0, -0.03, gato ? 0.29 : 0.32]}><sphereGeometry args={[0.04, 10, 8]} /><M c={gato ? "#f9a8b8" : "#1f1f26"} r={0.3} /></mesh>
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.1, 0.06, 0.19]} r={0.055} parpadeo={parp(t)} />)}
        {[-1, 1].map((l) => gato ? (
          <mesh key={l} position={[l * 0.15, 0.22, 0]} rotation={[0, 0, -l * 0.3]} castShadow><coneGeometry args={[0.09, 0.2, 4]} /><M c={color} /></mesh>
        ) : (
          <mesh key={l} position={[l * 0.24, 0.02, -0.02]} rotation={[0, 0, l * 0.25]} scale={[0.07, 0.2, 0.13]} castShadow><sphereGeometry args={[1, 14, 10]} /><M c="#8a5a35" /></mesh>
        ))}
        {gato && [-1, 1].map((l) => [0, 1].map((k) => (
          <mesh key={`${l}${k}`} position={[l * 0.17, -0.08 - k * 0.04, 0.24]} rotation={[0, 0, Math.PI / 2 + l * (0.1 - k * 0.2)]}>
            <cylinderGeometry args={[0.004, 0.004, 0.2, 4]} /><M c="#ffffff" />
          </mesh>
        )))}
      </group>
      <mesh position={[0, 0.6, -0.42]} rotation={[gato ? -0.3 : -0.8, 0, cola]} castShadow>
        <capsuleGeometry args={[0.04, gato ? 0.45 : 0.22, 6, 8]} /><M c={color} />
      </mesh>
    </group>
  );
};

const Pajaro: React.FC<{ t: number; color?: string }> = ({ t, color = "#38bdf8" }) => {
  const ala = Math.sin(t * 14) * 0.7;
  return (
    <group position={[0, 0.35 + Math.abs(Math.sin(t * 7)) * 0.04, 0]}>
      <mesh scale={[0.3, 0.32, 0.36]} castShadow><sphereGeometry args={[1, 24, 18]} /><M c={color} /></mesh>
      <mesh position={[0, -0.05, 0.12]} scale={[0.22, 0.24, 0.25]}><sphereGeometry args={[1, 20, 14]} /><M c="#fef3c7" /></mesh>
      <mesh position={[0, 0.3, 0.12]} castShadow><sphereGeometry args={[0.2, 20, 16]} /><M c={color} /></mesh>
      <mesh position={[0, 0.27, 0.34]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.05, 0.13, 10]} /><M c="#f59e0b" r={0.4} /></mesh>
      {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.09, 0.34, 0.27]} r={0.045} parpadeo={parp(t)} />)}
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 0.3, 0.05, 0]} rotation={[0, 0, l * ala]} scale={[0.25, 0.05, 0.18]} castShadow><sphereGeometry args={[1, 14, 10]} /><M c={color} /></mesh>
      ))}
      <mesh position={[0, 0.02, -0.38]} rotation={[0.6, 0, 0]} scale={[0.14, 0.03, 0.14]}><sphereGeometry args={[1, 12, 8]} /><M c={color} /></mesh>
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 0.08, -0.33, 0.02]}><cylinderGeometry args={[0.015, 0.015, 0.14, 6]} /><M c="#f59e0b" /></mesh>
      ))}
    </group>
  );
};

const Rana: React.FC<{ t: number }> = ({ t }) => {
  const salto = Math.max(0, Math.sin(t * 2.5)) ** 3 * 0.25;
  return (
    <group position={[0, salto, 0]}>
      <mesh position={[0, 0.22, 0]} scale={[0.4, 0.25, 0.36]} castShadow><sphereGeometry args={[1, 28, 20]} /><M c="#4ade80" r={0.35} /></mesh>
      <mesh position={[0, 0.17, 0.08]} scale={[0.3, 0.15, 0.3]}><sphereGeometry args={[1, 20, 14]} /><M c="#d9f99d" /></mesh>
      {[-1, 1].map((l) => (
        <group key={l}>
          <mesh position={[l * 0.18, 0.44, 0.15]}><sphereGeometry args={[0.1, 16, 12]} /><M c="#4ade80" r={0.35} /></mesh>
          <Ojo p={[l * 0.18, 0.46, 0.2]} r={0.075} parpadeo={parp(t)} />
          <mesh position={[l * 0.36, 0.06, -0.12]} scale={[0.14, 0.08, 0.24]} castShadow><sphereGeometry args={[1, 14, 10]} /><M c="#22c55e" /></mesh>
          <mesh position={[l * 0.2, 0.04, 0.28]} scale={[0.07, 0.05, 0.1]}><sphereGeometry args={[1, 10, 8]} /><M c="#22c55e" /></mesh>
        </group>
      ))}
      <mesh position={[0, 0.25, 0.34]} rotation={[0.2, 0, Math.PI]}><torusGeometry args={[0.13, 0.014, 8, 20, Math.PI]} /><M c="#14532d" /></mesh>
    </group>
  );
};

const Abeja: React.FC<{ t: number }> = ({ t }) => {
  const ala = Math.sin(t * 40) * 0.4;
  return (
    <group position={[0, 0.5 + Math.sin(t * 3) * 0.06, 0]} rotation={[0, Math.sin(t * 1.2) * 0.3, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.25, 1]} castShadow><sphereGeometry args={[0.25, 24, 18]} /><M c="#facc15" r={0.5} /></mesh>
      {[-0.08, 0.08].map((z) => (
        <mesh key={z} position={[0, 0, z - 0.04]} scale={[0.255, 0.255, 0.06]}><sphereGeometry args={[1, 20, 14]} /><M c="#1f1f26" /></mesh>
      ))}
      <mesh position={[0, 0.03, 0.32]}><sphereGeometry args={[0.15, 18, 14]} /><M c="#1f1f26" /></mesh>
      {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.07, 0.07, 0.42]} r={0.045} parpadeo={parp(t)} />)}
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 0.06, 0.2, 0.38]} rotation={[0.4, 0, -l * 0.3]}><cylinderGeometry args={[0.008, 0.008, 0.16, 5]} /><M c="#1f1f26" /></mesh>
      ))}
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 0.18, 0.24, -0.02]} rotation={[0, 0, l * (0.5 + ala)]} scale={[0.22, 0.02, 0.12]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.55} roughness={0.1} depthWrite={false} />
        </mesh>
      ))}
      <mesh position={[0, 0, -0.33]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[0.03, 0.08, 8]} /><M c="#1f1f26" /></mesh>
    </group>
  );
};

/** forma: 0 = activo, 1 = "barril" (se seca, encoge patas y cabeza, casi sin metabolismo). */
const Tardigrado: React.FC<{ t: number; forma?: number }> = ({ t, forma = 0 }) => {
  const f = Math.min(1, Math.max(0, forma));
  const vivo = 1 - f;
  const piel = f > 0.5 ? "#c4a57a" : "#d8c3a5";
  const largo = 1 - 0.5 * f;
  return (
    <group position={[0, 0.3 - 0.06 * f, 0]} rotation={[0, 0, f * 0.15]}>
      {[0.3, 0.1, -0.1, -0.3].map((z, i) => (
        <mesh key={z} position={[0, Math.sin(t * 2 + i) * 0.015 * vivo, z * largo]}
          scale={[(0.27 - Math.abs(i - 1.5) * 0.02) * (1 - 0.1 * f), 0.25 * (1 - 0.12 * f), 0.17 * (1 - 0.2 * f)]} castShadow>
          <sphereGeometry args={[1, 24, 18]} /><M c={piel} r={0.7 + 0.25 * f} />
        </mesh>
      ))}
      {/* arrugas del barril */}
      {f > 0.05 && [-0.12, -0.04, 0.04, 0.12].map((z, i) => (
        <mesh key={i} position={[0, 0, z]} scale={[1, 0.95, 1]}>
          <torusGeometry args={[0.24, 0.012 * f, 8, 30]} /><M c="#a8875e" />
        </mesh>
      ))}
      <group position={[0, 0.02, 0.42 * largo - 0.08 * f]} scale={1 - 0.45 * f}>
        <mesh scale={[0.2, 0.19, 0.14]}><sphereGeometry args={[1, 20, 16]} /><M c={piel} r={0.7} /></mesh>
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.08, 0.06, 0.11]} r={0.035} parpadeo={f > 0.6 ? 0.12 : parp(t)} />)}
        <mesh position={[0, -0.06, 0.13]}><torusGeometry args={[0.03, 0.012, 8, 16]} /><M c="#8a6a50" /></mesh>
      </group>
      {vivo > 0.02 && [0.25, 0.05, -0.15, -0.33].map((z, i) => [-1, 1].map((l) => (
        <mesh key={`${i}${l}`} position={[l * 0.2 * (1 - 0.3 * f), -0.2 + 0.08 * f, z * largo]}
          rotation={[Math.sin(t * 4 + i * 1.3 + l) * 0.4 * vivo, 0, l * 0.3]} scale={vivo} castShadow>
          <capsuleGeometry args={[0.055, 0.08, 6, 10]} /><M c="#cbb291" r={0.7} />
        </mesh>
      )))}
    </group>
  );
};

// ---------- prehistoria ----------

const TRex: React.FC<{ t: number }> = ({ t }) => {
  const paso = Math.sin(t * 4);
  const boca = 0.15 + Math.max(0, Math.sin(t * 1.3)) ** 6 * 0.5;
  const verde = "#5e9e45", panza = "#c9d98a";
  return (
    <group position={[0, Math.abs(paso) * 0.02, 0]}>
      <mesh position={[0, 0.62, 0]} rotation={[-0.25, 0, 0]} scale={[0.26, 0.28, 0.42]} castShadow><sphereGeometry args={[1, 28, 20]} /><M c={verde} /></mesh>
      <mesh position={[0, 0.56, 0.08]} rotation={[-0.25, 0, 0]} scale={[0.2, 0.22, 0.34]}><sphereGeometry args={[1, 24, 18]} /><M c={panza} /></mesh>
      {/* cola */}
      <mesh position={[0, 0.55, -0.62]} rotation={[-Math.PI / 2 - 0.15, Math.sin(t * 2) * 0.15, 0]} castShadow><coneGeometry args={[0.17, 0.7, 16]} /><M c={verde} /></mesh>
      {/* cuello y cabeza */}
      <mesh position={[0, 0.88, 0.3]} rotation={[0.6, 0, 0]} castShadow><capsuleGeometry args={[0.13, 0.18, 8, 14]} /><M c={verde} /></mesh>
      <group position={[0, 1.02, 0.42]} rotation={[0.1 + Math.sin(t * 1.3) * 0.08, 0, 0]}>
        <mesh scale={[0.19, 0.17, 0.3]} position={[0, 0.02, 0.06]} castShadow><sphereGeometry args={[1, 24, 18]} /><M c={verde} /></mesh>
        <group position={[0, -0.09, 0.0]} rotation={[boca, 0, 0]}>
          <mesh position={[0, -0.02, 0.16]} scale={[0.15, 0.06, 0.22]}><sphereGeometry args={[1, 18, 12]} /><M c={panza} /></mesh>
        </group>
        {[-1, 1].map((l) => (
          <group key={l}>
            <Ojo p={[l * 0.12, 0.09, 0.12]} r={0.05} parpadeo={parp(t, 3.7)} />
            {[0.18, 0.24, 0.3].map((z) => (
              <mesh key={z} position={[l * 0.1, -0.06, z]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.012, 0.04, 6]} /><M c="#ffffff" /></mesh>
            ))}
          </group>
        ))}
      </group>
      {/* bracitos */}
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 0.17, 0.66, 0.3]} rotation={[0.9 + Math.sin(t * 6 + l) * 0.3, 0, l * 0.2]} castShadow>
          <capsuleGeometry args={[0.03, 0.1, 6, 8]} /><M c={verde} />
        </mesh>
      ))}
      {/* patas */}
      {[-1, 1].map((l) => (
        <group key={l} position={[l * 0.17, 0.48, -0.05]} rotation={[paso * l * 0.35, 0, 0]}>
          <mesh position={[0, -0.12, 0]} scale={[0.12, 0.2, 0.16]} castShadow><sphereGeometry args={[1, 16, 12]} /><M c={verde} /></mesh>
          <mesh position={[0, -0.32, 0.02]} castShadow><capsuleGeometry args={[0.06, 0.18, 6, 10]} /><M c={verde} /></mesh>
          <mesh position={[0, -0.46, 0.07]} scale={[0.08, 0.03, 0.13]} castShadow><sphereGeometry args={[1, 12, 8]} /><M c="#3f7a32" /></mesh>
        </group>
      ))}
      {/* placas en la espalda */}
      {[-0.25, -0.05, 0.15].map((z, i) => (
        <mesh key={i} position={[0, 0.9 - i * 0.0 + (i === 1 ? 0.02 : 0), z]} rotation={[0, 0, 0]} scale={[0.02, 0.07, 0.07]}><sphereGeometry args={[1, 8, 6]} /><M c="#f59e0b" /></mesh>
      ))}
    </group>
  );
};

const Sauropodo: React.FC<{ t: number }> = ({ t }) => {
  const c = "#7f9fd1", panza = "#c7d6f0";
  const paso = Math.sin(t * 2.5);
  const cuello = Array.from({ length: 9 }, (_, i) => {
    const f = i / 8;
    return [0, 0.75 + f * 0.75 + Math.sin(t * 1.2) * 0.04 * f, 0.4 + Math.sin(f * 1.4) * 0.35] as [number, number, number];
  });
  return (
    <group>
      <mesh position={[0, 0.62, 0]} scale={[0.32, 0.3, 0.5]} castShadow><sphereGeometry args={[1, 28, 20]} /><M c={c} /></mesh>
      <mesh position={[0, 0.5, 0.02]} scale={[0.27, 0.22, 0.42]}><sphereGeometry args={[1, 24, 18]} /><M c={panza} /></mesh>
      {cuello.map((p, i) => <mesh key={i} position={p} castShadow><sphereGeometry args={[0.13 - i * 0.008, 16, 12]} /><M c={c} /></mesh>)}
      <group position={[0, 1.55 + Math.sin(t * 1.2) * 0.04, 0.85]}>
        <mesh scale={[0.11, 0.09, 0.16]} castShadow><sphereGeometry args={[1, 18, 14]} /><M c={c} /></mesh>
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.07, 0.04, 0.07]} r={0.03} parpadeo={parp(t, 4.1)} />)}
        <mesh position={[0, -0.03, 0.13]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.03, 0.006, 6, 12, Math.PI]} /><M c="#334155" /></mesh>
      </group>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[Math.sin(t * 1.5 + i * 0.5) * 0.02 * i, 0.6 - i * 0.05, -0.5 - i * 0.1]} castShadow>
          <sphereGeometry args={[0.13 - i * 0.014, 14, 10]} /><M c={c} />
        </mesh>
      ))}
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([l, z], i) => (
        <mesh key={i} position={[l * 0.2, 0.22, z * 0.28]} rotation={[paso * (i % 3 === 0 ? 1 : -1) * 0.2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.095, 0.46, 14]} /><M c={c} />
        </mesh>
      ))}
    </group>
  );
};

const Mamut: React.FC<{ t: number }> = ({ t }) => {
  const pelo = "#7a4a2a", oscuro = "#5b3520";
  const bolas = useMemo(() => {
    const r = (() => { let a = 99; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
    return Array.from({ length: 40 }, () => [r(), r(), r()]);
  }, []);
  const paso = Math.sin(t * 2.6);
  return (
    <group>
      <mesh position={[0, 0.72, -0.05]} scale={[0.38, 0.36, 0.48]} castShadow><sphereGeometry args={[1, 28, 20]} /><M c={pelo} r={0.95} /></mesh>
      {bolas.map(([a, b, c2], i) => {
        const th = a * Math.PI * 2, ph = b * Math.PI * 0.8 + 0.2;
        return (
          <mesh key={i} position={[Math.sin(ph) * Math.cos(th) * 0.37, 0.72 + Math.cos(ph) * 0.34, -0.05 + Math.sin(ph) * Math.sin(th) * 0.46]} scale={0.07 + c2 * 0.05}>
            <sphereGeometry args={[1, 8, 6]} /><M c={c2 > 0.5 ? pelo : oscuro} r={1} />
          </mesh>
        );
      })}
      <group position={[0, 0.95, 0.42]}>
        <mesh scale={[0.25, 0.27, 0.22]} castShadow><sphereGeometry args={[1, 24, 18]} /><M c={pelo} r={0.95} /></mesh>
        <mesh position={[0, 0.2, -0.04]} scale={[0.16, 0.14, 0.15]}><sphereGeometry args={[1, 18, 14]} /><M c={oscuro} r={1} /></mesh>
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.12, 0.05, 0.17]} r={0.035} parpadeo={parp(t, 3.9)} />)}
        {[-1, 1].map((l) => (
          <mesh key={l} position={[l * 0.24, 0.0, -0.05]} rotation={[0, l * 0.4, 0]} scale={[0.04, 0.12, 0.1]}><sphereGeometry args={[1, 12, 10]} /><M c={oscuro} /></mesh>
        ))}
        {/* colmillos curvos */}
        {[-1, 1].map((l) => (
          <mesh key={l} position={[l * 0.12, -0.2, 0.2]} rotation={[0, l * 0.3, l > 0 ? Math.PI : 0]}>
            <torusGeometry args={[0.18, 0.025, 8, 20, Math.PI * 0.9]} /><M c="#f5ecd7" r={0.4} />
          </mesh>
        ))}
        {/* trompa */}
        {Array.from({ length: 8 }, (_, i) => {
          const f = i / 7, sw = Math.sin(t * 1.8) * 0.25 * f;
          return (
            <mesh key={i} position={[sw * 0.6, -0.1 - f * 0.48, 0.17 + Math.sin(f * 2.5) * 0.08 + f * f * 0.12]}>
              <sphereGeometry args={[0.075 - i * 0.004, 12, 10]} /><M c={oscuro} r={0.9} />
            </mesh>
          );
        })}
      </group>
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([l, z], i) => (
        <mesh key={i} position={[l * 0.22, 0.23, z * 0.24 - 0.05]} rotation={[paso * (i % 3 === 0 ? 1 : -1) * 0.18, 0, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.11, 0.46, 14]} /><M c={oscuro} r={0.95} />
        </mesh>
      ))}
    </group>
  );
};

const Pinguino: React.FC<{ t: number }> = ({ t }) => {
  const bamboleo = Math.sin(t * 5) * 0.12;
  return (
    <group rotation={[0, 0, bamboleo]}>
      <mesh position={[0, 0.45, 0]} scale={[0.33, 0.45, 0.3]} castShadow><sphereGeometry args={[1, 28, 20]} /><M c="#1f2937" r={0.4} /></mesh>
      <mesh position={[0, 0.42, 0.1]} scale={[0.25, 0.37, 0.22]}><sphereGeometry args={[1, 24, 18]} /><M c="#ffffff" r={0.5} /></mesh>
      <mesh position={[0, 0.92, 0.02]} castShadow><sphereGeometry args={[0.22, 24, 18]} /><M c="#1f2937" r={0.4} /></mesh>
      <mesh position={[0, 0.88, 0.12]} scale={[0.15, 0.13, 0.12]}><sphereGeometry args={[1, 16, 12]} /><M c="#ffffff" /></mesh>
      <mesh position={[0, 0.86, 0.26]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.045, 0.12, 10]} /><M c="#f59e0b" /></mesh>
      {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.08, 0.95, 0.18]} r={0.045} parpadeo={parp(t)} />)}
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 0.33, 0.5, 0]} rotation={[0, 0, l * (0.25 + Math.abs(Math.sin(t * 5)) * 0.3)]} scale={[0.06, 0.26, 0.12]} castShadow>
          <sphereGeometry args={[1, 12, 10]} /><M c="#1f2937" />
        </mesh>
      ))}
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 0.12, 0.03, 0.1]} scale={[0.09, 0.03, 0.13]}><sphereGeometry args={[1, 10, 8]} /><M c="#f59e0b" /></mesh>
      ))}
    </group>
  );
};

const Conejo: React.FC<{ t: number }> = ({ t }) => {
  const salto = Math.max(0, Math.sin(t * 3.2)) ** 2 * 0.18;
  return (
    <group position={[0, salto, 0]}>
      <mesh position={[0, 0.32, -0.05]} scale={[0.3, 0.3, 0.36]} castShadow><sphereGeometry args={[1, 24, 18]} /><M c="#f5f0e8" /></mesh>
      <mesh position={[0, 0.66, 0.15]} castShadow><sphereGeometry args={[0.22, 24, 18]} /><M c="#f5f0e8" /></mesh>
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 0.09, 1.0, 0.1]} rotation={[0, 0, l * (0.15 + Math.sin(t * 2 + l) * 0.08)]} scale={[0.06, 0.24, 0.035]} castShadow>
          <sphereGeometry args={[1, 14, 10]} /><M c="#f5f0e8" />
        </mesh>
      ))}
      {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.09, 0.71, 0.32]} r={0.045} parpadeo={parp(t)} />)}
      <mesh position={[0, 0.63, 0.37]}><sphereGeometry args={[0.03, 10, 8]} /><M c="#f9a8b8" /></mesh>
      <mesh position={[0, 0.3, -0.4]}><sphereGeometry args={[0.09, 12, 10]} /><M c="#ffffff" r={1} /></mesh>
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 0.15, 0.05, 0.05]} scale={[0.08, 0.05, 0.16]}><sphereGeometry args={[1, 12, 8]} /><M c="#f5f0e8" /></mesh>
      ))}
    </group>
  );
};

// ---------- más animales (koala, mono, elefante, león, jirafa, oso, tiburón, delfín) ----------

const Esf: React.FC<{ p: [number, number, number]; s: [number, number, number] | number; c: string; r?: number; rot?: [number, number, number] }> = ({ p, s, c, r, rot }) => (
  <mesh position={p} scale={s} rotation={rot} castShadow><sphereGeometry args={[1, 22, 16]} /><M c={c} r={r} /></mesh>
);

/** Koala sentado: cuerpo gris, orejas grandes peludas y nariz negra grande. */
const Koala: React.FC<{ t: number }> = ({ t }) => {
  const g = "#9aa3ad", claro = "#e8e4df";
  return (
    <group rotation={[0, 0, Math.sin(t * 1.2) * 0.05]}>
      <Esf p={[0, 0.36, 0]} s={[0.32, 0.36, 0.28]} c={g} r={0.95} />
      <Esf p={[0, 0.34, 0.14]} s={[0.2, 0.25, 0.15]} c={claro} r={0.95} />
      <group position={[0, 0.82, 0.04]} rotation={[0, Math.sin(t * 0.9) * 0.2, 0]}>
        <Esf p={[0, 0, 0]} s={[0.27, 0.24, 0.24]} c={g} r={0.95} />
        {[-1, 1].map((l) => (
          <group key={l} position={[l * 0.26, 0.12, -0.02]}>
            <Esf p={[0, 0, 0]} s={[0.15, 0.15, 0.07]} c={g} r={1} />
            <Esf p={[0, 0, 0.03]} s={[0.1, 0.1, 0.05]} c={claro} r={1} />
          </group>
        ))}
        <Esf p={[0, -0.04, 0.22]} s={[0.075, 0.1, 0.06]} c="#2a2a30" r={0.3} />
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.12, 0.06, 0.19]} r={0.04} parpadeo={parp(t, 3.6)} />)}
      </group>
      {[-1, 1].map((l) => <Esf key={l} p={[l * 0.24, 0.5, 0.16]} s={[0.07, 0.17, 0.07]} c={g} rot={[0.6, 0, l * 0.5]} />)}
      {[-1, 1].map((l) => <Esf key={l} p={[l * 0.16, 0.06, 0.16]} s={[0.09, 0.07, 0.13]} c={g} />)}
    </group>
  );
};

/** Mono: café con cara clara, orejas redondas y cola enroscada. */
const Mono: React.FC<{ t: number }> = ({ t }) => {
  const c = "#8b5a2b", cara = "#f1d2a8";
  return (
    <group position={[0, Math.abs(Math.sin(t * 3)) * 0.05, 0]}>
      <Esf p={[0, 0.4, 0]} s={[0.24, 0.3, 0.22]} c={c} />
      <Esf p={[0, 0.38, 0.12]} s={[0.15, 0.2, 0.12]} c={cara} />
      <group position={[0, 0.82, 0.02]} rotation={[0, 0, Math.sin(t * 1.5) * 0.15]}>
        <Esf p={[0, 0, 0]} s={0.22} c={c} />
        <Esf p={[0, -0.03, 0.12]} s={[0.17, 0.15, 0.12]} c={cara} />
        {[-1, 1].map((l) => <Esf key={l} p={[l * 0.22, 0.02, 0]} s={[0.08, 0.09, 0.04]} c={cara} />)}
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.07, 0.04, 0.2]} r={0.04} parpadeo={parp(t, 2.9)} />)}
        <mesh position={[0, -0.09, 0.23]} rotation={[0.2, 0, Math.PI]}><torusGeometry args={[0.06, 0.012, 8, 16, Math.PI]} /><M c="#5b3a1e" /></mesh>
      </group>
      {[-1, 1].map((l) => <Esf key={l} p={[l * 0.26, 0.42 + (l > 0 ? Math.sin(t * 4) * 0.08 : 0), 0.04]} s={[0.06, 0.24, 0.06]} c={c} rot={[0, 0, l * 0.5]} />)}
      {[-1, 1].map((l) => <Esf key={l} p={[l * 0.13, 0.1, 0.06]} s={[0.07, 0.13, 0.07]} c={c} />)}
      <mesh position={[0, 0.45, -0.3]} rotation={[0, Math.PI / 2, Math.sin(t * 2) * 0.2]}><torusGeometry args={[0.16, 0.03, 8, 20, Math.PI * 1.4]} /><M c={c} /></mesh>
    </group>
  );
};

/** Elefante: gris, orejas grandes que se abanican y trompa que se mueve. */
const Elefante: React.FC<{ t: number }> = ({ t }) => {
  const c = "#8e97a3";
  const oreja = Math.sin(t * 2.2) * 0.25;
  return (
    <group>
      <Esf p={[0, 0.55, -0.05]} s={[0.36, 0.32, 0.46]} c={c} />
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([lx, lz], i) => (
        <mesh key={i} position={[lx * 0.2, 0.17, lz * 0.26 - 0.05]} castShadow><cylinderGeometry args={[0.09, 0.1, 0.36, 12]} /><M c={c} /></mesh>
      ))}
      <group position={[0, 0.75, 0.42]}>
        <Esf p={[0, 0, 0]} s={[0.24, 0.24, 0.22]} c={c} />
        {[-1, 1].map((l) => (
          <group key={l} position={[l * 0.2, 0, -0.06]} rotation={[0, l * (0.5 + oreja), 0]}>
            <Esf p={[l * 0.16, -0.02, 0]} s={[0.2, 0.24, 0.03]} c="#a3abb5" />
          </group>
        ))}
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.1, 0.06, 0.18]} r={0.035} parpadeo={parp(t, 4.1)} />)}
        {[0, 1, 2, 3, 4].map((i) => {
          const a = 0.35 * i + Math.sin(t * 1.8) * 0.12 * i;
          return <Esf key={i} p={[0, -0.08 - i * 0.09, 0.2 + Math.sin(a) * 0.06 * i]} s={0.07 - i * 0.007} c={c} />;
        })}
        {[-1, 1].map((l) => (
          <mesh key={l} position={[l * 0.1, -0.13, 0.2]} rotation={[0.9, 0, 0]}><coneGeometry args={[0.025, 0.16, 8]} /><M c="#f5ecd7" r={0.4} /></mesh>
        ))}
      </group>
      <mesh position={[0, 0.6, -0.52]} rotation={[-0.5 + Math.sin(t * 3) * 0.2, 0, 0]}><cylinderGeometry args={[0.015, 0.015, 0.25, 6]} /><M c={c} /></mesh>
    </group>
  );
};

/** León: cuerpo amarillo y melena naranja alrededor de la cara. */
const Leon: React.FC<{ t: number }> = ({ t }) => {
  const c = "#e9b35a", melena = "#b8641f";
  return (
    <group>
      <mesh position={[0, 0.45, -0.08]} rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.2, 0.42, 8, 16]} /><M c={c} /></mesh>
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([lx, lz], i) => (
        <mesh key={i} position={[lx * 0.12, 0.16, lz * 0.22 - 0.08]} castShadow><capsuleGeometry args={[0.06, 0.2, 6, 10]} /><M c={c} /></mesh>
      ))}
      <group position={[0, 0.72, 0.3]} rotation={[0, Math.sin(t * 1.1) * 0.2, 0]}>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <Esf key={i} p={[Math.cos(a) * 0.22, Math.sin(a) * 0.22, -0.06]} s={0.11} c={melena} r={0.95} />;
        })}
        <Esf p={[0, 0, 0]} s={0.2} c={c} />
        <Esf p={[0, -0.06, 0.15]} s={[0.1, 0.08, 0.08]} c="#f7dfb0" />
        <Esf p={[0, -0.02, 0.21]} s={[0.04, 0.03, 0.03]} c="#5b3520" />
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.08, 0.05, 0.16]} r={0.04} parpadeo={parp(t, 3.4)} />)}
      </group>
      <mesh position={[0, 0.5, -0.45]} rotation={[-0.6, 0, Math.sin(t * 2.5) * 0.4]}><capsuleGeometry args={[0.025, 0.32, 6, 8]} /><M c={c} /></mesh>
      <Esf p={[Math.sin(t * 2.5) * 0.12, 0.66, -0.6]} s={0.05} c={melena} />
    </group>
  );
};

/** Jirafa: cuello largo, manchas cafés y cachitos. */
const Jirafa: React.FC<{ t: number }> = ({ t }) => {
  const c = "#f2c45a", mancha = "#a2622a";
  const manchas = useMemo(() => {
    let a = 7; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    return Array.from({ length: 14 }, () => [r() * Math.PI * 2, r(), r()]);
  }, []);
  return (
    <group scale={0.85}>
      <Esf p={[0, 0.7, -0.05]} s={[0.24, 0.22, 0.36]} c={c} />
      {manchas.map(([a, b], i) => (
        <Esf key={i} p={[Math.cos(a) * 0.23, 0.7 + Math.sin(a) * 0.2, -0.3 + b * 0.5]} s={[0.05, 0.05, 0.05]} c={mancha} />
      ))}
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([lx, lz], i) => (
        <mesh key={i} position={[lx * 0.13, 0.3, lz * 0.22 - 0.05]} castShadow><cylinderGeometry args={[0.04, 0.045, 0.6, 8]} /><M c={c} /></mesh>
      ))}
      <group position={[0, 0.85, 0.22]} rotation={[0.25 + Math.sin(t * 0.9) * 0.05, 0, Math.sin(t * 0.7) * 0.05]}>
        <mesh position={[0, 0.4, 0]} castShadow><cylinderGeometry args={[0.07, 0.1, 0.85, 12]} /><M c={c} /></mesh>
        {[0.15, 0.35, 0.55].map((y) => <Esf key={y} p={[0, y, 0.08]} s={0.04} c={mancha} />)}
        <group position={[0, 0.88, 0.06]}>
          <Esf p={[0, 0, 0.04]} s={[0.11, 0.1, 0.17]} c={c} />
          {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.08, 0.04, 0.08]} r={0.03} parpadeo={parp(t, 3.7)} />)}
          {[-1, 1].map((l) => (
            <group key={l}>
              <mesh position={[l * 0.04, 0.13, -0.02]}><cylinderGeometry args={[0.012, 0.012, 0.1, 6]} /><M c={mancha} /></mesh>
              <Esf p={[l * 0.04, 0.19, -0.02]} s={0.022} c={mancha} />
              <Esf p={[l * 0.12, 0.06, -0.04]} s={[0.05, 0.025, 0.03]} c={c} />
            </group>
          ))}
        </group>
      </group>
    </group>
  );
};

/** Oso café sentado. */
const Oso: React.FC<{ t: number }> = ({ t }) => {
  const c = "#7a4a26", claro = "#c8996a";
  return (
    <group rotation={[0, 0, Math.sin(t * 1.3) * 0.05]}>
      <Esf p={[0, 0.38, 0]} s={[0.34, 0.38, 0.3]} c={c} r={0.9} />
      <Esf p={[0, 0.36, 0.16]} s={[0.22, 0.26, 0.15]} c={claro} r={0.9} />
      <group position={[0, 0.86, 0.03]}>
        <Esf p={[0, 0, 0]} s={[0.24, 0.22, 0.22]} c={c} r={0.9} />
        {[-1, 1].map((l) => <Esf key={l} p={[l * 0.17, 0.17, -0.02]} s={0.07} c={c} />)}
        <Esf p={[0, -0.05, 0.18]} s={[0.1, 0.08, 0.08]} c={claro} />
        <Esf p={[0, -0.02, 0.25]} s={[0.04, 0.03, 0.03]} c="#1f1f26" r={0.3} />
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.09, 0.05, 0.18]} r={0.035} parpadeo={parp(t, 3.2)} />)}
      </group>
      {[-1, 1].map((l) => <Esf key={l} p={[l * 0.28, 0.48, 0.12]} s={[0.08, 0.17, 0.08]} c={c} rot={[0.5, 0, l * 0.4]} />)}
      {[-1, 1].map((l) => <Esf key={l} p={[l * 0.17, 0.07, 0.17]} s={[0.1, 0.08, 0.14]} c={c} />)}
    </group>
  );
};

/** Tiburón: gris con panza blanca, aleta dorsal y dientes. */
const Tiburon: React.FC<{ t: number }> = ({ t }) => {
  const c = "#7b8a99";
  const cola = Math.sin(t * 6) * 0.4;
  return (
    <group rotation={[0, Math.sin(t * 6) * 0.06, 0]}>
      <Esf p={[0, 0, 0]} s={[0.24, 0.24, 0.62]} c={c} r={0.4} />
      <Esf p={[0, -0.08, 0.05]} s={[0.19, 0.15, 0.52]} c="#f1f5f9" r={0.5} />
      <mesh position={[0, 0.28, -0.02]} rotation={[-0.4, 0, 0]} scale={[0.25, 1, 1]}><coneGeometry args={[0.16, 0.3, 3]} /><M c={c} r={0.4} /></mesh>
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 0.24, -0.1, 0.12]} rotation={[0.5, 0, l * 1.1]} scale={[0.25, 1, 1]}><coneGeometry args={[0.1, 0.26, 3]} /><M c={c} /></mesh>
      ))}
      <group position={[0, 0, -0.58]} rotation={[0, cola, 0]}>
        <mesh position={[0, 0.1, -0.1]} rotation={[-0.7, 0, 0]} scale={[0.2, 1, 1]}><coneGeometry args={[0.1, 0.32, 3]} /><M c={c} /></mesh>
        <mesh position={[0, -0.06, -0.08]} rotation={[-2.3, 0, 0]} scale={[0.2, 1, 1]}><coneGeometry args={[0.08, 0.22, 3]} /><M c={c} /></mesh>
      </group>
      {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.16, 0.08, 0.42]} r={0.045} parpadeo={parp(t, 4)} />)}
      <mesh position={[0, -0.1, 0.5]} rotation={[0.3, 0, Math.PI]}><torusGeometry args={[0.1, 0.018, 8, 18, Math.PI]} /><M c="#7f1d1d" /></mesh>
      {[-0.06, -0.02, 0.02, 0.06].map((x) => (
        <mesh key={x} position={[x, -0.07, 0.55]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.012, 0.035, 4]} /><M c="#ffffff" /></mesh>
      ))}
    </group>
  );
};

/** Delfín: celeste grisáceo, hocico largo, salta en arco. */
const Delfin: React.FC<{ t: number }> = ({ t }) => {
  const c = "#6b9bc3";
  return (
    <group position={[0, Math.sin(t * 2.2) * 0.12, 0]} rotation={[Math.sin(t * 2.2 + 1.2) * 0.25, 0, 0]}>
      <Esf p={[0, 0, 0]} s={[0.2, 0.22, 0.58]} c={c} r={0.3} />
      <Esf p={[0, -0.08, 0.06]} s={[0.15, 0.13, 0.48]} c="#e6eef5" r={0.4} />
      <mesh position={[0, -0.03, 0.62]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.07, 0.16, 12]} /><M c={c} r={0.3} /></mesh>
      <mesh position={[0, 0.24, -0.06]} rotation={[-0.6, 0, 0]} scale={[0.22, 1, 1]}><coneGeometry args={[0.12, 0.24, 3]} /><M c={c} /></mesh>
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 0.2, -0.1, 0.16]} rotation={[0.6, 0, l * 1.2]} scale={[0.22, 1, 1]}><coneGeometry args={[0.08, 0.2, 3]} /><M c={c} /></mesh>
      ))}
      <group position={[0, 0, -0.56]} rotation={[Math.sin(t * 5) * 0.3, 0, 0]}>
        <Esf p={[0, 0, -0.08]} s={[0.24, 0.03, 0.09]} c={c} />
      </group>
      {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.15, 0.06, 0.38]} r={0.04} parpadeo={parp(t, 3.5)} />)}
      <mesh position={[0, -0.06, 0.55]} rotation={[0.2, 0, Math.PI]}><torusGeometry args={[0.07, 0.01, 8, 16, Math.PI]} /><M c="#334155" /></mesh>
    </group>
  );
};

// ---------- tanda 3: más animales ----------

const Patas4: React.FC<{ c: string; ancho: number; largo: number; alto: number; grosor?: number; t?: number; paso?: number }> = (
  { c, ancho, largo, alto, grosor = 0.05, t = 0, paso = 0 }) => (
  <>
    {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([lx, lz], i) => (
      <mesh key={i} position={[lx * ancho, alto / 2, lz * largo]} rotation={[Math.sin(t * paso + i * Math.PI) * 0.25 * (paso ? 1 : 0), 0, 0]} castShadow>
        <capsuleGeometry args={[grosor, Math.max(0.01, alto - grosor * 2), 6, 10]} /><M c={c} />
      </mesh>
    ))}
  </>
);

/** Serpiente: cuerpo de bolitas que ondula, lengua bífida. */
const Serpiente: React.FC<{ t: number }> = ({ t }) => {
  const c = "#4caf50", panza = "#c5e1a5";
  const n = 16;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const k = i / (n - 1);
        const x = Math.sin(t * 3 - i * 0.6) * 0.18 * (0.3 + k);
        return <Esf key={i} p={[x, 0.07, 0.45 - i * 0.065]} s={0.085 - k * 0.04} c={i % 3 === 0 ? "#2e7d32" : c} />;
      })}
      <group position={[Math.sin(t * 3) * 0.05, 0.16 + Math.sin(t * 1.5) * 0.03, 0.52]}>
        <Esf p={[0, 0, 0]} s={[0.12, 0.09, 0.14]} c={c} />
        <Esf p={[0, -0.04, 0.03]} s={[0.1, 0.05, 0.11]} c={panza} />
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.07, 0.05, 0.08]} r={0.035} parpadeo={parp(t, 4.2)} />)}
        {Math.sin(t * 6) > 0.3 && [-1, 1].map((l) => (
          <mesh key={l} position={[l * 0.015, -0.03, 0.2]} rotation={[Math.PI / 2, 0, l * 0.3]}><cylinderGeometry args={[0.006, 0.006, 0.09, 4]} /><M c="#e11d48" /></mesh>
        ))}
      </group>
    </group>
  );
};

/** Cocodrilo: largo y bajo, hocico largo, escamas en el lomo. */
const Cocodrilo: React.FC<{ t: number }> = ({ t }) => {
  const c = "#4d7c3a", claro = "#a3b86c";
  const boca = Math.max(0, Math.sin(t * 1.4)) * 0.35;
  return (
    <group scale={0.9}>
      <Esf p={[0, 0.18, 0]} s={[0.22, 0.13, 0.42]} c={c} />
      <Esf p={[0, 0.13, 0.02]} s={[0.19, 0.08, 0.38]} c={claro} />
      {[-0.25, -0.1, 0.05, 0.2].map((z) => <Esf key={z} p={[0, 0.3, z]} s={[0.05, 0.035, 0.05]} c="#36592a" />)}
      <group position={[0, 0.2, 0.4]}>
        <Esf p={[0, 0.02, 0.05]} s={[0.16, 0.09, 0.14]} c={c} />
        <group rotation={[-boca, 0, 0]}><Esf p={[0, 0.02, 0.22]} s={[0.1, 0.05, 0.2]} c={c} /></group>
        <Esf p={[0, -0.05, 0.22]} s={[0.09, 0.035, 0.19]} c={claro} />
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.08, 0.1, 0.06]} r={0.04} parpadeo={parp(t, 3.8)} />)}
      </group>
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([lx, lz], i) => <Esf key={i} p={[lx * 0.22, 0.06, lz * 0.22]} s={[0.07, 0.06, 0.09]} c={c} />)}
      {[0, 1, 2, 3].map((i) => <Esf key={i} p={[Math.sin(t * 2 + i) * 0.04 * i, 0.15, -0.45 - i * 0.12]} s={[0.12 - i * 0.025, 0.08 - i * 0.015, 0.1]} c={c} />)}
    </group>
  );
};

/** Búho: ojos enormes, mechones de "orejas", pico chico. */
const Buho: React.FC<{ t: number }> = ({ t }) => {
  const c = "#8d6e4f", claro = "#d7c2a3";
  return (
    <group rotation={[0, Math.sin(t * 0.7) * 0.4, 0]}>
      <Esf p={[0, 0.42, 0]} s={[0.3, 0.38, 0.27]} c={c} />
      <Esf p={[0, 0.36, 0.12]} s={[0.21, 0.27, 0.16]} c={claro} />
      {[-1, 1].map((l) => (
        <group key={l}>
          <Esf p={[l * 0.12, 0.6, 0.2]} s={[0.11, 0.11, 0.05]} c="#f5e6c8" />
          <Ojo p={[l * 0.12, 0.6, 0.21]} r={0.075} parpadeo={parp(t, 3)} />
          <mesh position={[l * 0.17, 0.82, 0]} rotation={[0, 0, -l * 0.4]}><coneGeometry args={[0.05, 0.16, 6]} /><M c={c} /></mesh>
          <Esf p={[l * 0.28, 0.4, -0.02]} s={[0.06, 0.24, 0.16]} c="#6d5139" />
          <Esf p={[l * 0.07, 0.04, 0.12]} s={[0.05, 0.03, 0.07]} c="#f59e0b" />
        </group>
      ))}
      <mesh position={[0, 0.52, 0.25]} rotation={[Math.PI / 2 + 0.3, 0, 0]}><coneGeometry args={[0.03, 0.08, 8]} /><M c="#f59e0b" /></mesh>
    </group>
  );
};

/** Murciélago: alas de membrana que aletean. */
const Murcielago: React.FC<{ t: number }> = ({ t }) => {
  const c = "#4b3b5c", ala = Math.sin(t * 9) * 0.6;
  return (
    <group position={[0, 0.5 + Math.sin(t * 4.5) * 0.06, 0]}>
      <Esf p={[0, 0, 0]} s={[0.14, 0.18, 0.13]} c={c} />
      <group position={[0, 0.2, 0.02]}>
        <Esf p={[0, 0, 0]} s={0.12} c={c} />
        {[-1, 1].map((l) => (
          <group key={l}>
            <mesh position={[l * 0.08, 0.13, 0]} rotation={[0, 0, -l * 0.3]}><coneGeometry args={[0.05, 0.14, 4]} /><M c={c} /></mesh>
            <Ojo p={[l * 0.05, 0.02, 0.1]} r={0.03} parpadeo={parp(t, 3.4)} />
            <mesh position={[l * 0.025, -0.07, 0.1]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.01, 0.03, 4]} /><M c="#ffffff" /></mesh>
          </group>
        ))}
      </group>
      {[-1, 1].map((l) => (
        <group key={l} position={[l * 0.1, 0.05, 0]} rotation={[0, 0, l * ala]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[l * (0.14 + i * 0.12), -i * 0.03, 0]} rotation={[0, 0, l * (0.2 - i * 0.25)]} scale={[0.14, 0.1, 0.01]}>
              <sphereGeometry args={[1, 12, 8]} /><M c="#5e4a73" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/** Caballo (o cebra con rayas). */
const Caballo: React.FC<{ t: number; cebra?: boolean }> = ({ t, cebra }) => {
  const c = cebra ? "#f4f4f4" : "#8b5a2b", crin = cebra ? "#1f1f26" : "#3e2414";
  return (
    <group>
      <mesh position={[0, 0.62, -0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.17, 0.42, 8, 16]} /><M c={c} /></mesh>
      {cebra && [-0.25, -0.12, 0.01, 0.14].map((z) => (
        <mesh key={z} position={[0, 0.62, z]} scale={[1.02, 1.02, 0.06]}><sphereGeometry args={[0.172, 18, 12]} /><M c="#1f1f26" /></mesh>
      ))}
      <Patas4 c={c} ancho={0.1} largo={0.22} alto={0.5} grosor={0.045} t={t} paso={3} />
      <group position={[0, 0.82, 0.28]} rotation={[-0.6 + Math.sin(t * 1.2) * 0.08, 0, 0]}>
        <mesh position={[0, 0.15, 0]} castShadow><capsuleGeometry args={[0.08, 0.28, 6, 12]} /><M c={c} /></mesh>
        <Esf p={[0, 0.3, -0.06]} s={[0.03, 0.17, 0.05]} c={crin} />
        <group position={[0, 0.36, 0.06]} rotation={[1.3, 0, 0]}>
          <mesh position={[0, 0.08, 0]} castShadow><capsuleGeometry args={[0.07, 0.16, 6, 12]} /><M c={c} /></mesh>
          <Esf p={[0, 0.2, 0]} s={[0.065, 0.06, 0.06]} c={cebra ? "#1f1f26" : "#5b3a1e"} />
          {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.07, 0.02, 0.03]} r={0.03} parpadeo={parp(t, 3.6)} />)}
          {[-1, 1].map((l) => <mesh key={l} position={[l * 0.04, -0.05, -0.06]} rotation={[-1.1, 0, 0]}><coneGeometry args={[0.025, 0.08, 6]} /><M c={c} /></mesh>)}
        </group>
      </group>
      <mesh position={[0, 0.65, -0.38]} rotation={[-0.4 + Math.sin(t * 2.5) * 0.15, 0, Math.sin(t * 2) * 0.2]}><capsuleGeometry args={[0.035, 0.3, 6, 8]} /><M c={crin} /></mesh>
    </group>
  );
};

/** Vaca: blanca con manchas negras, cuernos y hocico rosado. */
const Vaca: React.FC<{ t: number }> = ({ t }) => {
  const manchas = useMemo(() => {
    let a = 21; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    return Array.from({ length: 7 }, () => [r() * Math.PI * 2, r() - 0.5, 0.06 + r() * 0.05]);
  }, []);
  return (
    <group>
      <Esf p={[0, 0.55, -0.05]} s={[0.3, 0.26, 0.42]} c="#f8f8f6" />
      {manchas.map(([a, z, sz], i) => <Esf key={i} p={[Math.cos(a) * 0.28, 0.55 + Math.sin(a) * 0.22, z * 0.6]} s={[sz, sz, sz * 1.3]} c="#1f1f26" />)}
      <Patas4 c="#f8f8f6" ancho={0.17} largo={0.24} alto={0.34} grosor={0.06} />
      <group position={[0, 0.66, 0.42]} rotation={[0, Math.sin(t * 0.9) * 0.2, 0]}>
        <Esf p={[0, 0, 0]} s={[0.17, 0.16, 0.16]} c="#f8f8f6" />
        <Esf p={[0, -0.07, 0.13]} s={[0.13, 0.08, 0.08]} c="#f9a8b8" />
        {[-1, 1].map((l) => (
          <group key={l}>
            <Ojo p={[l * 0.08, 0.05, 0.13]} r={0.035} parpadeo={parp(t, 4)} />
            <mesh position={[l * 0.12, 0.15, -0.02]} rotation={[0, 0, -l * 0.6]}><coneGeometry args={[0.025, 0.11, 8]} /><M c="#f0e6c8" /></mesh>
            <Esf p={[l * 0.19, 0.04, -0.03]} s={[0.07, 0.03, 0.04]} c="#f8f8f6" />
          </group>
        ))}
      </group>
      <mesh position={[0, 0.55, -0.48]} rotation={[-0.2, 0, Math.sin(t * 2) * 0.3]}><cylinderGeometry args={[0.012, 0.012, 0.35, 6]} /><M c="#f8f8f6" /></mesh>
    </group>
  );
};

/** Gallina: cresta roja, pico, picotea. */
const Gallina: React.FC<{ t: number }> = ({ t }) => {
  const pico = Math.max(0, Math.sin(t * 3)) ** 4 * 0.5;
  return (
    <group>
      <Esf p={[0, 0.32, -0.04]} s={[0.22, 0.2, 0.27]} c="#f5f0e6" />
      <Esf p={[0, 0.42, -0.3]} s={[0.1, 0.16, 0.08]} c="#efe7d6" rot={[-0.5, 0, 0]} />
      <group position={[0, 0.5, 0.16]} rotation={[pico, 0, 0]}>
        <Esf p={[0, 0, 0]} s={0.12} c="#f5f0e6" />
        {[0, 1, 2].map((i) => <Esf key={i} p={[0, 0.12 + (i === 1 ? 0.02 : 0), -0.04 + i * 0.04]} s={0.04} c="#ef4444" />)}
        <mesh position={[0, -0.01, 0.13]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.035, 0.08, 8]} /><M c="#f59e0b" /></mesh>
        <Esf p={[0, -0.07, 0.1]} s={[0.025, 0.04, 0.02]} c="#ef4444" />
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.07, 0.03, 0.09]} r={0.028} parpadeo={parp(t, 3.1)} />)}
      </group>
      {[-1, 1].map((l) => <Esf key={l} p={[l * 0.2, 0.33, -0.05]} s={[0.04, 0.12, 0.18]} c="#e9dfca" />)}
      {[-1, 1].map((l) => <mesh key={l} position={[l * 0.07, 0.07, 0]}><cylinderGeometry args={[0.014, 0.014, 0.14, 6]} /><M c="#f59e0b" /></mesh>)}
    </group>
  );
};

/** Hormiga: tres partes, seis patas y antenas. */
const Hormiga: React.FC<{ t: number }> = ({ t }) => {
  const c = "#3b1f14";
  return (
    <group scale={0.9}>
      <Esf p={[0, 0.2, -0.28]} s={[0.15, 0.13, 0.2]} c={c} r={0.3} />
      <Esf p={[0, 0.2, 0]} s={[0.08, 0.08, 0.12]} c={c} r={0.3} />
      <group position={[0, 0.25, 0.2]}>
        <Esf p={[0, 0, 0]} s={0.12} c={c} r={0.3} />
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.07, 0.03, 0.08]} r={0.032} parpadeo={parp(t, 3.3)} />)}
        {[-1, 1].map((l) => <mesh key={l} position={[l * 0.06, 0.15, 0.08]} rotation={[0.5 + Math.sin(t * 4 + l) * 0.2, 0, -l * 0.4]}><cylinderGeometry args={[0.008, 0.008, 0.22, 5]} /><M c={c} /></mesh>)}
      </group>
      {[-1, 1].map((l) => [-0.08, 0, 0.08].map((z, i) => (
        <mesh key={`${l}${i}`} position={[l * 0.13, 0.11, z]} rotation={[Math.sin(t * 10 + i * 2 + l) * 0.3, 0, l * 0.9]}><cylinderGeometry args={[0.01, 0.01, 0.24, 5]} /><M c={c} /></mesh>
      )))}
    </group>
  );
};

/** Mariposa: alas de colores que aletean. */
const Mariposa: React.FC<{ t: number }> = ({ t }) => {
  const ala = 0.3 + Math.abs(Math.sin(t * 7)) * 1.0;
  return (
    <group position={[0, 0.6 + Math.sin(t * 3) * 0.1, 0]} rotation={[0.4, Math.sin(t * 0.8) * 0.5, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.03, 0.26, 6, 10]} /><M c="#1f1f26" /></mesh>
      {[-1, 1].map((l) => (
        <group key={l} rotation={[0, 0, l * ala]}>
          <Esf p={[l * 0.19, 0, 0.06]} s={[0.18, 0.012, 0.15]} c="#f97316" />
          <Esf p={[l * 0.2, 0.005, 0.07]} s={[0.07, 0.012, 0.06]} c="#1e1b4b" />
          <Esf p={[l * 0.14, 0, -0.12]} s={[0.12, 0.012, 0.1]} c="#fb923c" />
        </group>
      ))}
      {[-1, 1].map((l) => <mesh key={l} position={[l * 0.03, 0.06, 0.2]} rotation={[0.7, 0, -l * 0.3]}><cylinderGeometry args={[0.005, 0.005, 0.14, 4]} /><M c="#1f1f26" /></mesh>)}
    </group>
  );
};

/** Araña: ocho patas peludas y muchos ojos. */
const Arana: React.FC<{ t: number }> = ({ t }) => {
  const c = "#3f2e25";
  return (
    <group position={[0, 0.05, 0]}>
      <Esf p={[0, 0.22, -0.18]} s={[0.2, 0.17, 0.22]} c={c} r={0.9} />
      <Esf p={[0, 0.2, 0.07]} s={[0.12, 0.1, 0.12]} c={c} r={0.9} />
      {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.05, 0.25, 0.17]} r={0.03} parpadeo={parp(t, 3.7)} />)}
      {[-1, 1].map((l) => <Esf key={l} p={[l * 0.1, 0.27, 0.14]} s={0.015} c="#111" />)}
      {[-1, 1].map((l) => [0, 1, 2, 3].map((i) => {
        const a = -0.6 + i * 0.4;
        return (
          <group key={`${l}${i}`} position={[l * 0.08, 0.2, 0.06 - i * 0.07]} rotation={[0, l * (Math.PI / 2 - a) + Math.sin(t * 6 + i) * 0.1, 0]}>
            <mesh position={[0, 0.05, 0.12]} rotation={[-0.6, 0, 0]}><cylinderGeometry args={[0.015, 0.015, 0.26, 5]} /><M c={c} /></mesh>
            <mesh position={[0, -0.04, 0.3]} rotation={[0.8, 0, 0]}><cylinderGeometry args={[0.012, 0.012, 0.26, 5]} /><M c={c} /></mesh>
          </group>
        );
      }))}
    </group>
  );
};

/** Caracol: concha en espiral y antenas con ojos. */
const Caracol: React.FC<{ t: number }> = ({ t }) => (
  <group position={[0, 0, Math.sin(t * 0.8) * 0.05]}>
    <Esf p={[0, 0.07, 0.05]} s={[0.1, 0.07, 0.32]} c="#c7b299" />
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, 0.3 - i * 0.02, -0.05 + i * 0.015]} rotation={[0, Math.PI / 2, 0]} scale={1 - i * 0.3}>
        <torusGeometry args={[0.13, 0.065, 12, 24]} /><M c={i % 2 ? "#a16207" : "#d97706"} r={0.4} />
      </mesh>
    ))}
    {[-1, 1].map((l) => (
      <group key={l} position={[l * 0.04, 0.12, 0.3]} rotation={[0.3, 0, -l * 0.3 + Math.sin(t * 2 + l) * 0.1]}>
        <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.012, 0.015, 0.16, 6]} /><M c="#c7b299" /></mesh>
        <Ojo p={[0, 0.17, 0]} r={0.03} parpadeo={parp(t, 4.4)} />
      </group>
    ))}
  </group>
);

/** Cangrejo: rojo, tenazas que se abren y camina de lado. */
const Cangrejo: React.FC<{ t: number }> = ({ t }) => {
  const c = "#ef4444", tenaza = Math.abs(Math.sin(t * 3)) * 0.5;
  return (
    <group position={[Math.sin(t * 1.5) * 0.12, 0, 0]}>
      <Esf p={[0, 0.17, 0]} s={[0.28, 0.12, 0.2]} c={c} r={0.4} />
      {[-1, 1].map((l) => (
        <group key={l}>
          <mesh position={[l * 0.06, 0.3, 0.12]}><cylinderGeometry args={[0.012, 0.012, 0.12, 6]} /><M c={c} /></mesh>
          <Ojo p={[l * 0.06, 0.37, 0.12]} r={0.035} parpadeo={parp(t, 3.2)} />
          <group position={[l * 0.3, 0.2, 0.18]} rotation={[0, -l * 0.5, 0]}>
            <Esf p={[0, 0, 0.04]} s={[0.08, 0.06, 0.1]} c={c} />
            <group rotation={[0, l * tenaza, 0]}><Esf p={[l * -0.02, 0, 0.14]} s={[0.035, 0.04, 0.07]} c={c} /></group>
            <Esf p={[l * 0.04, 0, 0.13]} s={[0.03, 0.035, 0.06]} c={c} />
          </group>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[l * 0.28, 0.08, -0.08 + i * 0.07]} rotation={[0, 0, l * (1.1 + Math.sin(t * 8 + i) * 0.15)]}><cylinderGeometry args={[0.014, 0.01, 0.2, 5]} /><M c={c} /></mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/** Camello: dos jorobas, cuello curvo y patas largas. */
const Camello: React.FC<{ t: number }> = ({ t }) => {
  const c = "#d4a35e";
  return (
    <group scale={0.95}>
      <Esf p={[0, 0.66, -0.05]} s={[0.22, 0.18, 0.38]} c={c} />
      {[-0.15, 0.1].map((z) => <Esf key={z} p={[0, 0.84, z]} s={[0.13, 0.13, 0.12]} c={c} />)}
      <Patas4 c={c} ancho={0.11} largo={0.25} alto={0.6} grosor={0.04} t={t} paso={2.4} />
      <group position={[0, 0.7, 0.32]} rotation={[0.4 + Math.sin(t) * 0.05, 0, 0]}>
        <mesh position={[0, 0.17, 0.05]} rotation={[0.3, 0, 0]}><capsuleGeometry args={[0.06, 0.3, 6, 10]} /><M c={c} /></mesh>
        <group position={[0, 0.36, 0.14]}>
          <Esf p={[0, 0, 0.04]} s={[0.08, 0.07, 0.14]} c={c} />
          {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.06, 0.04, 0.05]} r={0.028} parpadeo={parp(t, 3.9)} />)}
          {[-1, 1].map((l) => <Esf key={l} p={[l * 0.06, 0.08, -0.05]} s={[0.02, 0.035, 0.02]} c={c} />)}
        </group>
      </group>
      <mesh position={[0, 0.62, -0.44]} rotation={[-0.2, 0, Math.sin(t * 2) * 0.3]}><cylinderGeometry args={[0.012, 0.012, 0.28, 6]} /><M c="#8b6a3a" /></mesh>
    </group>
  );
};

/** Canguro: de pie sobre patas grandes, cola gruesa, salta. */
const Canguro: React.FC<{ t: number }> = ({ t }) => {
  const c = "#b9814f", claro = "#e6c39b";
  const salto = Math.max(0, Math.sin(t * 3)) ** 2 * 0.22;
  return (
    <group position={[0, salto, 0]}>
      <Esf p={[0, 0.42, 0]} s={[0.2, 0.3, 0.19]} c={c} rot={[0.2, 0, 0]} />
      <Esf p={[0, 0.38, 0.1]} s={[0.13, 0.2, 0.1]} c={claro} />
      <group position={[0, 0.8, 0.06]}>
        <Esf p={[0, 0, 0.04]} s={[0.11, 0.11, 0.15]} c={c} />
        <Esf p={[0, -0.02, 0.17]} s={[0.025, 0.02, 0.02]} c="#3b2414" />
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.06, 0.04, 0.12]} r={0.03} parpadeo={parp(t, 3.5)} />)}
        {[-1, 1].map((l) => <Esf key={l} p={[l * 0.06, 0.15, -0.02]} s={[0.03, 0.09, 0.02]} c={c} rot={[0, 0, -l * 0.2]} />)}
      </group>
      {[-1, 1].map((l) => <Esf key={l} p={[l * 0.13, 0.55, 0.14]} s={[0.035, 0.09, 0.035]} c={c} rot={[0.6, 0, 0]} />)}
      {[-1, 1].map((l) => (
        <group key={l}>
          <Esf p={[l * 0.12, 0.2, -0.02]} s={[0.07, 0.15, 0.1]} c={c} />
          <Esf p={[l * 0.11, 0.03, 0.08]} s={[0.05, 0.03, 0.16]} c={c} />
        </group>
      ))}
      <mesh position={[0, 0.18, -0.3]} rotation={[-1.1 - salto, 0, 0]}><capsuleGeometry args={[0.05, 0.4, 6, 10]} /><M c={c} /></mesh>
    </group>
  );
};

/** Panda sentado. */
const Panda: React.FC<{ t: number }> = ({ t }) => {
  const b = "#f8f8f6", n = "#1f1f26";
  return (
    <group rotation={[0, 0, Math.sin(t * 1.3) * 0.05]}>
      <Esf p={[0, 0.38, 0]} s={[0.34, 0.38, 0.3]} c={b} r={0.9} />
      <Esf p={[0, 0.52, 0]} s={[0.35, 0.12, 0.31]} c={n} r={0.9} />
      <group position={[0, 0.86, 0.03]}>
        <Esf p={[0, 0, 0]} s={[0.25, 0.22, 0.22]} c={b} r={0.9} />
        {[-1, 1].map((l) => <Esf key={l} p={[l * 0.17, 0.17, -0.02]} s={0.075} c={n} />)}
        {[-1, 1].map((l) => <Esf key={l} p={[l * 0.09, 0.03, 0.17]} s={[0.07, 0.08, 0.04]} c={n} rot={[0, 0, l * 0.5]} />)}
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.09, 0.04, 0.2]} r={0.03} parpadeo={parp(t, 3.2)} />)}
        <Esf p={[0, -0.06, 0.21]} s={[0.035, 0.025, 0.025]} c={n} />
      </group>
      {[-1, 1].map((l) => <Esf key={l} p={[l * 0.28, 0.48, 0.12]} s={[0.08, 0.17, 0.08]} c={n} rot={[0.5, 0, l * 0.4]} />)}
      {[-1, 1].map((l) => <Esf key={l} p={[l * 0.17, 0.07, 0.17]} s={[0.1, 0.08, 0.14]} c={n} />)}
      <mesh position={[0.22, 0.6, 0.25]} rotation={[0.3, 0, 0.6]}><cylinderGeometry args={[0.02, 0.02, 0.5, 6]} /><M c="#7cb342" /></mesh>
    </group>
  );
};

/** Zorro: naranjo con punta blanca en la cola. */
const Zorro: React.FC<{ t: number }> = ({ t }) => {
  const c = "#e8762d", b = "#fbf3e6";
  return (
    <group>
      <mesh position={[0, 0.4, -0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.16, 0.36, 8, 16]} /><M c={c} /></mesh>
      <Patas4 c="#3b2414" ancho={0.09} largo={0.18} alto={0.26} grosor={0.04} />
      <group position={[0, 0.6, 0.26]} rotation={[0, Math.sin(t * 1.2) * 0.25, 0]}>
        <Esf p={[0, 0, 0]} s={[0.16, 0.14, 0.15]} c={c} />
        <Esf p={[0, -0.05, 0.13]} s={[0.07, 0.06, 0.13]} c={b} />
        <Esf p={[0, -0.03, 0.26]} s={0.028} c="#1f1f26" />
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.07, 0.04, 0.12]} r={0.03} parpadeo={parp(t, 3.3)} />)}
        {[-1, 1].map((l) => <mesh key={l} position={[l * 0.09, 0.17, -0.02]} rotation={[0, 0, -l * 0.2]}><coneGeometry args={[0.06, 0.15, 4]} /><M c={c} /></mesh>)}
      </group>
      <group position={[0, 0.45, -0.32]} rotation={[-0.9, 0, Math.sin(t * 2) * 0.35]}>
        <Esf p={[0, 0.18, 0]} s={[0.09, 0.22, 0.09]} c={c} />
        <Esf p={[0, 0.38, 0]} s={0.07} c={b} />
      </group>
    </group>
  );
};

/** Perezoso colgando de una rama, se mueve muy lento. */
const Perezoso: React.FC<{ t: number }> = ({ t }) => {
  const c = "#9c8466", cara = "#e7d8bf";
  return (
    <group position={[0, 0.25, 0]} rotation={[0, 0, Math.sin(t * 0.5) * 0.08]}>
      <mesh position={[0, 0.95, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 1.2, 8]} /><M c="#6d4c2f" /></mesh>
      {[-1, 1].map((l) => <mesh key={l} position={[l * 0.18, 0.72, 0]} rotation={[0, 0, l * 0.35]}><capsuleGeometry args={[0.04, 0.4, 6, 8]} /><M c={c} /></mesh>)}
      <Esf p={[0, 0.35, 0]} s={[0.22, 0.3, 0.2]} c={c} r={1} />
      <group position={[0, 0.48, 0.12]}>
        <Esf p={[0, 0, 0]} s={[0.15, 0.13, 0.12]} c={cara} />
        {[-1, 1].map((l) => <Esf key={l} p={[l * 0.06, 0.01, 0.08]} s={[0.055, 0.03, 0.03]} c="#5b4630" rot={[0, 0, -l * 0.3]} />)}
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.06, 0.01, 0.1]} r={0.025} parpadeo={parp(t, 5)} />)}
        <mesh position={[0, -0.05, 0.11]} rotation={[0.2, 0, Math.PI]}><torusGeometry args={[0.035, 0.008, 6, 12, Math.PI]} /><M c="#3b2a1a" /></mesh>
      </group>
      {[-1, 1].map((l) => <mesh key={l} position={[l * 0.12, 0.08, 0.05]} rotation={[0.3, 0, l * 0.3]}><capsuleGeometry args={[0.045, 0.2, 6, 8]} /><M c={c} /></mesh>)}
    </group>
  );
};

/** Ajolote: rosado, branquias plumosas y sonrisa. */
const Ajolote: React.FC<{ t: number }> = ({ t }) => {
  const c = "#f9a8c9";
  return (
    <group position={[0, 0.12 + Math.sin(t * 1.5) * 0.04, 0]}>
      <Esf p={[0, 0, -0.08]} s={[0.12, 0.1, 0.3]} c={c} />
      <group position={[0, 0.03, 0.25]}>
        <Esf p={[0, 0, 0]} s={[0.17, 0.11, 0.13]} c={c} />
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.1, 0.05, 0.08]} r={0.025} parpadeo={parp(t, 3.6)} />)}
        <mesh position={[0, -0.02, 0.12]} rotation={[0.1, 0, Math.PI]}><torusGeometry args={[0.07, 0.008, 6, 14, Math.PI]} /><M c="#9d174d" /></mesh>
        {[-1, 1].map((l) => [0, 1, 2].map((i) => (
          <mesh key={`${l}${i}`} position={[l * 0.17, 0.06 - i * 0.05, -0.03]} rotation={[0, 0, l * (1.0 - i * 0.5) + Math.sin(t * 3 + i) * 0.1]}>
            <capsuleGeometry args={[0.018, 0.12, 4, 8]} /><M c="#e11d48" />
          </mesh>
        )))}
      </group>
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([lx, lz], i) => <Esf key={i} p={[lx * 0.13, -0.06, lz * 0.12 - 0.05]} s={[0.05, 0.025, 0.04]} c={c} />)}
      <Esf p={[Math.sin(t * 2) * 0.05, 0, -0.45]} s={[0.025, 0.08, 0.2]} c="#fbcfe8" />
    </group>
  );
};

/** Hipopótamo: enorme, boca grande que se abre. */
const Hipopotamo: React.FC<{ t: number }> = ({ t }) => {
  const c = "#8f8aa3", boca = Math.max(0, Math.sin(t * 1.2)) ** 2 * 0.6;
  return (
    <group>
      <Esf p={[0, 0.42, -0.05]} s={[0.36, 0.3, 0.46]} c={c} />
      <Patas4 c={c} ancho={0.2} largo={0.26} alto={0.2} grosor={0.08} />
      <group position={[0, 0.5, 0.4]}>
        <Esf p={[0, 0.06, 0]} s={[0.25, 0.18, 0.2]} c={c} />
        <group rotation={[-boca * 0.3, 0, 0]}><Esf p={[0, 0.06, 0.18]} s={[0.24, 0.12, 0.15]} c={c} /></group>
        <group rotation={[boca * 0.4, 0, 0]}><Esf p={[0, -0.08, 0.17]} s={[0.22, 0.08, 0.14]} c="#d8a4b8" /></group>
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.12, 0.22, 0.05]} r={0.04} parpadeo={parp(t, 4)} />)}
        {[-1, 1].map((l) => <Esf key={l} p={[l * 0.15, 0.25, -0.08]} s={0.04} c={c} />)}
      </group>
    </group>
  );
};

/** Foca: gris, aletas y bigotes. */
const Foca: React.FC<{ t: number }> = ({ t }) => {
  const c = "#8a99a8";
  return (
    <group rotation={[0, 0, Math.sin(t * 1.5) * 0.06]}>
      <Esf p={[0, 0.2, -0.1]} s={[0.22, 0.2, 0.4]} c={c} r={0.3} />
      <group position={[0, 0.42, 0.22]} rotation={[0.3 + Math.sin(t * 1.2) * 0.15, 0, 0]}>
        <Esf p={[0, 0, 0]} s={[0.15, 0.14, 0.15]} c={c} r={0.3} />
        <Esf p={[0, -0.03, 0.13]} s={[0.07, 0.05, 0.05]} c="#b4c0cc" />
        <Esf p={[0, 0, 0.17]} s={0.022} c="#1f1f26" />
        {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.07, 0.05, 0.11]} r={0.04} parpadeo={parp(t, 3.4)} />)}
        {[-1, 1].map((l) => [0, 1].map((k) => (
          <mesh key={`${l}${k}`} position={[l * 0.09, -0.03 - k * 0.02, 0.14]} rotation={[0, 0, Math.PI / 2 + l * (0.1 - k * 0.2)]}><cylinderGeometry args={[0.003, 0.003, 0.12, 4]} /><M c="#ffffff" /></mesh>
        )))}
      </group>
      {[-1, 1].map((l) => <Esf key={l} p={[l * 0.2, 0.08, 0.12]} s={[0.1, 0.02, 0.06]} c={c} rot={[0, l * 0.5, l * 0.3]} />)}
      <Esf p={[0, 0.08, -0.55]} s={[0.15, 0.02, 0.06]} c={c} rot={[0, 0, Math.sin(t * 3) * 0.3]} />
    </group>
  );
};

/** Estrella de mar: cinco brazos. */
const EstrellaMar: React.FC<{ t: number }> = ({ t }) => (
  <group position={[0, 0.06, 0]} rotation={[-Math.PI / 2 + 0.6, 0, t * 0.3]}>
    <mesh scale={[1, 1, 0.4]}><sphereGeometry args={[0.12, 16, 12]} /><M c="#fb7185" /></mesh>
    {[0, 1, 2, 3, 4].map((i) => (
      <group key={i} rotation={[0, 0, (i / 5) * Math.PI * 2]}>
        <mesh position={[0, 0.2, 0]} scale={[1, 1, 0.45]}><coneGeometry args={[0.08, 0.32, 10]} /><M c="#fb7185" /></mesh>
      </group>
    ))}
    {[-1, 1].map((l) => <Ojo key={l} p={[l * 0.04, 0.02, 0.05]} r={0.025} parpadeo={parp(t, 3.8)} />)}
  </group>
);

/** Los chicos se agrandan un poco para que se reconozcan en pantalla. */
const TAMANO: Partial<Record<NombreAnimal, number>> = {
  serpiente: 1.6, hormiga: 2, mariposa: 1.8, arana: 1.8, caracol: 2, foca: 1.5, gallina: 1.3, abeja: 1.4,
  cangrejo: 1.3, estrella: 1.4, ajolote: 1.4,
};

export const Animal: React.FC<{ nombre: NombreAnimal; t: number; forma?: number } & ThreeElements["group"]> = ({ nombre, t, forma, ...props }) => {
  const cuerpo = (() => {
    switch (nombre) {
      case "pez": return <Pez t={t} />;
      case "pulpo": return <Pulpo t={t} />;
      case "tortuga": return <Tortuga t={t} />;
      case "ballena": return <Ballena t={t} />;
      case "medusa": return <Medusa t={t} />;
      case "perro": return <Perro t={t} />;
      case "gato": return <Perro t={t} gato color="#9ca3af" />;
      case "pajaro": return <Pajaro t={t} />;
      case "rana": return <Rana t={t} />;
      case "abeja": return <Abeja t={t} />;
      case "tardigrado": return <Tardigrado t={t} forma={forma} />;
      case "trex": return <TRex t={t} />;
      case "sauropodo": return <Sauropodo t={t} />;
      case "mamut": return <Mamut t={t} />;
      case "pinguino": return <Pinguino t={t} />;
      case "conejo": return <Conejo t={t} />;
      case "koala": return <Koala t={t} />;
      case "mono": return <Mono t={t} />;
      case "elefante": return <Elefante t={t} />;
      case "leon": return <Leon t={t} />;
      case "jirafa": return <Jirafa t={t} />;
      case "oso": return <Oso t={t} />;
      case "tiburon": return <group rotation={[0, 1.15, 0]}><Tiburon t={t} /></group>; // de perfil se reconoce
      case "delfin": return <group rotation={[0, 1.15, 0]}><Delfin t={t} /></group>;
      case "serpiente": return <Serpiente t={t} />;
      case "cocodrilo": return <Cocodrilo t={t} />;
      case "buho": return <Buho t={t} />;
      case "murcielago": return <Murcielago t={t} />;
      case "caballo": return <Caballo t={t} />;
      case "cebra": return <Caballo t={t} cebra />;
      case "vaca": return <Vaca t={t} />;
      case "gallina": return <Gallina t={t} />;
      case "hormiga": return <Hormiga t={t} />;
      case "mariposa": return <Mariposa t={t} />;
      case "arana": return <Arana t={t} />;
      case "caracol": return <Caracol t={t} />;
      case "cangrejo": return <Cangrejo t={t} />;
      case "camello": return <Camello t={t} />;
      case "canguro": return <Canguro t={t} />;
      case "panda": return <Panda t={t} />;
      case "zorro": return <Zorro t={t} />;
      case "perezoso": return <Perezoso t={t} />;
      case "ajolote": return <Ajolote t={t} />;
      case "hipopotamo": return <Hipopotamo t={t} />;
      case "foca": return <Foca t={t} />;
      case "estrella": return <EstrellaMar t={t} />;
    }
  })();
  return <group {...props}><group scale={TAMANO[nombre] ?? 1}>{cuerpo}</group></group>;
};

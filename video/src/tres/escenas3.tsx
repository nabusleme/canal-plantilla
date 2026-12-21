/**
 * Escena "estructura": una construcción o un vehículo grande en el centro, con el personaje al lado.
 * Torre Eiffel, pirámides, puente colgante, faro, rascacielos, cohete, avión, barco, tren, auto,
 * molino, muralla china, torre del reloj, globo aerostático, iglú y moáis.
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";
import { interpolate, Easing } from "remotion";
import { azar, Camara, Cielo, entre, low, parpadeo, suave, suaveS } from "./comun";
import { Animal } from "./animales";
import { Personaje3D } from "./Personaje3D";
import type { PropsEscena } from "./escenas";

export type Estructura =
  | "torre_eiffel" | "piramide" | "puente" | "faro" | "rascacielos" | "cohete" | "avion" | "barco"
  | "tren" | "auto" | "molino" | "muralla" | "torre_reloj" | "globo" | "iglu" | "moai";

export const ESTRUCTURAS: Estructura[] = [
  "torre_eiffel", "piramide", "puente", "faro", "rascacielos", "cohete", "avion", "barco",
  "tren", "auto", "molino", "muralla", "torre_reloj", "globo", "iglu", "moai",
];

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const PARPADEO = (t: number) => parpadeo(t);
type V3 = [number, number, number];

const Caja: React.FC<{ p: V3; s: V3; c: string; rot?: V3; e?: string }> = ({ p, s, c, rot, e }) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={0.75} emissive={e ?? "#000000"} emissiveIntensity={e ? 0.8 : 0} />
  </mesh>
);

/** Viga entre dos puntos (para armazones). */
const Viga: React.FC<{ a: V3; b: V3; g?: number; c: string }> = ({ a, b, g = 0.06, c }) => {
  const { pos, quat, largo } = useMemo(() => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return { pos: va.add(vb).multiplyScalar(0.5), quat: q, largo: dir.length() };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat} castShadow>
      <boxGeometry args={[g, largo, g]} /><meshStandardMaterial color={c} roughness={0.6} metalness={0.2} />
    </mesh>
  );
};

const Agua: React.FC<{ t: number; radio?: number; y?: number }> = ({ t, radio = 40, y = 0.02 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y + Math.sin(t * 1.2) * 0.02, 0]} receiveShadow>
    <circleGeometry args={[radio, 48]} />
    <meshPhysicalMaterial color="#2f8fd6" roughness={0.08} clearcoat={1} transparent opacity={0.92} />
  </mesh>
);

const Nube: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    {[[0, 0, 0, 1], [0.9, -0.1, 0, 0.75], [-0.9, -0.15, 0, 0.7], [0.4, 0.35, 0, 0.7]].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]}><sphereGeometry args={[r, 16, 12]} /><meshStandardMaterial color="#ffffff" roughness={1} /></mesh>
    ))}
  </group>
);

// ---------- estructuras ----------

const TorreEiffel: React.FC = () => {
  const c = "#8a6a4a";
  const tramos: [number, number, number][] = [[0, 1.25, 0.55], [1.6, 0.55, 0.3], [3.0, 0.3, 0.1]]; // [y base, medio ancho abajo, medio ancho arriba]
  const altos = [1.6, 1.4, 1.6];
  return (
    <group>
      {tramos.map(([y, a, b], i) => {
        const h = altos[i];
        return (
          <group key={i}>
            {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz], j) => (
              <Viga key={j} a={[sx * a, y, sz * a]} b={[sx * b, y + h, sz * b]} g={0.12 - i * 0.03} c={c} />
            ))}
            {[0, 1, 2, 3].map((j) => {
              const [x1, z1] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][j];
              const [x2, z2] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][(j + 1) % 4];
              const m = (a + b) / 2;
              return <React.Fragment key={j}>
                <Viga a={[x1 * a, y, z1 * a]} b={[x2 * m, y + h / 2, z2 * m]} g={0.03} c={c} />
                <Viga a={[x2 * a, y, z2 * a]} b={[x1 * m, y + h / 2, z1 * m]} g={0.03} c={c} />
              </React.Fragment>;
            })}
            {i < 2 && <Caja p={[0, y + h, 0]} s={[b * 2 + 0.25, 0.1, b * 2 + 0.25]} c="#6f5238" />}
          </group>
        );
      })}
      {/* arco de abajo */}
      {[0, Math.PI / 2].map((r) => (
        <mesh key={r} position={[0, 0.55, 0]} rotation={[0, r, 0]}><torusGeometry args={[0.75, 0.05, 8, 24, Math.PI]} /><meshStandardMaterial color={c} /></mesh>
      ))}
      <mesh position={[0, 4.75, 0]}><cylinderGeometry args={[0.02, 0.04, 0.5, 6]} /><meshStandardMaterial color={c} /></mesh>
    </group>
  );
};

const Piramide: React.FC = () => (
  <group>
    {[[0, 0, 0, 1], [-3.2, 0, -3.5, 0.7], [2.8, 0, -4.5, 0.55]].map(([x, y, z, s], i) => (
      <group key={i} position={[x, y, z]} scale={s}>
        <mesh position={[0, 1.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
          <coneGeometry args={[2.6, 3.2, 4]} />{low("#e2b877")}
        </mesh>
        {[0.6, 1.2, 1.8, 2.4].map((h) => (
          <mesh key={h} position={[0, h, 0]} rotation={[0, Math.PI / 4, 0]}>
            <cylinderGeometry args={[2.6 * (1 - h / 3.2) + 0.02, 2.6 * (1 - h / 3.2) + 0.03, 0.03, 4]} />{low("#c99a5b")}
          </mesh>
        ))}
      </group>
    ))}
  </group>
);

const Puente: React.FC<{ t: number }> = ({ t }) => {
  const rojo = "#c0392b";
  const cable = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = -5 + (10 * i) / 40;
      const ax = Math.abs(x);
      const y = ax <= 2 ? 1.6 + 2.6 * (ax / 2) ** 2 : 4.2 - 2.4 * ((ax - 2) / 3);
      pts.push(new THREE.Vector3(x, y, 0));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.035, 6, false);
  }, []);
  return (
    <group>
      <Caja p={[0, 1.3, 0]} s={[10, 0.18, 0.9]} c="#7a7a80" />
      <Caja p={[0, 1.4, 0]} s={[10, 0.02, 0.7]} c="#3a3a40" />
      {[-2, 2].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {[-0.45, 0.45].map((z) => <Caja key={z} p={[0, 2.1, z]} s={[0.22, 4.2, 0.22]} c={rojo} />)}
          {[1.0, 2.6, 3.9].map((y) => <Caja key={y} p={[0, y, 0]} s={[0.2, 0.18, 1.1]} c={rojo} />)}
        </group>
      ))}
      {[-0.45, 0.45].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh geometry={cable}><meshStandardMaterial color={rojo} /></mesh>
          {Array.from({ length: 19 }, (_, i) => {
            const x = -4.5 + i * 0.5;
            const ax = Math.abs(x);
            const y = ax <= 2 ? 1.6 + 2.6 * (ax / 2) ** 2 : 4.2 - 2.4 * ((ax - 2) / 3);
            return <mesh key={i} position={[x, (1.4 + y) / 2, 0]}><cylinderGeometry args={[0.01, 0.01, y - 1.4, 4]} /><meshStandardMaterial color={rojo} /></mesh>;
          })}
        </group>
      ))}
      {[0, 1, 2].map((i) => {
        const x = ((t * 1.6 + i * 3.3) % 10) - 5;
        return <Caja key={i} p={[x, 1.52, i % 2 ? 0.17 : -0.17]} s={[0.4, 0.2, 0.22]} c={["#facc15", "#38bdf8", "#f472b6"][i]} />;
      })}
    </group>
  );
};

const Faro: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {[[-0.6, 0.3, 0.5, 1.1], [0.7, 0.2, 0.2, 0.9], [0.1, 0.25, -0.6, 1]].map(([x, y, z, s], i) => (
      <mesh key={i} position={[x, y, z]} scale={s}><dodecahedronGeometry args={[0.8, 0]} />{low("#7b7f86")}</mesh>
    ))}
    {[0, 1, 2, 3, 4].map((i) => (
      <mesh key={i} position={[0, 0.9 + i * 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.62 - (i + 1) * 0.05, 0.62 - i * 0.05, 0.6, 24]} />{suave(i % 2 ? "#ffffff" : "#dc2626", 0.6)}
      </mesh>
    ))}
    <mesh position={[0, 3.95, 0]}><cylinderGeometry args={[0.55, 0.55, 0.08, 24]} />{suave("#1f2937")}</mesh>
    <mesh position={[0, 4.3, 0]}><cylinderGeometry args={[0.3, 0.3, 0.6, 16]} />
      <meshPhysicalMaterial color="#fff7cc" emissive="#facc15" emissiveIntensity={1.2} transparent opacity={0.85} /></mesh>
    <mesh position={[0, 4.75, 0]}><coneGeometry args={[0.38, 0.4, 16]} />{suave("#dc2626")}</mesh>
    <group position={[0, 4.3, 0]} rotation={[0, t * 1.5, 0]}>
      <mesh position={[0, 0, 2.2]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.7, 4.4, 20, 1, true]} />
        <meshBasicMaterial color="#fff6b0" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    </group>
  </group>
);

const Rascacielos: React.FC<{ t: number }> = ({ t }) => {
  const edificios: [number, number, number, number, string][] = [
    [0, -0.5, 0.9, 5.2, "#9fb7d0"], [-1.4, -0.2, 0.8, 3.6, "#c9d6e3"], [1.3, 0.1, 0.75, 4.2, "#7f9bb8"],
    [-2.6, -1.2, 0.9, 2.6, "#aab9c9"], [2.5, -1.4, 0.9, 3.0, "#b8c7d6"], [-0.6, -2.4, 1, 4.6, "#8ea7c0"], [1.2, -2.8, 0.9, 6, "#6f8cab"],
  ];
  return (
    <group>
      {edificios.map(([x, z, w, h, c], i) => (
        <group key={i} position={[x, 0, z]}>
          <Caja p={[0, h / 2, 0]} s={[w, h, w]} c={c} />
          {Array.from({ length: Math.floor(h / 0.35) }, (_, j) => (
            <mesh key={j} position={[0, 0.3 + j * 0.35, w / 2 + 0.005]}>
              <planeGeometry args={[w * 0.8, 0.12]} />
              <meshStandardMaterial color="#1e3a5f" emissive="#fde68a" emissiveIntensity={(i * 7 + j * 3) % 5 === 0 ? 0.6 : 0.05} />
            </mesh>
          ))}
          {i === 6 && <mesh position={[0, h + 0.5, 0]}><cylinderGeometry args={[0.02, 0.05, 1, 6]} /><meshStandardMaterial color="#d1d5db" /></mesh>}
          {i === 6 && <mesh position={[0, h + 1.02, 0]}><sphereGeometry args={[0.05, 8, 6]} /><meshBasicMaterial color={Math.sin(t * 4) > 0 ? "#ef4444" : "#7f1d1d"} /></mesh>}
        </group>
      ))}
    </group>
  );
};

const Cohete: React.FC<{ t: number; dur: number }> = ({ t, dur }) => {
  const sube = suaveS(entre(t, dur * 0.5, dur)) ** 1.6 * 9;
  const fuego = t > dur * 0.3;
  return (
    <group>
      <Caja p={[0, 0.15, 0]} s={[2.4, 0.3, 2.4]} c="#6b7280" />
      <Caja p={[1.1, 2, 0]} s={[0.2, 3.8, 0.2]} c="#f97316" />
      {[0.9, 2.2, 3.4].map((y) => <Caja key={y} p={[0.85, y, 0]} s={[0.45, 0.07, 0.07]} c="#f97316" />)}
      <group position={[0, 0.3 + sube, 0]}>
        <mesh position={[0, 1.6, 0]} castShadow><cylinderGeometry args={[0.38, 0.38, 2.6, 24]} />{suave("#f8fafc", 0.4)}</mesh>
        <mesh position={[0, 3.3, 0]} castShadow><coneGeometry args={[0.38, 0.9, 24]} />{suave("#dc2626", 0.4)}</mesh>
        <mesh position={[0, 2.3, 0.37]}><circleGeometry args={[0.14, 20]} /><meshPhysicalMaterial color="#60a5fa" clearcoat={1} roughness={0.1} /></mesh>
        <mesh position={[0, 1.9, 0.4]} rotation={[0, 0, 0]}><torusGeometry args={[0.14, 0.03, 8, 20]} />{suave("#94a3b8")}</mesh>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation={[0, (i / 4) * Math.PI * 2, 0]}>
            <mesh position={[0, 0.55, 0.45]} rotation={[0.25, 0, 0]} scale={[0.06, 1, 1]}><coneGeometry args={[0.35, 0.8, 3]} />{suave("#dc2626")}</mesh>
          </group>
        ))}
        <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.3, 0.22, 0.25, 16]} />{suave("#374151")}</mesh>
        {fuego && (
          <mesh position={[0, -0.45 - Math.sin(t * 30) * 0.05, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.28, 1.1 + Math.sin(t * 25) * 0.15, 16]} />
            <meshBasicMaterial color="#fb923c" transparent opacity={0.9} toneMapped={false} />
          </mesh>
        )}
      </group>
      {fuego && Array.from({ length: 10 }, (_, i) => {
        const f = ((t * 0.8 + i / 10) % 1);
        return <mesh key={i} position={[Math.cos(i * 2.3) * (0.5 + f * 1.8), 0.4 + f * 0.6, Math.sin(i * 2.3) * (0.5 + f * 1.8)]} scale={0.3 + f * 0.6}>
          <sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#e5e7eb" transparent opacity={0.8 * (1 - f)} depthWrite={false} />
        </mesh>;
      })}
    </group>
  );
};

const Avion: React.FC<{ t: number; dur: number }> = ({ t, dur }) => {
  const x = interpolate(t, [0, Math.max(dur, 2)], [-2.5, 2.5], { easing: Easing.inOut(Easing.sin) });
  return (
    <group>
      <Nube p={[-3, 3.2, -4]} s={1.1} /><Nube p={[3.5, 4.2, -6]} s={1.4} /><Nube p={[0.5, 2.4, -2]} s={0.7} />
      <group position={[x, 3.2 + Math.sin(t * 1.3) * 0.15, 0]} rotation={[0, Math.PI / 2, Math.sin(t * 1.3) * 0.06]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.32, 2.6, 8, 20]} />{suave("#f8fafc", 0.35)}</mesh>
        {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[0.31, 0.08, -0.8 + i * 0.3]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.06, 12]} /><meshStandardMaterial color="#1e3a8a" /></mesh>)}
        <mesh position={[0, 0.1, 1.55]} rotation={[0.3, 0, 0]}><sphereGeometry args={[0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#1e3a8a" /></mesh>
        <Caja p={[0, -0.05, 0.1]} s={[3.6, 0.07, 0.6]} c="#2563eb" />
        <Caja p={[0, 0.05, -1.5]} s={[1.3, 0.05, 0.35]} c="#2563eb" />
        <Caja p={[0, 0.5, -1.55]} s={[0.05, 0.8, 0.45]} c="#dc2626" rot={[-0.3, 0, 0]} />
        {[-1, 1].map((l) => (
          <group key={l} position={[l * 0.9, -0.25, 0.15]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.13, 0.13, 0.5, 14]} />{suave("#94a3b8")}</mesh>
            <mesh position={[0, 0, 0.27]} rotation={[0, 0, t * 40]}><boxGeometry args={[0.5, 0.04, 0.02]} /><meshStandardMaterial color="#334155" /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

const Barco: React.FC<{ t: number }> = ({ t }) => (
  <group position={[0, 0.1 + Math.sin(t * 1.4) * 0.06, 0]} rotation={[Math.sin(t * 1.1) * 0.03, 0.5, Math.sin(t * 1.4) * 0.04]}>
    <Caja p={[0, 0.35, 0]} s={[1.3, 0.7, 3.4]} c="#1e3a8a" />
    <Caja p={[0, 0.72, 0]} s={[1.32, 0.06, 3.42]} c="#ef4444" />
    <mesh position={[0, 0.35, 2.05]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 1]}><cylinderGeometry args={[0.001, 0.92, 0.7, 4]} /><meshStandardMaterial color="#1e3a8a" /></mesh>
    <Caja p={[0, 1.1, -0.4]} s={[1.0, 0.7, 1.6]} c="#f8fafc" />
    {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[0.505, 1.15, -1.0 + i * 0.3]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.08, 12]} /><meshStandardMaterial color="#1e40af" /></mesh>)}
    <Caja p={[0, 1.6, -0.6]} s={[0.8, 0.35, 0.8]} c="#f8fafc" />
    <mesh position={[0, 2.15, -0.2]}><cylinderGeometry args={[0.2, 0.24, 0.9, 16]} />{suave("#f59e0b")}</mesh>
    <mesh position={[0, 2.56, -0.2]}><cylinderGeometry args={[0.21, 0.21, 0.12, 16]} />{suave("#111827")}</mesh>
    {Array.from({ length: 6 }, (_, i) => {
      const f = (t * 0.5 + i / 6) % 1;
      return <mesh key={i} position={[0, 2.7 + f * 1.6, -0.2 - f * 1.2]} scale={0.18 + f * 0.35}>
        <sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#d1d5db" transparent opacity={0.7 * (1 - f)} depthWrite={false} />
      </mesh>;
    })}
  </group>
);

const Rueda: React.FC<{ p: V3; r: number; t: number; vel: number }> = ({ p, r, t, vel }) => (
  <group position={p} rotation={[0, 0, -t * vel]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r, r, 0.12, 18]} />{suave("#1f2937")}</mesh>
    <mesh position={[0, 0, 0.065]}><boxGeometry args={[r * 1.6, 0.05, 0.01]} /><meshStandardMaterial color="#9ca3af" /></mesh>
  </group>
);

const Tren: React.FC<{ t: number }> = ({ t }) => {
  const x = ((t * 1.2 + 5.5) % 14) - 7;
  return (
    <group>
      {[-0.35, 0.35].map((z) => <Caja key={z} p={[0, 0.06, z]} s={[30, 0.06, 0.06]} c="#6b7280" />)}
      {Array.from({ length: 30 }, (_, i) => <Caja key={i} p={[-15 + i, 0.02, 0]} s={[0.15, 0.04, 1]} c="#7c4a2a" />)}
      <group position={[x, 0, 0]}>
        <mesh position={[0.3, 0.75, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.4, 0.4, 1.6, 20]} />{suave("#1f2937", 0.4)}</mesh>
        <Caja p={[-0.75, 0.95, 0]} s={[0.7, 1.1, 0.95]} c="#dc2626" />
        <Caja p={[-0.75, 1.55, 0]} s={[0.85, 0.1, 1.05]} c="#111827" />
        <mesh position={[0.75, 1.35, 0]}><cylinderGeometry args={[0.14, 0.1, 0.5, 12]} />{suave("#111827")}</mesh>
        <mesh position={[1.12, 0.75, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.12, 0.12, 0.05, 14]} /><meshBasicMaterial color="#fde68a" /></mesh>
        {[-0.8, -0.2, 0.4, 0.9].map((wx) => [-0.45, 0.45].map((z) => <Rueda key={`${wx}${z}`} p={[wx, 0.3, z]} r={0.26} t={t} vel={4.6} />))}
        {Array.from({ length: 6 }, (_, i) => {
          const f = (t * 0.9 + i / 6) % 1;
          return <mesh key={i} position={[0.75 - f * 1.6, 1.7 + f * 1.4, 0]} scale={0.15 + f * 0.4}>
            <sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#e5e7eb" transparent opacity={0.75 * (1 - f)} depthWrite={false} />
          </mesh>;
        })}
        {[0, 1].map((k) => (
          <group key={k} position={[-2.1 - k * 1.7, 0, 0]}>
            <Caja p={[0, 0.85, 0]} s={[1.5, 0.9, 0.95]} c={k ? "#2563eb" : "#16a34a"} />
            {[-0.45, 0.45].map((wx) => [-0.45, 0.45].map((z) => <Rueda key={`${wx}${z}`} p={[wx, 0.25, z]} r={0.2} t={t} vel={6} />))}
          </group>
        ))}
      </group>
    </group>
  );
};

const Auto: React.FC<{ t: number }> = ({ t }) => {
  const x = ((t * 1.8 + 4.5) % 12) - 6;
  return (
    <group>
      <Caja p={[0, 0.02, 0]} s={[30, 0.03, 1.8]} c="#4b5563" />
      {Array.from({ length: 15 }, (_, i) => <Caja key={i} p={[-14 + i * 2, 0.04, 0]} s={[0.8, 0.01, 0.08]} c="#f8fafc" />)}
      <group position={[x, 0, 0.2]}>
        <Caja p={[0, 0.45, 0]} s={[1.9, 0.45, 0.95]} c="#ef4444" />
        <Caja p={[-0.15, 0.85, 0]} s={[1.0, 0.4, 0.85]} c="#ef4444" />
        <Caja p={[0.36, 0.85, 0]} s={[0.04, 0.32, 0.78]} c="#93c5fd" rot={[0, 0, -0.4]} />
        {[-0.15].map((x2) => [-0.43, 0.43].map((z) => <Caja key={z} p={[x2, 0.87, z]} s={[0.8, 0.28, 0.02]} c="#93c5fd" />))}
        <mesh position={[0.96, 0.5, 0.3]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.08, 12]} /><meshBasicMaterial color="#fef9c3" /></mesh>
        <mesh position={[0.96, 0.5, -0.3]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.08, 12]} /><meshBasicMaterial color="#fef9c3" /></mesh>
        {[-0.6, 0.6].map((wx) => [-0.5, 0.5].map((z) => <Rueda key={`${wx}${z}`} p={[wx, 0.24, z]} r={0.24} t={t} vel={7.5} />))}
      </group>
    </group>
  );
};

const Molino: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh position={[0, 1.5, 0]} castShadow><cylinderGeometry args={[0.6, 0.95, 3, 8]} />{low("#b45309")}</mesh>
    <mesh position={[0, 3.25, 0]} castShadow><coneGeometry args={[0.85, 0.9, 8]} />{low("#374151")}</mesh>
    <Caja p={[0, 0.5, 0.92]} s={[0.45, 0.8, 0.1]} c="#5b3a1e" />
    {[1.5, 2.3].map((y) => <Caja key={y} p={[0, y, 0.82]} s={[0.3, 0.3, 0.1]} c="#fde68a" />)}
    <group position={[0, 2.9, 0.85]} rotation={[0, 0, t * 1.4]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.12, 0.12, 0.25, 12]} />{suave("#1f2937")}</mesh>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
          <Caja p={[0, 1.15, 0.1]} s={[0.06, 2.2, 0.06]} c="#5b3a1e" />
          <Caja p={[0.22, 1.35, 0.1]} s={[0.4, 1.6, 0.02]} c="#f5f0e6" />
        </group>
      ))}
    </group>
  </group>
);

const Muralla: React.FC = () => {
  const tramo = (x: number) => Math.sin(x * 0.55) * 0.9 + 0.9;
  return (
    <group>
      {Array.from({ length: 24 }, (_, i) => {
        const x = -7 + i * 0.6, y = tramo(x), y2 = tramo(x + 0.6);
        const z = -1 + Math.sin(x * 0.3) * 1.5;
        return (
          <group key={i}>
            <mesh position={[x + 0.3, y / 2 + 0.05, z]} rotation={[0, 0, Math.atan2(y2 - y, 0.6)]} castShadow>
              <boxGeometry args={[0.66, y + 0.6, 0.5]} />{low("#c8b28a")}
            </mesh>
            {i % 2 === 0 && <Caja p={[x + 0.3, y + 0.42, z + 0.2]} s={[0.15, 0.18, 0.1]} c="#b49c74" />}
            {i % 6 === 3 && <Caja p={[x + 0.3, y + 0.75, z]} s={[0.8, 1.4, 0.8]} c="#b8a07a" />}
          </group>
        );
      })}
      {[[-5, -5, 3], [1, -7, 4], [6, -5, 3]].map(([x, z, h], i) => (
        <mesh key={i} position={[x, 0, z]} scale={[h, h * 0.55, h]}><sphereGeometry args={[1, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />{low("#5f8f3e")}</mesh>
      ))}
    </group>
  );
};

const TorreReloj: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Caja p={[0, 2, 0]} s={[1.1, 4, 1.1]} c="#c9a96e" />
    {Array.from({ length: 8 }, (_, i) => <Caja key={i} p={[0, 0.4 + i * 0.45, 0.56]} s={[0.12, 0.3, 0.02]} c="#8a6d3b" />)}
    <Caja p={[0, 4.35, 0]} s={[1.3, 0.7, 1.3]} c="#c9a96e" />
    <mesh position={[0, 4.35, 0.66]}><circleGeometry args={[0.5, 32]} /><meshStandardMaterial color="#fff8e1" /></mesh>
    <mesh position={[0, 4.35, 0.665]}><ringGeometry args={[0.47, 0.52, 32]} /><meshStandardMaterial color="#1f2937" /></mesh>
    <group position={[0, 4.35, 0.68]}>
      <group rotation={[0, 0, -t * 0.4]}><mesh position={[0, 0.17, 0]}><boxGeometry args={[0.04, 0.34, 0.01]} /><meshStandardMaterial color="#111" /></mesh></group>
      <group rotation={[0, 0, -t * 3]}><mesh position={[0, 0.22, 0]}><boxGeometry args={[0.025, 0.44, 0.01]} /><meshStandardMaterial color="#111" /></mesh></group>
    </group>
    <mesh position={[0, 5.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.95, 1.3, 4]} />{low("#3f6f5a")}</mesh>
    <mesh position={[0, 6.05, 0]}><cylinderGeometry args={[0.02, 0.03, 0.3, 6]} /><meshStandardMaterial color="#facc15" metalness={0.6} /></mesh>
  </group>
);

const Globo: React.FC<{ t: number; dur: number }> = ({ t, dur }) => {
  const y = interpolate(t, [0, Math.max(dur, 2)], [0.2, 1.6], { easing: Easing.inOut(Easing.sin) });
  const colores = ["#ef4444", "#facc15", "#3b82f6", "#22c55e", "#f97316", "#a855f7"];
  return (
    <group position={[0, y, 0]} rotation={[0, t * 0.2, Math.sin(t) * 0.03]}>
      {colores.map((c, i) => (
        <mesh key={i} position={[0, 2.9, 0]} scale={[1, 1.15, 1]} castShadow>
          <sphereGeometry args={[1.25, 12, 20, (i / 6) * Math.PI * 2, Math.PI / 3]} />{suave(c, 0.5)}
        </mesh>
      ))}
      <mesh position={[0, 1.55, 0]}><cylinderGeometry args={[0.55, 0.25, 0.6, 12, 1, true]} />
        <meshStandardMaterial color="#ef4444" side={THREE.DoubleSide} /></mesh>
      {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z], i) => (
        <Viga key={i} a={[x * 0.22, 0.75, z * 0.22]} b={[x * 0.3, 1.3, z * 0.3]} g={0.015} c="#6b4f2a" />
      ))}
      <Caja p={[0, 0.5, 0]} s={[0.55, 0.45, 0.55]} c="#a16207" />
      <mesh position={[0, 1.15, 0]}><coneGeometry args={[0.1, 0.25 + Math.sin(t * 12) * 0.05, 8]} /><meshBasicMaterial color="#fb923c" toneMapped={false} /></mesh>
    </group>
  );
};

const Iglu: React.FC = () => (
  <group>
    <mesh position={[0, 0, 0]} castShadow receiveShadow><sphereGeometry args={[1.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />{suave("#f8fbff", 0.7)}</mesh>
    {[0.35, 0.7, 1.05, 1.35].map((y) => (
      <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[Math.sqrt(1.6 ** 2 - y ** 2) + 0.005, 0.015, 6, 40]} />{suave("#cbd9e8")}</mesh>
    ))}
    <mesh position={[0, 0, 1.5]} rotation={[0, 0, 0]}><cylinderGeometry args={[0.6, 0.6, 1, 20, 1, false, -Math.PI / 2, Math.PI]} />{suave("#f1f6fc", 0.7)}</mesh>
    <mesh position={[0, 0.3, 2.0]}><circleGeometry args={[0.38, 20, 0, Math.PI]} /><meshStandardMaterial color="#1e293b" /></mesh>
  </group>
);

const Moai: React.FC<{ p: V3; s?: number; r?: number }> = ({ p, s = 1, r = 0 }) => {
  const c = "#5b5550";
  return (
    <group position={p} scale={s} rotation={[0, r, 0]}>
      <Caja p={[0, 0.9, 0]} s={[0.9, 1.8, 0.7]} c={c} />
      <Caja p={[0, 2.35, 0.05]} s={[0.95, 1.4, 0.8]} c={c} />
      <Caja p={[0, 2.75, 0.42]} s={[0.9, 0.18, 0.12]} c="#4a4440" />
      <mesh position={[0, 2.4, 0.5]} rotation={[0.15, 0, 0]}><boxGeometry args={[0.22, 0.75, 0.22]} />{low("#504a45")}</mesh>
      <Caja p={[0, 1.85, 0.43]} s={[0.55, 0.08, 0.08]} c="#3f3a36" />
      {[-1, 1].map((l) => <Caja key={l} p={[l * 0.5, 2.3, 0]} s={[0.12, 0.9, 0.25]} c="#504a45" />)}
      <Caja p={[0, 3.1, 0]} s={[0.75, 0.3, 0.65]} c="#9a4a32" />
    </group>
  );
};

const MoaiGrupo: React.FC = () => (
  <group>
    <Caja p={[0, 0.2, -0.3]} s={[6, 0.4, 1.4]} c="#6b6560" />
    <Moai p={[-1.8, 0.4, -0.3]} s={0.9} /><Moai p={[0, 0.4, -0.3]} s={1.05} /><Moai p={[1.8, 0.4, -0.3]} s={0.95} />
  </group>
);

/** Cómo es el suelo y el cielo según lo que se muestra. */
const FONDOS: Record<string, { cielo: [number, string][]; suelo: string; agua?: boolean }> = {
  pasto: { cielo: [[0, "#2f8fe6"], [0.35, "#8fd0fa"], [0.5, "#e2f3ff"], [1, "#e2f3ff"]], suelo: "#7fbf5c" },
  arena: { cielo: [[0, "#3b8fd9"], [0.35, "#a6d4f2"], [0.5, "#fbefd7"], [1, "#fbefd7"]], suelo: "#e8c88e" },
  nieve: { cielo: [[0, "#5aa7e0"], [0.35, "#bfe0f7"], [0.5, "#f0f8ff"], [1, "#f0f8ff"]], suelo: "#f4f8fc" },
  agua: { cielo: [[0, "#2f8fe6"], [0.35, "#8fd0fa"], [0.5, "#e2f3ff"], [1, "#e2f3ff"]], suelo: "#d9c79a", agua: true },
  ciudad: { cielo: [[0, "#3d7fd6"], [0.35, "#9cc9f0"], [0.5, "#e8f1fa"], [1, "#e8f1fa"]], suelo: "#9ca3af" },
};
const FONDO_DE: Record<Estructura, keyof typeof FONDOS> = {
  torre_eiffel: "pasto", piramide: "arena", puente: "agua", faro: "agua", rascacielos: "ciudad", cohete: "arena",
  avion: "pasto", barco: "agua", tren: "pasto", auto: "pasto", molino: "pasto", muralla: "pasto",
  torre_reloj: "ciudad", globo: "pasto", iglu: "nieve", moai: "pasto",
};
/** Tamaño y posición para que todas llenen el cuadro parecido. */
const ENCUADRE: Partial<Record<Estructura, { s: number; p?: V3 }>> = {
  torre_eiffel: { s: 1.05 }, piramide: { s: 1, p: [0.6, 0, -2] }, puente: { s: 0.85, p: [0.3, 0, -1.5] },
  rascacielos: { s: 0.85, p: [0.5, 0, -1] }, tren: { s: 1, p: [0, 0, 0] }, auto: { s: 1.1, p: [0, 0, 0.3] },
  avion: { s: 1 }, muralla: { s: 0.7, p: [0.5, 0, -2.5] }, torre_reloj: { s: 0.8 }, globo: { s: 0.95 }, iglu: { s: 1.15 },
  moai: { s: 0.8, p: [0.4, 0, -1.5] }, barco: { s: 1.1, p: [0.6, 0, -0.6] },
};

export const EscenaEstructura: React.FC<PropsEscena> = ({ t, dur, boca, toma }) => {
  const e: Estructura = toma.estructura ?? "torre_eiffel";
  const f = FONDOS[FONDO_DE[e]];
  const enc = ENCUADRE[e] ?? { s: 1 };
  const k = suaveS(entre(t, 0, dur));
  const r = useMemo(() => azar(e.length * 17), [e]);
  const deco = useMemo(() => Array.from({ length: 14 }, () => [(r() - 0.5) * 22, -6 - r() * 14, r()]), [r]);
  const giro = -0.35 + 0.5 * k; // la cámara da media vuelta lenta alrededor
  const dist = 10.5 - 1.2 * k;
  // el personaje y el animal siguen el encuadre de la cámara (adelante, a la izquierda y a la derecha)
  const cerca = dist - 6.6;
  const alLado = (lado: number): V3 => [
    Math.sin(giro) * cerca + Math.cos(giro) * 0.8 * lado, 0, Math.cos(giro) * cerca - Math.sin(giro) * 0.8 * lado];
  return (
    <>
      <Camara pos={[Math.sin(giro) * dist, 1.6, Math.cos(giro) * dist]} mira={[0.3, 1.85, -0.8]} fov={44} t={t} />
      <Cielo paradas={f.cielo} />
      <fog attach="fog" args={[f.cielo[2][1], 24, 70]} />
      <hemisphereLight args={["#ffffff", f.suelo, 0.95]} />
      <directionalLight position={[6, 10, 7]} intensity={2.6} color="#fff4e0" castShadow shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={6}
        shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={11} shadow-camera-bottom={-11} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[70, 64]} />{suave(f.suelo, 1)}</mesh>
      {f.agua && (
        <group position={[0, 0, -2]}>
          <Agua t={t} radio={30} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.6, 0.04, 4.6]}><circleGeometry args={[2.4, 32]} />{suave("#d9c79a", 1)}</mesh>
        </group>
      )}
      {FONDO_DE[e] === "pasto" && deco.map(([x, z, v], i) => (
        <group key={i} position={[x, 0, z]} scale={0.8 + v}>
          <mesh position={[0, 0.6, 0]} castShadow><coneGeometry args={[0.5, 1.4, 6]} />{low(v > 0.5 ? "#2f8a3f" : "#3f9b4f")}</mesh>
          <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.08, 0.1, 0.25, 6]} />{low("#6b4423")}</mesh>
        </group>
      ))}
      {FONDO_DE[e] === "ciudad" && deco.map(([x, z, v], i) => (
        <mesh key={i} position={[x, 1 + v * 2, z - 6]} castShadow><boxGeometry args={[1.2, 2 + v * 4, 1.2]} />{suave(v > 0.5 ? "#b6c4d4" : "#cfd8e3")}</mesh>
      ))}
      {FONDO_DE[e] === "nieve" && deco.slice(0, 8).map(([x, z, v], i) => (
        <mesh key={i} position={[x, 0, z - 4]} scale={[2 + v * 2, 1 + v * 2, 2]}><sphereGeometry args={[1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />{suave("#e8f1fb")}</mesh>
      ))}

      <group position={enc.p ?? [0.5, 0, -1]} scale={enc.s}>
        {e === "torre_eiffel" && <TorreEiffel />}
        {e === "piramide" && <Piramide />}
        {e === "puente" && <Puente t={t} />}
        {e === "faro" && <Faro t={t} />}
        {e === "rascacielos" && <Rascacielos t={t} />}
        {e === "cohete" && <Cohete t={t} dur={dur} />}
        {e === "avion" && <Avion t={t} dur={dur} />}
        {e === "barco" && <Barco t={t} />}
        {e === "tren" && <Tren t={t} />}
        {e === "auto" && <Auto t={t} />}
        {e === "molino" && <Molino t={t} />}
        {e === "muralla" && <Muralla />}
        {e === "torre_reloj" && <TorreReloj t={t} />}
        {e === "globo" && <Globo t={t} dur={dur} />}
        {e === "iglu" && <Iglu />}
        {e === "moai" && <MoaiGrupo />}
      </group>

      {toma.animal && <Animal nombre={toma.animal} t={t} position={alLado(1)} rotation={[0, giro - 0.5, 0]} scale={0.8} />}
      {toma.pompon !== false && (
        <Personaje3D position={alLado(-1)} rotation={[0, giro, 0]} scale={0.55} pose={{
          boca, parpadeo: PARPADEO(t), cejas: 0.5, giro: 0.4,
          saludo: interpolate(t, [0.3, 0.7], [0, 0.6], { ...clamp, easing: Easing.inOut(Easing.cubic) }), saludoFase: Math.PI / 2 + Math.sin(t * 3) * 0.25,
        }} />
      )}
    </>
  );
};

export type { ThreeElements };

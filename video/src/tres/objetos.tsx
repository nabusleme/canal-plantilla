/**
 * Objetos chicos para mostrar de cerca (sobre la mesa): frutas, una ampolleta, un reloj...
 * Miden ~0.5 unidades y se apoyan en y = 0.
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";

export type NombreObjeto = "trompo" | "banana" | "fresa" | "manzana" | "uva" | "tomate" | "ampolleta" | "reloj" | "huevo" | "diamante"
  | "libro" | "lupa" | "iman" | "pila" | "planta" | "celular" | "hielo" | "moneda" | "vela" | "taza" | "lapiz" | "pelota" | "chocolate" | "miel";

const M: React.FC<{ c: string; r?: number }> = ({ c, r = 0.5 }) => <meshStandardMaterial color={c} roughness={r} />;

const Banana: React.FC = () => {
  const puntos = useMemo(() => Array.from({ length: 13 }, (_, i) => {
    const k = i / 12, a = -0.9 + k * 1.8;
    return [Math.sin(a) * 0.45, 0.1 + (1 - Math.cos(a)) * 0.42, 0, 0.035 + Math.sin(k * Math.PI) * 0.075] as const;
  }), []);
  return (
    <group rotation={[0, 0, 0]}>
      {puntos.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <sphereGeometry args={[r, 16, 12]} /><M c={i === 0 || i === 12 ? "#5b4a2a" : "#facc15"} r={0.45} />
        </mesh>
      ))}
    </group>
  );
};

const Fresa: React.FC = () => {
  const geo = useMemo(() => new THREE.LatheGeometry(
    [[0.001, 0], [0.04, 0.03], [0.1, 0.12], [0.17, 0.26], [0.2, 0.36], [0.17, 0.43], [0.08, 0.46], [0.001, 0.465]].map(([x, y]) => new THREE.Vector2(x, y)), 32), []);
  const semillas = useMemo(() => Array.from({ length: 40 }, (_, i) => {
    const y = 0.06 + (i % 8) * 0.045, a = i * 2.4;
    const rad = Math.min(0.205, 0.02 + y * 0.6);
    return [Math.cos(a) * rad, y, Math.sin(a) * rad] as const;
  }), []);
  return (
    <group>
      <mesh geometry={geo} castShadow><meshPhysicalMaterial color="#e11d48" roughness={0.3} clearcoat={0.6} /></mesh>
      {semillas.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}><sphereGeometry args={[0.012, 6, 5]} /><M c="#fde047" /></mesh>
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[0, 0.45, 0]} rotation={[1.2, (i / 6) * Math.PI * 2, 0]} scale={[0.05, 0.012, 0.12]}>
          <sphereGeometry args={[1, 10, 8]} /><M c="#16a34a" />
        </mesh>
      ))}
    </group>
  );
};

const Redonda: React.FC<{ color: string; r?: number; hoja?: boolean; tallo?: string }> = ({ color, r = 0.24, hoja = true, tallo = "#6b4a2a" }) => (
  <group>
    <mesh position={[0, r, 0]} scale={[1, 0.92, 1]} castShadow><sphereGeometry args={[r, 32, 24]} /><meshPhysicalMaterial color={color} roughness={0.35} clearcoat={0.5} /></mesh>
    <mesh position={[0, r * 1.95, 0]}><cylinderGeometry args={[0.012, 0.015, 0.1, 6]} /><M c={tallo} /></mesh>
    {hoja && <mesh position={[0.06, r * 2.0, 0]} rotation={[0, 0, -0.7]} scale={[0.08, 0.012, 0.04]}><sphereGeometry args={[1, 10, 8]} /><M c="#16a34a" /></mesh>}
  </group>
);

const Uva: React.FC = () => {
  const granos = useMemo(() => {
    const res: [number, number, number][] = [];
    for (let fila = 0; fila < 5; fila++) {
      const n = 5 - fila, y = 0.5 - fila * 0.1;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + fila;
        const rad = n === 1 ? 0 : 0.04 * n;
        res.push([Math.cos(a) * rad, y, Math.sin(a) * rad]);
      }
    }
    return res;
  }, []);
  return (
    <group>
      {granos.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} castShadow><sphereGeometry args={[0.065, 18, 14]} /><meshPhysicalMaterial color="#7e22ce" roughness={0.25} clearcoat={0.7} /></mesh>
      ))}
      <mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.012, 0.012, 0.12, 6]} /><M c="#6b4a2a" /></mesh>
    </group>
  );
};

const Ampolleta: React.FC<{ t: number }> = ({ t }) => {
  const brillo = 0.7 + 0.3 * Math.sin(t * 4);
  return (
    <group>
      <mesh position={[0, 0.06, 0]} castShadow><cylinderGeometry args={[0.07, 0.08, 0.12, 20]} /><meshStandardMaterial color="#9ca3af" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[0, 0.3, 0]} scale={[1, 1.15, 1]}>
        <sphereGeometry args={[0.18, 32, 24]} />
        <meshPhysicalMaterial color="#fff7cc" emissive="#fde68a" emissiveIntensity={1.2 * brillo} transparent opacity={0.85} roughness={0.1} />
      </mesh>
      <pointLight position={[0, 0.3, 0]} intensity={2.5 * brillo} color="#fde68a" distance={4} />
    </group>
  );
};

const Reloj: React.FC<{ t: number }> = ({ t }) => (
  <group position={[0, 0.3, 0]} rotation={[0, 0, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.3, 0.3, 0.08, 40]} /><meshStandardMaterial color="#ef4444" roughness={0.4} /></mesh>
    <mesh position={[0, 0, 0.041]}><circleGeometry args={[0.26, 40]} /><M c="#ffffff" /></mesh>
    {Array.from({ length: 12 }, (_, i) => (
      <mesh key={i} position={[Math.sin((i / 12) * Math.PI * 2) * 0.21, Math.cos((i / 12) * Math.PI * 2) * 0.21, 0.045]}>
        <boxGeometry args={[0.015, 0.04, 0.005]} /><M c="#1f2937" />
      </mesh>
    ))}
    <mesh position={[0, 0, 0.05]} rotation={[0, 0, -t * 2]}><boxGeometry args={[0.012, 0.36, 0.005]} /><M c="#1f2937" /></mesh>
    <mesh position={[0, 0, 0.052]} rotation={[0, 0, -t * 0.25]}><boxGeometry args={[0.02, 0.22, 0.005]} /><M c="#1f2937" /></mesh>
    {[-1, 1].map((l) => (
      <mesh key={l} position={[l * 0.18, 0.3, 0]}><sphereGeometry args={[0.07, 16, 12]} /><meshStandardMaterial color="#facc15" metalness={0.6} roughness={0.3} /></mesh>
    ))}
    {[-1, 1].map((l) => (
      <mesh key={l} position={[l * 0.17, -0.3, 0]}><cylinderGeometry args={[0.02, 0.03, 0.08, 8]} /><M c="#1f2937" /></mesh>
    ))}
  </group>
);

const Huevo: React.FC = () => (
  <mesh position={[0, 0.25, 0]} scale={[0.19, 0.25, 0.19]} castShadow><sphereGeometry args={[1, 32, 24]} /><meshPhysicalMaterial color="#f5e6d3" roughness={0.6} /></mesh>
);

const Diamante: React.FC<{ t: number }> = ({ t }) => (
  <group position={[0, 0.25, 0]} rotation={[0, t * 0.8, 0]}>
    <mesh position={[0, 0.06, 0]} castShadow><cylinderGeometry args={[0.15, 0.25, 0.12, 8]} />
      <meshPhysicalMaterial color="#e0f2fe" roughness={0} metalness={0.1} clearcoat={1} flatShading emissive="#7dd3fc" emissiveIntensity={0.25} /></mesh>
    <mesh position={[0, -0.12, 0]} rotation={[Math.PI, 0, 0]} castShadow><coneGeometry args={[0.25, 0.25, 8]} />
      <meshPhysicalMaterial color="#e0f2fe" roughness={0} clearcoat={1} flatShading emissive="#7dd3fc" emissiveIntensity={0.25} /></mesh>
  </group>
);

export function texturaRayas(colores: string[]) {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 512;
  const ctx = c.getContext("2d")!;
  const h = 512 / colores.length;
  colores.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(0, i * h, 64, h); });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Trompo que gira rápido y se va frenando (más tambaleo al final). */
export const Trompo: React.FC<{ t: number; dur: number }> = ({ t, dur }) => {
  const geo = useMemo(() => new THREE.LatheGeometry(
    [[0.001, 0], [0.04, 0.04], [0.16, 0.2], [0.33, 0.38], [0.4, 0.48], [0.38, 0.55], [0.22, 0.6], [0.07, 0.63], [0.06, 0.78], [0.001, 0.8]]
      .map(([x, y]) => new THREE.Vector2(x, y)), 48), []);
  const rayas = useMemo(() => texturaRayas(["#9a6a3a", "#ef4444", "#fff3d6", "#2563eb", "#fff3d6", "#ef4444", "#facc15", "#9a6a3a", "#9a6a3a"]), []);
  const kFreno = 2.2 / Math.max(dur, 1);
  const angulo = (40 / kFreno) * (1 - Math.exp(-kFreno * t));
  const lento = Math.min(1, t / Math.max(dur, 0.1));
  return (
    <group rotation={[0, t * (2.5 + 2 * lento), 0]}>
      <group rotation={[0, 0, 0.04 + 0.32 * lento * lento]}>
        <mesh geometry={geo} rotation={[0, angulo, 0]} castShadow>
          <meshPhysicalMaterial map={rayas} roughness={0.35} clearcoat={0.8} />
        </mesh>
      </group>
    </group>
  );
};

/** Un objeto apoyado en y = 0. Los que no giran solos dan vueltas lentas para lucirse. */
// ---------- más objetos ----------

const C: React.FC<{ p: [number, number, number]; s: [number, number, number]; c: string; r?: number; rot?: [number, number, number]; e?: string }> = ({ p, s, c, r = 0.5, rot, e }) => (
  <mesh position={p} rotation={rot} castShadow><boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={r} emissive={e ?? "#000000"} emissiveIntensity={e ? 0.6 : 0} /></mesh>
);

const Libro: React.FC<{ t: number }> = ({ t }) => {
  const abre = Math.min(1, t / 1.2) * 0.9;
  return (
    <group position={[0, 0.22, 0.05]} rotation={[1.05, 0, 0]}>
      {[-1, 1].map((l) => (
        <group key={l} rotation={[0, 0, l * (Math.PI / 2 - abre * (Math.PI / 2 - 0.12)) * 0 + (l > 0 ? -abre * 0.25 : abre * 0.25)]}>
          <C p={[l * 0.17, 0.02, 0]} s={[0.34, 0.04, 0.46]} c="#1d4ed8" />
          <C p={[l * 0.165, 0.05, 0]} s={[0.32, 0.03, 0.44]} c="#fefce8" />
          {[0, 1, 2, 3].map((i) => <C key={i} p={[l * 0.17, 0.067, -0.12 + i * 0.08]} s={[0.24, 0.004, 0.012]} c="#94a3b8" />)}
        </group>
      ))}
    </group>
  );
};

const Lupa: React.FC<{ t: number }> = ({ t }) => (
  // apoyada sobre la mesa (de pie sobre el mango parecía flotar): acostada, apenas inclinada, girando lento
  <group rotation={[0, Math.sin(t * 0.8) * 0.5, 0]}>
  <group position={[0, 0.06, 0.12]} rotation={[-Math.PI / 2 + 0.22, 0, 0]}>
    <mesh><torusGeometry args={[0.17, 0.025, 12, 32]} /><M c="#1f2937" r={0.3} /></mesh>
    <mesh><circleGeometry args={[0.16, 32]} /><meshPhysicalMaterial color="#dbeafe" transparent opacity={0.35} roughness={0} clearcoat={1} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, -0.33, 0]}><cylinderGeometry args={[0.03, 0.035, 0.32, 12]} /><M c="#92400e" /></mesh>
  </group>
  </group>
);

const Iman: React.FC = () => (
  <group position={[0, 0.25, 0]} rotation={[0, 0, Math.PI]}>
    <mesh><torusGeometry args={[0.15, 0.06, 12, 24, Math.PI]} /><M c="#dc2626" r={0.35} /></mesh>
    {[-1, 1].map((l) => <C key={l} p={[l * 0.15, -0.08, 0]} s={[0.12, 0.16, 0.12]} c="#dc2626" r={0.35} />)}
    {[-1, 1].map((l) => <C key={l} p={[l * 0.15, -0.19, 0]} s={[0.125, 0.07, 0.125]} c="#d1d5db" r={0.2} />)}
  </group>
);

const Pila: React.FC = () => (
  <group>
    <mesh position={[0, 0.2, 0]} castShadow><cylinderGeometry args={[0.1, 0.1, 0.4, 24]} /><M c="#111827" r={0.3} /></mesh>
    <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.101, 0.101, 0.2, 24]} /><M c="#f59e0b" r={0.3} /></mesh>
    <mesh position={[0, 0.42, 0]}><cylinderGeometry args={[0.035, 0.035, 0.04, 12]} /><meshStandardMaterial color="#d1d5db" metalness={0.8} roughness={0.2} /></mesh>
  </group>
);

const Planta: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh position={[0, 0.11, 0]} castShadow><cylinderGeometry args={[0.15, 0.11, 0.22, 20]} /><M c="#c2410c" /></mesh>
    <mesh position={[0, 0.215, 0]}><cylinderGeometry args={[0.135, 0.135, 0.02, 20]} /><M c="#4a2e1a" r={1} /></mesh>
    {Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2;
      return <mesh key={i} position={[Math.cos(a) * 0.07, 0.36, Math.sin(a) * 0.07]} rotation={[Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7 + Math.sin(t * 1.5 + i) * 0.05]} scale={[0.06, 0.18, 0.02]}>
        <sphereGeometry args={[1, 12, 8]} /><M c={i % 2 ? "#16a34a" : "#22c55e"} />
      </mesh>;
    })}
  </group>
);

const Celular: React.FC<{ t: number }> = ({ t }) => (
  <group position={[0, 0.3, 0.05]} rotation={[-0.2, -0.35, 0]} scale={1.1}>
    <C p={[0, 0, 0]} s={[0.28, 0.56, 0.03]} c="#111827" r={0.2} />
    <C p={[0, 0, 0.017]} s={[0.25, 0.5, 0.005]} c="#1e3a8a" e={Math.sin(t * 2) > -0.5 ? "#3b82f6" : undefined} />
    {[0, 1, 2].map((i) => <C key={i} p={[0, 0.12 - i * 0.1, 0.021]} s={[0.18, 0.05, 0.003]} c="#93c5fd" />)}
  </group>
);

const Hielo: React.FC = () => (
  <group>
    {[[0, 0, 0], [0.2, 0, 0.12], [0.08, 0.16, 0.05]].map(([x, y, z], i) => (
      <mesh key={i} position={[x - 0.08, 0.08 + y, z]} rotation={[0.2 * i, 0.5 * i, 0.1]} castShadow>
        <boxGeometry args={[0.16, 0.16, 0.16]} />
        <meshPhysicalMaterial color="#bae6fd" emissive="#7dd3fc" emissiveIntensity={0.25} roughness={0.05} clearcoat={1} transparent opacity={0.8} />
      </mesh>
    ))}
  </group>
);

const Moneda: React.FC<{ t: number }> = ({ t }) => (
  <group position={[0, 0.21, 0]}>
    <group rotation={[0, t * 2, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.03, 32]} /><meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.25} /></mesh>
      <mesh position={[0, 0, 0.016]}><ringGeometry args={[0.14, 0.16, 32]} /><meshStandardMaterial color="#d97706" metalness={0.8} roughness={0.3} /></mesh>
    </group>
  </group>
);

const Vela: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh position={[0, 0.17, 0]} castShadow><cylinderGeometry args={[0.07, 0.07, 0.34, 20]} /><M c="#fef3c7" /></mesh>
    <mesh position={[0, 0.37, 0]}><cylinderGeometry args={[0.005, 0.005, 0.05, 4]} /><M c="#1f2937" /></mesh>
    <mesh position={[0, 0.43, 0]} scale={[1, 1.6 + Math.sin(t * 13) * 0.15, 1]}><sphereGeometry args={[0.03, 10, 8]} /><meshBasicMaterial color="#fbbf24" toneMapped={false} /></mesh>
    <pointLight position={[0, 0.45, 0]} intensity={0.6} distance={1.5} color="#ffb347" />
  </group>
);

const Taza: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh position={[0, 0.15, 0]} castShadow><cylinderGeometry args={[0.15, 0.12, 0.3, 24]} /><M c="#f8fafc" r={0.3} /></mesh>
    <mesh position={[0, 0.29, 0]}><cylinderGeometry args={[0.135, 0.135, 0.01, 24]} /><M c="#5b3a1e" r={0.2} /></mesh>
    <mesh position={[0.16, 0.16, 0]}><torusGeometry args={[0.06, 0.018, 8, 16]} /><M c="#f8fafc" r={0.3} /></mesh>
    {[0, 1, 2].map((i) => {
      const f = (t * 0.6 + i / 3) % 1;
      return <mesh key={i} position={[Math.sin(f * 6 + i) * 0.03, 0.33 + f * 0.3, 0]} scale={0.03 + f * 0.04}>
        <sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.5 * (1 - f)} depthWrite={false} />
      </mesh>;
    })}
  </group>
);

const Lapiz: React.FC = () => (
  <group position={[0, 0.05, 0]} rotation={[0, 0.6, Math.PI / 2]}>
    <mesh><cylinderGeometry args={[0.04, 0.04, 0.5, 6]} /><M c="#facc15" /></mesh>
    <mesh position={[0, 0.3, 0]}><coneGeometry args={[0.04, 0.1, 6]} /><M c="#f3d9a4" /></mesh>
    <mesh position={[0, 0.34, 0]}><coneGeometry args={[0.013, 0.03, 6]} /><M c="#1f2937" /></mesh>
    <mesh position={[0, -0.27, 0]}><cylinderGeometry args={[0.042, 0.042, 0.04, 12]} /><meshStandardMaterial color="#9ca3af" metalness={0.7} /></mesh>
    <mesh position={[0, -0.31, 0]}><cylinderGeometry args={[0.04, 0.04, 0.05, 12]} /><M c="#f472b6" /></mesh>
  </group>
);

const Pelota: React.FC<{ t: number }> = ({ t }) => (
  <group position={[0, 0.2 + Math.abs(Math.sin(t * 3)) * 0.2, 0]} rotation={[t, t * 0.6, 0]}>
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <mesh key={i}><sphereGeometry args={[0.2, 24, 16, (i / 6) * Math.PI * 2, Math.PI / 3]} /><M c={i % 2 ? "#ffffff" : "#ef4444"} r={0.35} /></mesh>
    ))}
  </group>
);

const Chocolate: React.FC = () => (
  <group position={[0, 0.03, 0]} rotation={[0, 0.4, 0]}>
    <C p={[0, 0, 0]} s={[0.36, 0.05, 0.56]} c="#5b3416" r={0.3} />
    {[0, 1].map((x) => [0, 1, 2, 3].map((z) => <C key={`${x}${z}`} p={[-0.085 + x * 0.17, 0.035, -0.21 + z * 0.14]} s={[0.15, 0.03, 0.12]} c="#6b3d1b" r={0.3} />))}
    <C p={[0, 0.03, 0.2]} s={[0.38, 0.07, 0.25]} c="#dc2626" />
  </group>
);

const Miel: React.FC = () => (
  <group>
    <mesh position={[0, 0.17, 0]} castShadow><cylinderGeometry args={[0.15, 0.15, 0.34, 24]} />
      <meshPhysicalMaterial color="#f59e0b" transparent opacity={0.85} roughness={0.1} clearcoat={1} /></mesh>
    <mesh position={[0, 0.37, 0]}><cylinderGeometry args={[0.16, 0.16, 0.06, 24]} /><M c="#7c2d12" /></mesh>
    <mesh position={[0, 0.17, 0.151]}><circleGeometry args={[0.07, 6]} /><M c="#fef3c7" /></mesh>
  </group>
);

export const Objeto: React.FC<{ nombre: NombreObjeto; t: number; dur: number } & ThreeElements["group"]> = ({ nombre, t, dur, ...props }) => {
  if (nombre === "trompo") return <group {...props}><Trompo t={t} dur={dur} /></group>;
  const vuelta = nombre === "reloj" ? Math.sin(t * 0.8) * 0.3 : t * 0.5;
  const cuerpo = (() => {
    switch (nombre) {
      case "banana": return <Banana />;
      case "fresa": return <Fresa />;
      case "manzana": return <Redonda color="#dc2626" />;
      case "tomate": return <Redonda color="#ef4444" r={0.22} hoja={false} tallo="#16a34a" />;
      case "uva": return <Uva />;
      case "ampolleta": return <Ampolleta t={t} />;
      case "reloj": return <Reloj t={t} />;
      case "huevo": return <Huevo />;
      case "diamante": return <Diamante t={t} />;
      case "libro": return <Libro t={t} />;
      case "lupa": return <Lupa t={t} />;
      case "iman": return <Iman />;
      case "pila": return <Pila />;
      case "planta": return <Planta t={t} />;
      case "celular": return <Celular t={t} />;
      case "hielo": return <Hielo />;
      case "moneda": return <Moneda t={t} />;
      case "vela": return <Vela t={t} />;
      case "taza": return <Taza t={t} />;
      case "lapiz": return <Lapiz />;
      case "pelota": return <Pelota t={t} />;
      case "chocolate": return <Chocolate />;
      case "miel": return <Miel />;
    }
  })();
  return <group {...props}><group rotation={[0, vuelta, 0]}>{cuerpo}</group></group>;
};

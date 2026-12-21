"use client";
/**
 * El personaje del canal en 3D, armado con las mismas piezas que el dibujo 2D (personajeDibujo):
 * forma de cabeza, cuerpo, orejas, lo de encima, ojos, nariz, detalles de la cara, cuello y cola.
 * Hecho solo con formas simples (sin modelos descargados). Mide ~2,9 de alto con los pies en y = 0, mirando a +z.
 *
 * MISMO ARCHIVO en la app (fabrica-canales/src/lib/PersonajeBase3D.tsx) y en la plantilla
 * (video/src/tres/PersonajeBase3D.tsx): si cambias uno, copia el otro. Solo cambia la ruta de personajeDibujo.
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { ThreeElements } from "@react-three/fiber";
import { PIEZAS, type Aspecto } from "../personajeDibujo";

/** Mezcla un color con negro (t < 0) o con blanco (t > 0). */
export function tono(hex: string, t: number) {
  const n = parseInt(hex.replace("#", ""), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t));
  return "#" + ch.map((v) => v.toString(16).padStart(2, "0")).join("");
}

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

/** Colores fijos que se pueden forzar desde canal.json → personaje_3d (piel, principal, cuerpo). */
export type Ajustes3D = { piel?: string; principal?: string; cuerpo?: string };

function colores(aspecto: Aspecto, principal: string, acento: string, ajustes: Ajustes3D) {
  const p = ajustes.principal ?? principal;
  const piel = ajustes.piel ?? (aspecto.piel === "blanco" ? "#fbf8f2" : PIEZAS.piel[aspecto.piel]);
  const C = {
    tinta: "#272733", zapato: "#3a3a4a", piel, principal: p, acento,
    oscuro: tono(p, -0.25), medio: tono(p, 0.3), claro: tono(p, 0.55),
    rosa: "#f7a1b4", dorado: "#facc15", hueso: "#e8dcc2",
  };
  const cuerpo = ajustes.cuerpo ?? ({ negro: C.tinta, color: p, rayas: p, piel } as Record<string, string>)[aspecto.cuerpo] ?? C.tinta;
  return { C, cuerpo };
}
type Colores = ReturnType<typeof colores>["C"];

// ---------- la cabeza: medidas y superficie para pegar la cara ----------

type Medidas = { hx: number; hy: number; hz: number; r: number };
const CABEZAS: Record<Aspecto["forma"], Medidas> = {
  redonda: { hx: 0.72, hy: 0.72, hz: 0.72, r: 0 },
  alta: { hx: 0.62, hy: 0.84, hz: 0.66, r: 0 },
  ancha: { hx: 0.85, hy: 0.64, hz: 0.7, r: 0 },
  cuadrada: { hx: 0.7, hy: 0.66, hz: 0.62, r: 0.26 },
  gota: { hx: 0.76, hy: 0.74, hz: 0.7, r: 0 },
};

/** Perfil de la cabeza gota: ancho (0..1) según la altura t (0 abajo, 1 arriba). Ancha abajo, redonda arriba. */
const PERFIL_GOTA: [number, number][] = [
  [0, 0], [0.03, 0.55], [0.1, 0.84], [0.22, 0.98], [0.34, 1], [0.48, 0.95], [0.62, 0.84], [0.75, 0.68], [0.86, 0.5],
  [0.94, 0.3], [1, 0],
];
let curvaGota: [number, number][] | null = null;
function anchoGota(t: number) {
  if (t <= 0 || t >= 1) return 0;
  // curva suave que pasa por los puntos del perfil (muestreada una vez)
  curvaGota ??= new THREE.SplineCurve(PERFIL_GOTA.map(([u, w]) => new THREE.Vector2(u, w)))
    .getPoints(200).map((v) => [v.x, v.y] as [number, number]);
  for (let i = 1; i < curvaGota.length; i++) {
    const [t1, w1] = curvaGota[i];
    if (t <= t1) {
      const [t0, w0] = curvaGota[i - 1];
      return w0 + ((w1 - w0) * (t - t0)) / (t1 - t0 || 1);
    }
  }
  return 0;
}

/** z de la cara en (x, y), o null si ese punto queda fuera de la cabeza. */
function caraZ(forma: Aspecto["forma"], m: Medidas, x: number, y: number): number | null {
  if (forma === "cuadrada") {
    const dx = Math.max(Math.abs(x) - (m.hx - m.r), 0), dy = Math.max(Math.abs(y) - (m.hy - m.r), 0);
    const d = Math.hypot(dx, dy);
    return d > m.r ? null : m.hz - m.r + Math.sqrt(m.r * m.r - d * d);
  }
  if (forma === "gota") {
    const R = m.hx * anchoGota((y + m.hy) / (2 * m.hy));
    if (R < 1e-4) return null;
    const q = 1 - (x / R) ** 2;
    return q <= 0 ? null : (m.hz / m.hx) * R * Math.sqrt(q);
  }
  const q = 1 - (x / m.hx) ** 2 - (y / m.hy) ** 2;
  return q <= 0 ? null : m.hz * Math.sqrt(q);
}

/** Punto del contorno de la cabeza (de frente) a `grados` desde arriba hacia +x. */
function contorno(forma: Aspecto["forma"], m: Medidas, grados: number): [number, number] {
  const a = (grados * Math.PI) / 180;
  const dx = Math.sin(a), dy = Math.cos(a);
  let d = 0;
  while (d < 1.5 && caraZ(forma, m, dx * (d + 0.005), dy * (d + 0.005)) !== null) d += 0.005;
  return [dx * d, dy * d];
}

/**
 * Pega algo a la cara: (x, y) se dan para la cabeza redonda (radio 0,72) y se adaptan a la forma elegida;
 * `sale` es cuánto sobresale de la piel (negativo: hundido). Lo de adentro mira hacia afuera de la cara.
 */
function usarPegar(forma: Aspecto["forma"], m: Medidas) {
  return (x0: number, y0: number, sale: number) => {
    const x = (x0 * m.hx) / 0.72, y = (y0 * m.hy) / 0.72;
    const z = caraZ(forma, m, x, y) ?? 0;
    const e = 0.01;
    const zx = caraZ(forma, m, x + e, y) ?? z, zy = caraZ(forma, m, x, y + e) ?? z;
    const n = new THREE.Vector3(-(zx - z) / e, -(zy - z) / e, 1).normalize();
    const ry = Math.asin(n.x);
    const rx = -Math.asin(Math.max(-1, Math.min(1, n.y / Math.cos(ry))));
    return {
      position: [x + n.x * sale, y + n.y * sale, z + n.z * sale] as [number, number, number],
      rotation: [rx, ry, 0] as [number, number, number],
    };
  };
}

// ---------- materiales y texturas ----------

const Mat: React.FC<{ color: string; rugoso?: number; brillo?: boolean }> = ({ color, rugoso = 0.65, brillo }) =>
  brillo
    ? <meshPhysicalMaterial color={color} roughness={0.2} clearcoat={1} clearcoatRoughness={0.15} />
    : <meshStandardMaterial color={color} roughness={rugoso} metalness={0} />;
const Metal: React.FC<{ color: string }> = ({ color }) => <meshStandardMaterial color={color} roughness={0.28} metalness={0.65} />;
const Piel: React.FC<{ color: string }> = ({ color }) => (
  <meshPhysicalMaterial color={color} roughness={0.55} sheen={0.4} sheenColor="#ffe4d6" />
);

/** Textura de tejido (gorro, bufanda): canales verticales o horizontales. */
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
  for (let y = 0; y < 256; y += 8) for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.beginPath(); ctx.ellipse(x + 8, y + 4, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Rayas horizontales para el cuerpo "a rayas". */
function texturaRayas(color: string, oscuro: string) {
  const c = document.createElement("canvas");
  c.width = 16; c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = color; ctx.fillRect(0, 0, 16, 256);
  ctx.fillStyle = oscuro;
  for (let y = 0; y < 256; y += 64) ctx.fillRect(0, y + 34, 16, 26);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 1.15);
  return t;
}

/** Bolitas para lo esponjoso (pompón del gorro, cola de conejo). Siempre iguales. */
const BOLITAS: [number, number, number, number][] = Array.from({ length: 22 }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / 22);
  const th = Math.PI * (1 + Math.sqrt(5)) * i;
  return [Math.sin(phi) * Math.cos(th) * 0.13, Math.cos(phi) * 0.13, Math.sin(phi) * Math.sin(th) * 0.13, 0.075 + ((i * 7) % 5) * 0.006];
});
const Esponja: React.FC<{ color?: string } & ThreeElements["group"]> = ({ color = "#ffffff", ...props }) => (
  <group {...props}>
    {BOLITAS.map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} castShadow>
        <sphereGeometry args={[r, 12, 10]} />
        <meshStandardMaterial color={i % 3 ? color : tono(color, -0.06)} roughness={1} />
      </mesh>
    ))}
  </group>
);

/** Estrella de 5 puntas, gruesa. */
function geoEstrella(r: number, grosor: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i + Math.PI / 2;
    const d = i % 2 ? r * 0.45 : r;
    if (i === 0) s.moveTo(d * Math.cos(a), d * Math.sin(a)); else s.lineTo(d * Math.cos(a), d * Math.sin(a));
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: grosor, bevelEnabled: true, bevelThickness: grosor * 0.3, bevelSize: r * 0.08, bevelSegments: 2 });
  g.center();
  return g;
}

/** Un tubo que sigue una curva (colas). */
function geoTubo(puntos: [number, number, number][], radio: number) {
  const curva = new THREE.CatmullRomCurve3(puntos.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.TubeGeometry(curva, 40, radio, 12, false);
}

// ---------- el personaje ----------

export type PropsPersonaje3D = {
  aspecto: Aspecto;
  principal: string; // color principal del estilo del canal
  acento: string; // color de acento del estilo (corona, lazo, antena…)
  ajustes?: Ajustes3D;
  pose?: Partial<Pose3D>;
  casco?: boolean; // casco de astronauta (oculta lo que va encima de la cabeza)
  sombra?: boolean;
} & ThreeElements["group"];

export const PersonajeBase3D: React.FC<PropsPersonaje3D> = ({
  aspecto: a, principal, acento, ajustes, pose: parcial, casco = false, sombra = true, ...props
}) => {
  const p = { ...POSE3D_BASE, ...parcial };
  const aj = ajustes ?? {};
  const { C, cuerpo: CUERPO } = useMemo(() => colores(a, principal, acento, aj),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [a, principal, acento, aj.piel, aj.principal, aj.cuerpo]);
  const m = CABEZAS[a.forma];
  const pegar = useMemo(() => usarPegar(a.forma, m), [a.forma, m]);

  const rayas = useMemo(() => (a.cuerpo === "rayas" ? texturaRayas(CUERPO, tono(CUERPO, -0.3)) : null), [a.cuerpo, CUERPO]);
  const bufanda = useMemo(() => {
    const t = texturaTejido(C.principal, C.oscuro); t.repeat.set(8, 1); return t;
  }, [C.principal, C.oscuro]);

  const vaiven = Math.sin(p.paso) * 0.55 * p.caminando;
  const rebote = Math.abs(Math.sin(p.paso)) * 0.08 * p.caminando;
  const balanceo = Math.sin(p.paso) * 0.06 * p.caminando;
  const brazoDer = 0.35 + 2.3 * p.saludo + Math.sin(p.saludoFase) * 0.3 * p.saludo;
  const sy = 1 + 0.18 * p.estira;
  const sxz = 1 - 0.09 * p.estira;
  // la cabeza se apoya sobre el cuello: si es más alta o más baja que la redonda, sube o baja
  const yCabeza = 2.08 + (m.hy - 0.72);

  return (
    <group {...props}>
      <group position={[0, p.salto + rebote, 0]} rotation={[0, p.giro, balanceo]} scale={[sxz, sy, sxz]}>
        {/* capa (detrás del cuerpo) */}
        {a.accesorio === "capa" && (
          <mesh position={[0, 0.9, -0.02]} rotation={[-0.06 - Math.abs(vaiven) * 0.1, 0, balanceo]} castShadow>
            <cylinderGeometry args={[0.36, 0.72, 1.2, 32, 1, true, Math.PI / 2 + 0.25, Math.PI - 0.5]} />
            <meshStandardMaterial color={C.principal} roughness={0.7} side={THREE.DoubleSide} />
          </mesh>
        )}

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
          <meshPhysicalMaterial key={rayas ? "rayas" : "liso"} color={rayas ? "#ffffff" : CUERPO} map={rayas} roughness={0.45} clearcoat={0.35} clearcoatRoughness={0.4} />
        </mesh>
        {/* pancita más clara */}
        {!rayas && (
          <mesh position={[0, 0.96, 0.3]} scale={[0.58, 0.6, 0.34]}>
            <sphereGeometry args={[0.5, 32, 24]} />
            <Mat color={tono(CUERPO, 0.08)} rugoso={0.6} />
          </mesh>
        )}

        <Cola key={`cola-${a.cola}`} tipo={a.cola} C={C} cuerpo={CUERPO} mueve={Math.sin(p.paso * 2) * 0.25 * p.caminando + Math.sin(p.saludoFase * 0.5) * 0.1 * p.saludo} />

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

        <Cuello key={`cuello-${a.accesorio}`} tipo={a.accesorio} C={C} bufanda={bufanda} vaiven={vaiven} />

        {/* cabeza */}
        <group position={[0, yCabeza, 0]} rotation={[0, 0, p.ladeo]}>
          <FormaCabeza key={`cabeza-${a.forma}`} forma={a.forma} m={m} piel={C.piel} />
          <Orejas key={`orejas-${a.orejas}-${a.forma}`} tipo={a.orejas} forma={a.forma} m={m} C={C} casco={casco} />
          <Cara key={`cara-${a.forma}`} a={a} C={C} p={p} pegar={pegar} m={m} />
          {!casco && <Encima key={`encima-${a.sombrero}-${a.forma}`} tipo={a.sombrero} forma={a.forma} m={m} C={C} pegar={pegar} />}
          {/* casco de astronauta (opcional) */}
          {casco && (
            <>
              <mesh>
                <sphereGeometry args={[1.18 * Math.max(1, Math.max(m.hx, m.hy) / 0.72), 48, 32]} />
                <meshPhysicalMaterial color="#cfe8ff" transparent opacity={0.14} roughness={0.05} clearcoat={1} depthWrite={false} />
              </mesh>
              <mesh position={[-0.42, 0.5, 0.88]} rotation={[0, -0.4, 0.5]} scale={[0.14, 0.32, 0.02]}>
                <sphereGeometry args={[1, 16, 12]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.55} />
              </mesh>
              <mesh position={[0, -0.92 - (m.hy - 0.72), 0]} rotation={[Math.PI / 2, 0, 0]}>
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

// ---------- cabeza ----------

const FormaCabeza: React.FC<{ forma: Aspecto["forma"]; m: Medidas; piel: string }> = ({ forma, m, piel }) => {
  const geo = useMemo(() => {
    if (forma === "cuadrada") return new RoundedBoxGeometry(m.hx * 2, m.hy * 2, m.hz * 2, 6, m.r);
    if (forma === "gota") {
      const pts: THREE.Vector2[] = [];
      for (let i = 0; i <= 96; i++) {
        const t = i / 96;
        pts.push(new THREE.Vector2(m.hx * anchoGota(t), -m.hy + 2 * m.hy * t));
      }
      const g = new THREE.LatheGeometry(pts, 64);
      g.scale(1, 1, m.hz / m.hx);
      g.computeVertexNormals();
      return g;
    }
    return null;
  }, [forma, m]);
  if (geo) return <mesh geometry={geo} castShadow><Piel color={piel} /></mesh>;
  return (
    <mesh castShadow scale={[m.hx / 0.72, m.hy / 0.72, m.hz / 0.72]}>
      <sphereGeometry args={[0.72, 64, 48]} />
      <Piel color={piel} />
    </mesh>
  );
};

const Orejas: React.FC<{ tipo: Aspecto["orejas"]; forma: Aspecto["forma"]; m: Medidas; C: Colores; casco: boolean }> = ({
  tipo, forma, m, C, casco,
}) => {
  if (tipo === "ninguna" || (casco && tipo === "conejo")) return null;
  return (
    <>
      {[-1, 1].map((lado) => {
        const en = (grados: number, hundir = 0.04): [number, number, number] => {
          const [x, y] = contorno(forma, m, grados);
          const k = 1 - hundir / Math.hypot(x, y);
          return [lado * x * k, y * k, 0];
        };
        const a = (g: number) => (-lado * g * Math.PI) / 180;
        switch (tipo) {
          case "gato":
            return (
              <group key={lado} position={en(38, 0.03)} rotation={[0, 0, a(34)]}>
                <mesh castShadow position={[0, 0.19, 0]} scale={[1, 1, 0.62]}>
                  <coneGeometry args={[0.23, 0.46, 24]} /><Piel color={C.piel} />
                </mesh>
                <mesh position={[0, 0.16, 0.085]} scale={[1, 1, 0.3]}>
                  <coneGeometry args={[0.14, 0.32, 20]} /><Mat color={C.rosa} />
                </mesh>
              </group>
            );
          case "oso":
            return (
              <group key={lado} position={en(46)} rotation={[0, 0, a(46)]}>
                <mesh castShadow position={[0, 0.06, 0]} scale={[1, 1, 0.6]}>
                  <sphereGeometry args={[0.2, 24, 16]} /><Piel color={C.piel} />
                </mesh>
                <mesh position={[0, 0.07, 0.09]} scale={[1, 1, 0.3]}>
                  <sphereGeometry args={[0.11, 20, 14]} /><Mat color={C.rosa} />
                </mesh>
              </group>
            );
          case "raton":
            return (
              <group key={lado} position={en(54, 0.08)} rotation={[0, 0, a(54)]}>
                <mesh castShadow position={[0, 0.16, 0]} scale={[1, 1, 0.42]}>
                  <sphereGeometry args={[0.3, 28, 18]} /><Piel color={C.piel} />
                </mesh>
                <mesh position={[0, 0.17, 0.1]} scale={[1, 1, 0.25]}>
                  <sphereGeometry args={[0.19, 24, 16]} /><Mat color={C.rosa} />
                </mesh>
              </group>
            );
          case "conejo":
            return (
              <group key={lado} position={en(17)} rotation={[0, 0, a(17)]}>
                <mesh castShadow position={[0, 0.36, 0]} scale={[0.13, 0.42, 0.07]}>
                  <sphereGeometry args={[1, 24, 16]} /><Piel color={C.piel} />
                </mesh>
                <mesh position={[0, 0.38, 0.05]} scale={[0.065, 0.31, 0.03]}>
                  <sphereGeometry args={[1, 20, 14]} /><Mat color={C.rosa} />
                </mesh>
              </group>
            );
          case "perro":
            return (
              <group key={lado} position={en(80, -0.02)} rotation={[0.15, 0, lado * 0.22]}>
                <mesh castShadow position={[lado * 0.02, -0.12, 0.02]} scale={[0.13, 0.32, 0.08]}>
                  <sphereGeometry args={[1, 24, 16]} /><Mat color={C.oscuro} rugoso={0.8} />
                </mesh>
              </group>
            );
          case "duende":
            return (
              <group key={lado} position={en(92)} rotation={[0, 0, a(62)]}>
                <mesh castShadow position={[0, 0.2, 0]} scale={[1, 1, 0.45]}>
                  <coneGeometry args={[0.12, 0.44, 20]} /><Piel color={C.piel} />
                </mesh>
              </group>
            );
          case "cuernos":
            return (
              <group key={lado} position={en(30)} rotation={[0, 0, a(38)]}>
                <mesh castShadow position={[0, 0.13, 0]}>
                  <cylinderGeometry args={[0.055, 0.1, 0.26, 16]} /><Mat color={C.hueso} rugoso={0.4} />
                </mesh>
                <mesh castShadow position={[-lado * 0.035, 0.34, 0]} rotation={[0, 0, a(-30)]}>
                  <coneGeometry args={[0.055, 0.2, 16]} /><Mat color={C.hueso} rugoso={0.4} />
                </mesh>
              </group>
            );
          default:
            return null;
        }
      })}
    </>
  );
};

// ---------- cara ----------

type Pegar = ReturnType<typeof usarPegar>;

const Cara: React.FC<{ a: Aspecto; C: Colores; p: Pose3D; pegar: Pegar; m: Medidas }> = ({ a, C, p, pegar, m }) => {
  const ciclope = a.ojos === "ciclope";
  const lados = ciclope ? [0] : [-1, 1];
  const xOjo = (l: number) => l * 0.24;
  const bajar = a.nariz === "pico" || a.nariz === "cerdito" || a.cara === "bigote" ? 0.05 : 0;
  const yBoca = -0.235 - bajar;
  const ojo = (l: number) => {
    const g = pegar(xOjo(l), 0.03, -0.04);
    const parp: [number, number, number] = [1, p.parpadeo, 1];
    switch (a.ojos) {
      case "grandes":
      case "brillantes":
        return (
          <group key={l} {...g} scale={parp}>
            <mesh scale={[0.13, 0.17, 0.055]}>
              <sphereGeometry args={[1, 24, 18]} /><Mat color="#15151c" brillo />
            </mesh>
            {a.ojos === "brillantes" && (
              <mesh position={[0, -0.04, 0.035]} scale={[0.085, 0.095, 0.03]}>
                <sphereGeometry args={[1, 20, 14]} /><Mat color={C.principal} brillo />
              </mesh>
            )}
            <mesh position={[-0.045, 0.065, 0.05]}><sphereGeometry args={[0.042, 12, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
            <mesh position={[0.04, -0.06, 0.052]}><sphereGeometry args={[0.02, 10, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
          </group>
        );
      case "puntos":
        return (
          <group key={l} {...pegar(xOjo(l), 0.0, -0.01)} scale={parp}>
            <mesh scale={[0.055, 0.055, 0.03]}><sphereGeometry args={[1, 16, 12]} /><Mat color="#15151c" brillo /></mesh>
          </group>
        );
      case "dormilones":
        return (
          <group key={l} {...pegar(xOjo(l), 0.0, -0.035)}>
            <mesh scale={[0.1, 0.1, 0.05]}><sphereGeometry args={[1, 24, 18]} /><Mat color="#15151c" brillo /></mesh>
            <mesh position={[-0.03, -0.045, 0.045]}><sphereGeometry args={[0.02, 10, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
            {/* párpado caído */}
            <mesh scale={[0.118, 0.118, 0.068]} position={[0, 0.004, 0]}>
              <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><Piel color={C.piel} />
            </mesh>
            <mesh position={[0, 0.002, 0.05]} rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.014, 0.2, 4, 8]} /><Mat color={C.tinta} />
            </mesh>
          </group>
        );
      case "ciclope":
        return (
          <group key={l} {...pegar(0, 0.05, -0.05)} scale={parp}>
            <mesh scale={[0.21, 0.22, 0.08]}><sphereGeometry args={[1, 32, 24]} /><Mat color="#ffffff" rugoso={0.3} /></mesh>
            <mesh position={[0, 0, 0.012]} scale={[1, 0.22 / 0.21, 1]}><torusGeometry args={[0.205, 0.014, 8, 48]} /><Mat color={C.tinta} /></mesh>
            <mesh position={[0, -0.01, 0.06]} scale={[0.1, 0.12, 0.04]}><sphereGeometry args={[1, 24, 18]} /><Mat color="#15151c" brillo /></mesh>
            <mesh position={[-0.04, 0.05, 0.095]}><sphereGeometry args={[0.03, 12, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
          </group>
        );
      default:
        return (
          <group key={l} {...g} scale={parp}>
            <mesh scale={[0.095, 0.135, 0.05]}><sphereGeometry args={[1, 24, 18]} /><Mat color="#15151c" brillo /></mesh>
            <mesh position={[-0.032, 0.05, 0.042]}><sphereGeometry args={[0.03, 12, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
            <mesh position={[0.028, -0.045, 0.045]}><sphereGeometry args={[0.014, 10, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
          </group>
        );
    }
  };

  const yCeja = ciclope ? 0.33 : a.ojos === "grandes" || a.ojos === "brillantes" ? 0.27 : 0.24;
  return (
    <>
      {lados.map(ojo)}

      {/* cejas (una sola y ancha si es cíclope) */}
      {(ciclope ? [0] : [-1, 1]).map((l) => (
        <group key={`c${l}`} {...pegar(l * 0.25, yCeja + 0.06 * p.cejas, 0.025)}>
          <mesh rotation={[0, 0, Math.PI / 2 + l * (0.15 - 0.15 * p.cejas)]}>
            <capsuleGeometry args={[0.02, ciclope ? 0.2 : 0.1, 4, 8]} /><Mat color={C.tinta} />
          </mesh>
        </group>
      ))}

      {/* mejillas */}
      {[-1, 1].map((l) => (
        <group key={`m${l}`} {...pegar(l * 0.42, -0.15, -0.005)}>
          <mesh scale={[0.12, 0.075, 0.03]}>
            <sphereGeometry args={[1, 20, 14]} /><meshBasicMaterial color={C.rosa} transparent opacity={0.75} />
          </mesh>
        </group>
      ))}

      {a.cara === "pecas" && [-1, 1].map((l) =>
        [[0.36, -0.07], [0.45, -0.05], [0.42, -0.12]].map(([x, y], i) => (
          <group key={`p${l}${i}`} {...pegar(l * x, y, 0)}>
            <mesh scale={[1, 1, 0.4]}><sphereGeometry args={[0.018, 10, 8]} /><Mat color="#b45309" /></mesh>
          </group>
        )))}

      {/* boca */}
      {p.boca > 0.08 ? (
        <group {...pegar(0, yBoca - 0.035, -0.01)}>
          <mesh scale={[0.11, 0.05 + 0.09 * p.boca, 0.04]}>
            <sphereGeometry args={[1, 20, 14]} /><meshStandardMaterial color="#5a1420" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.02 - 0.03 * p.boca, 0.012]} scale={[0.065, 0.03 + 0.03 * p.boca, 0.03]}>
            <sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#f07a8c" roughness={0.6} />
          </mesh>
        </group>
      ) : (
        <group {...pegar(0, yBoca + 0.045, 0.004)}>
          <mesh rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.11, 0.024, 10, 24, Math.PI]} /><Mat color={C.tinta} />
          </mesh>
        </group>
      )}
      {a.cara === "colmillos" && [-1, 1].map((l) => (
        <group key={`k${l}`} {...pegar(l * 0.065, yBoca - 0.05 - 0.06 * p.boca, 0.012)}>
          <mesh rotation={[Math.PI, 0, 0]} scale={[1, 1, 0.6]}><coneGeometry args={[0.036, 0.1, 12]} /><Mat color="#ffffff" rugoso={0.3} /></mesh>
        </group>
      ))}

      {/* nariz */}
      {a.nariz === "boton" && (
        <group {...pegar(0, -0.1, 0.01)}>
          <mesh scale={[1, 0.8, 0.7]}><sphereGeometry args={[0.065, 20, 14]} /><Mat color="#f87171" brillo /></mesh>
        </group>
      )}
      {a.nariz === "gato" && (
        <>
          <group {...pegar(0, -0.1, 0.005)}>
            <mesh rotation={[Math.PI / 2, 0, Math.PI]} scale={[1, 0.5, 1]}>
              <coneGeometry args={[0.055, 0.07, 3]} /><Mat color={C.rosa} rugoso={0.4} />
            </mesh>
          </group>
          {[-1, 1].map((l) => [0.1, -0.06].map((giro, i) => (
            <group key={`b${l}${i}`} {...pegar(l * 0.2, -0.14 - i * 0.04, 0.03)}>
              <mesh position={[l * 0.12, 0, 0]} rotation={[0, 0, Math.PI / 2 + l * giro]}>
                <cylinderGeometry args={[0.007, 0.007, 0.26, 6]} /><Mat color={C.tinta} />
              </mesh>
            </group>
          )))}
        </>
      )}
      {a.nariz === "perro" && (
        <group {...pegar(0, -0.1, 0.02)}>
          <mesh scale={[0.09, 0.065, 0.06]}><sphereGeometry args={[1, 20, 14]} /><Mat color="#15151c" brillo /></mesh>
        </group>
      )}
      {a.nariz === "cerdito" && (
        <group {...pegar(0, -0.12, 0.02)}>
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.25, 1, 0.9]}>
            <cylinderGeometry args={[0.085, 0.09, 0.08, 24]} /><Mat color={C.rosa} rugoso={0.5} />
          </mesh>
          {[-1, 1].map((l) => (
            <mesh key={l} position={[l * 0.035, 0, 0.04]} scale={[0.016, 0.03, 0.01]}>
              <sphereGeometry args={[1, 10, 8]} /><Mat color={C.tinta} />
            </mesh>
          ))}
        </group>
      )}
      {a.nariz === "pico" && (
        <group {...pegar(0, -0.12, 0.03)}>
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.2, 1, 0.6]}>
            <coneGeometry args={[0.11, 0.22, 24]} /><Mat color="#fb923c" rugoso={0.4} />
          </mesh>
        </group>
      )}

      {a.cara === "bigote" && [-1, 1].map((l) => (
        <group key={`v${l}`} {...pegar(l * 0.085, -0.18 - (a.nariz === "pico" || a.nariz === "cerdito" ? 0.04 : 0), 0.015)}>
          <mesh rotation={[0, 0, -l * 0.28]} scale={[0.1, 0.034, 0.03]}>
            <sphereGeometry args={[1, 18, 12]} /><Mat color={C.tinta} />
          </mesh>
          <mesh position={[l * 0.09, 0.025, 0]} rotation={[0, 0, l * 0.6]} scale={[0.04, 0.02, 0.02]}>
            <sphereGeometry args={[1, 12, 8]} /><Mat color={C.tinta} />
          </mesh>
        </group>
      ))}

      {/* lentes */}
      {a.cara === "lentes" && (
        <>
          {lados.map((l) => (
            <group key={`l${l}`} {...pegar(ciclope ? 0 : xOjo(l), ciclope ? 0.05 : 0.03, ciclope ? 0.06 : 0.05)}>
              <mesh><torusGeometry args={[ciclope ? 0.26 : 0.14, 0.018, 10, 40]} /><Mat color={C.tinta} brillo /></mesh>
              <mesh><circleGeometry args={[ciclope ? 0.26 : 0.14, 32]} />
                <meshPhysicalMaterial color="#ffffff" transparent opacity={0.16} roughness={0.05} depthWrite={false} /></mesh>
            </group>
          ))}
          {!ciclope && (
            <group {...pegar(0, 0.05, 0.06)}>
              <mesh rotation={[0, 0, Math.PI]}><torusGeometry args={[0.05, 0.014, 8, 16, Math.PI]} /><Mat color={C.tinta} brillo /></mesh>
            </group>
          )}
        </>
      )}
      {a.cara === "sol" && (
        <>
          {lados.map((l) => (
            <group key={`s${l}`} {...pegar(ciclope ? 0 : xOjo(l), 0.03, 0.05)}>
              <RoundedCaja ancho={ciclope ? 0.56 : 0.3} alto={ciclope ? 0.24 : 0.21} prof={0.04} radio={0.06} color={C.tinta} />
              <mesh position={[-0.06, 0.04, 0.026]} rotation={[0, 0, -0.5]}>
                <capsuleGeometry args={[0.012, 0.06, 4, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.55} />
              </mesh>
            </group>
          ))}
          {!ciclope && (
            <group {...pegar(0, 0.06, 0.06)}>
              <mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.015, 0.1, 4, 8]} /><Mat color={C.tinta} /></mesh>
            </group>
          )}
        </>
      )}
      {a.cara === "parche" && (
        <>
          <group {...pegar(ciclope ? 0 : 0.24, ciclope ? 0.05 : 0.03, 0.02)}>
            <mesh scale={[ciclope ? 0.26 : 0.16, ciclope ? 0.26 : 0.15, 0.03]}>
              <sphereGeometry args={[1, 24, 16]} /><Mat color={C.tinta} />
            </mesh>
          </group>
          {/* la cinta da la vuelta a la cabeza en diagonal */}
          <group scale={[m.hx / 0.72, m.hy / 0.72, m.hz / 0.72]}>
            <group rotation={[0, 0, -0.38]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.5]}>
                <torusGeometry args={[a.forma === "cuadrada" ? 0.84 : 0.73, 0.02, 8, 64]} /><Mat color={C.tinta} />
              </mesh>
            </group>
          </group>
        </>
      )}
    </>
  );
};

const RoundedCaja: React.FC<{ ancho: number; alto: number; prof: number; radio: number; color: string; mapa?: THREE.Texture }> = ({
  ancho, alto, prof, radio, color, mapa,
}) => {
  const geo = useMemo(() => new RoundedBoxGeometry(ancho, alto, prof, 4, radio), [ancho, alto, prof, radio]);
  return (
    <mesh geometry={geo} castShadow>
      {mapa ? <meshStandardMaterial map={mapa} roughness={1} /> : <meshPhysicalMaterial color={color} roughness={0.15} clearcoat={1} />}
    </mesh>
  );
};

/** Gorro o gorra para la cabeza cuadrada: una caja redondeada que tapa la parte de arriba. */
const TapaCuadrada: React.FC<{ m: Medidas; alto: number; material: React.ReactElement }> = ({ m, alto, material }) => {
  const geo = useMemo(() => new RoundedBoxGeometry(m.hx * 2 + 0.12, alto, m.hz * 2 + 0.12, 5, 0.24), [m, alto]);
  return <mesh geometry={geo} position={[0, m.hy - alto / 2 + 0.1, 0]} castShadow>{material}</mesh>;
};

// ---------- lo que va encima de la cabeza ----------

const Encima: React.FC<{ tipo: Aspecto["sombrero"]; forma: Aspecto["forma"]; m: Medidas; C: Colores; pegar: Pegar }> = ({ tipo, forma, m, C, pegar }) => {
  const tejido = useMemo(() => { const t = texturaTejido(C.principal, C.oscuro); t.repeat.set(3, 1); return t; }, [C.principal, C.oscuro]);
  const borde = useMemo(() => { const t = texturaTejido(C.oscuro, tono(C.oscuro, -0.3), true); t.repeat.set(1, 6); return t; }, [C.oscuro]);
  const estrellas = useMemo(() => [geoEstrella(0.07, 0.03), geoEstrella(0.045, 0.025)], []);
  const ala = useMemo(() => {
    // ala de vaquero: plana al centro, curvada hacia arriba en los bordes
    const pts = [[0, 0], [0.46, 0], [0.6, 0.03], [0.7, 0.1], [0.77, 0.2], [0.79, 0.24]].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 48);
  }, []);
  if (tipo === "ninguno") return null;

  const sx = m.hx / 0.72, sz = m.hz / 0.72, syc = m.hy / 0.72;
  // la cabeza cuadrada es plana arriba: los sombreros se hunden menos
  const top = contorno(forma, m, 0)[1] + (forma === "cuadrada" ? 0.05 : 0);
  const ancho = forma === "cuadrada" ? 1.12 : forma === "gota" ? 0.86 : 1;

  switch (tipo) {
    case "gorro": {
      if (forma === "cuadrada") return (
        <group>
          <TapaCuadrada m={m} alto={0.62} material={<meshStandardMaterial map={tejido} roughness={0.95} />} />
          <group position={[0, m.hy * 0.28, 0]}>
            <RoundedCaja ancho={m.hx * 2 + 0.2} alto={0.2} prof={m.hz * 2 + 0.2} radio={0.09} color={C.oscuro} mapa={borde} />
          </group>
          <Esponja position={[0.08, m.hy + 0.28, -0.04]} color="#ffffff" />
        </group>
      );
      return (
        <group scale={[sx, syc * (forma === "gota" ? 1.02 : 1), sz]}>
          <mesh position={[0, 0.05, 0]} castShadow>
            <sphereGeometry args={[0.76, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2.35]} />
            <meshStandardMaterial map={tejido} roughness={0.95} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.71, 0.11, 16, 48]} />
            <meshStandardMaterial map={borde} roughness={1} />
          </mesh>
          <Esponja position={[0.1, 0.9, -0.05]} color="#ffffff" />
        </group>
      );
    }
    case "gorra": {
      const e = 1.02;
      return (
        <group>
          {forma === "cuadrada" ? (
            <TapaCuadrada m={m} alto={0.5} material={<Mat color={C.principal} rugoso={0.75} />} />
          ) : <group scale={[sx * e, syc, sz * e]}>
            <mesh position={[0, 0.06, 0]} castShadow>
              <sphereGeometry args={[0.75, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2.6]} />
              <Mat color={C.principal} rugoso={0.75} />
            </mesh>
            {[0, Math.PI / 3, -Math.PI / 3].map((g) => (
              <mesh key={g} position={[0, 0.06, 0]} rotation={[0, g, 0]}>
                <torusGeometry args={[0.752, 0.008, 6, 40, Math.PI * 0.42]} />
                <Mat color={C.medio} />
              </mesh>
            ))}
            <mesh position={[0, 0.82, 0]}><sphereGeometry args={[0.06, 14, 10]} /><Mat color={C.oscuro} /></mesh>
          </group>}
          {/* visera */}
          <mesh position={[0, m.hy * 0.47, m.hz * 0.62]} rotation={[0.22, 0, 0]} scale={[0.8, 1, 1]} castShadow>
            <cylinderGeometry args={[0.6, 0.6, 0.04, 40, 1, false, -Math.PI / 2, Math.PI]} />
            <Mat color={C.oscuro} rugoso={0.7} />
          </mesh>
        </group>
      );
    }
    case "corona":
      return (
        <group position={[0, top - 0.08, 0]} rotation={[-0.08, 0, -0.08]} scale={[ancho * Math.min(sx, 1), 1, Math.min(sz, 1)]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.42, 0.4, 0.2, 40, 1, true]} />
            <meshStandardMaterial color={C.acento} roughness={0.3} metalness={0.55} side={THREE.DoubleSide} />
          </mesh>
          {Array.from({ length: 7 }, (_, i) => {
            const g = (i / 7) * Math.PI * 2;
            return (
              <group key={i} position={[Math.sin(g) * 0.41, 0.17, Math.cos(g) * 0.41]}>
                <mesh castShadow><coneGeometry args={[0.07, 0.16, 12]} /><Metal color={C.acento} /></mesh>
                <mesh position={[0, 0.1, 0]}><sphereGeometry args={[0.03, 10, 8]} /><Metal color={C.acento} /></mesh>
              </group>
            );
          })}
          <mesh position={[0, 0.0, 0.41]} scale={[1, 1, 0.5]}><sphereGeometry args={[0.055, 16, 12]} /><Mat color={C.principal} brillo /></mesh>
          {[-1, 1].map((l) => (
            <mesh key={l} position={[Math.sin(l * 0.75) * 0.41, 0, Math.cos(l * 0.75) * 0.41]} scale={[1, 1, 0.5]}>
              <sphereGeometry args={[0.035, 12, 10]} /><Mat color={C.claro} brillo />
            </mesh>
          ))}
        </group>
      );
    case "copa":
      return (
        <group position={[0, top - 0.06, 0]} rotation={[-0.06, 0, -0.12]} scale={[ancho * Math.min(sx, 1), 1, Math.min(sz, 1)]}>
          <mesh castShadow><cylinderGeometry args={[0.56, 0.56, 0.04, 40]} /><Mat color={C.tinta} rugoso={0.5} /></mesh>
          <mesh position={[0, 0.34, 0]} castShadow><cylinderGeometry args={[0.32, 0.3, 0.64, 40]} /><Mat color={C.tinta} rugoso={0.45} /></mesh>
          <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.305, 0.305, 0.12, 40]} /><Mat color={C.principal} rugoso={0.6} /></mesh>
        </group>
      );
    case "mago":
      return (
        <group position={[0, top - 0.07, 0]} rotation={[-0.06, 0, 0.05]} scale={[ancho * Math.min(sx, 1.05), 1, Math.min(sz, 1.05)]}>
          <mesh castShadow><cylinderGeometry args={[0.74, 0.74, 0.04, 48]} /><Mat color={C.oscuro} rugoso={0.7} /></mesh>
          <mesh position={[0, 0.34, 0]} castShadow><cylinderGeometry args={[0.2, 0.46, 0.66, 40]} /><Mat color={C.principal} rugoso={0.7} /></mesh>
          <group position={[0, 0.66, 0]} rotation={[0, 0, -0.55]}>
            <mesh position={[0, 0.2, 0]} castShadow><coneGeometry args={[0.2, 0.42, 32]} /><Mat color={C.principal} rugoso={0.7} /></mesh>
          </group>
          <mesh geometry={estrellas[0]} position={[0.04, 0.32, 0.36]} rotation={[-0.42, 0, 0.2]}><Metal color={C.dorado} /></mesh>
          <mesh geometry={estrellas[1]} position={[-0.22, 0.16, 0.36]} rotation={[-0.42, -0.5, -0.2]}><Metal color={C.dorado} /></mesh>
          <mesh geometry={estrellas[1]} position={[0.26, 0.12, 0.34]} rotation={[-0.42, 0.55, 0.3]}><Metal color={C.dorado} /></mesh>
        </group>
      );
    case "vaquero":
      return (
        <group position={[0, top - 0.1, 0]} rotation={[-0.05, 0, -0.06]} scale={[ancho * Math.min(sx, 1.05), 1, Math.min(sz, 1.05) * 0.88]}>
          <mesh geometry={ala} castShadow><meshStandardMaterial color={C.principal} roughness={0.75} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, 0.26, 0]} scale={[1, 1, 0.85]} castShadow>
            <cylinderGeometry args={[0.34, 0.42, 0.52, 40]} /><Mat color={C.principal} rugoso={0.75} />
          </mesh>
          {/* hendidura de la copa */}
          <mesh position={[0, 0.51, 0]} scale={[0.2, 0.06, 0.5]}><sphereGeometry args={[1, 20, 12]} /><Mat color={C.oscuro} rugoso={0.8} /></mesh>
          <mesh position={[0, 0.07, 0]} scale={[1, 1, 0.85]}><cylinderGeometry args={[0.415, 0.42, 0.08, 40]} /><Mat color={C.oscuro} /></mesh>
        </group>
      );
    case "lazo":
      return (
        <group {...pegar(0.34, 0.5, 0.05)}><group rotation={[0, 0, -0.45]}>
          {[-1, 1].map((l) => (
            <mesh key={l} position={[l * 0.13, 0, 0]} rotation={[0, 0, l * Math.PI / 2]} scale={[1, 1, 0.45]} castShadow>
              <coneGeometry args={[0.13, 0.26, 24]} /><Mat color={C.acento} rugoso={0.45} />
            </mesh>
          ))}
          <mesh scale={[1, 1, 0.7]}><sphereGeometry args={[0.065, 16, 12]} /><Mat color={tono(C.acento, -0.12)} rugoso={0.45} /></mesh>
        </group></group>
      );
    case "flor":
      return (
        <group {...pegar(0.36, 0.5, 0.05)}><group rotation={[0, 0, -0.3]} scale={1.45}>
          {[0, 72, 144, 216, 288].map((g) => {
            const r = (g * Math.PI) / 180;
            return (
              <mesh key={g} position={[Math.cos(r) * 0.11, Math.sin(r) * 0.11, 0]} scale={[1, 1, 0.4]} castShadow>
                <sphereGeometry args={[0.085, 18, 12]} /><Mat color={C.claro} rugoso={0.6} />
              </mesh>
            );
          })}
          <mesh position={[0, 0, 0.03]} scale={[1, 1, 0.6]}><sphereGeometry args={[0.07, 16, 12]} /><Mat color={C.dorado} rugoso={0.5} /></mesh>
        </group></group>
      );
    case "copete":
      return (
        <group position={[0, top - 0.1, 0.12]}>
          {[[-0.16, 0.55, 0.36], [0, 0.12, 0.5], [0.15, -0.4, 0.4]].map(([x, g, h], i) => (
            <group key={i} position={[x, 0, 0]} rotation={[-0.25, 0, g]}>
              <mesh position={[0, h / 2, 0]} castShadow scale={[1, 1, 0.7]}>
                <coneGeometry args={[0.13, h, 18]} /><Mat color={C.oscuro} rugoso={0.7} />
              </mesh>
            </group>
          ))}
        </group>
      );
    case "auriculares": {
      const ax = contorno(forma, m, 90)[0] + (forma === "cuadrada" ? 0.1 : 0.05);
      const alto = forma === "cuadrada" ? top + 0.14 : top + 0.06;
      return (
        <group>
          <mesh scale={[1, alto / ax, 1]} castShadow>
            <torusGeometry args={[ax, 0.055, 14, 48, Math.PI]} /><Mat color={C.tinta} rugoso={0.4} />
          </mesh>
          {[-1, 1].map((l) => (
            <group key={l} position={[l * (ax + 0.02), -0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
              <mesh castShadow><cylinderGeometry args={[0.19, 0.19, 0.14, 32]} /><Mat color={C.principal} rugoso={0.35} /></mesh>
              <mesh position={[0, -l * 0.08, 0]}><cylinderGeometry args={[0.15, 0.15, 0.04, 32]} /><Mat color={C.oscuro} /></mesh>
            </group>
          ))}
        </group>
      );
    }
    case "antena":
      return (
        <group position={[0.04, top - 0.08, 0]} rotation={[0, 0, -0.25]}>
          <mesh position={[0, 0.27, 0]}><cylinderGeometry args={[0.018, 0.022, 0.5, 10]} /><Mat color={C.tinta} /></mesh>
          <mesh position={[0, 0.55, 0]} castShadow><sphereGeometry args={[0.1, 20, 14]} /><Mat color={C.acento} brillo /></mesh>
        </group>
      );
    default:
      return null;
  }
};

// ---------- cuello ----------

const Cuello: React.FC<{ tipo: Aspecto["accesorio"]; C: Colores; bufanda: THREE.Texture; vaiven: number }> = ({ tipo, C, bufanda, vaiven }) => {
  const estrella = useMemo(() => geoEstrella(0.06, 0.02), []);
  const panuelo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.3, 0); s.quadraticCurveTo(0, -0.05, 0.3, 0); s.lineTo(0, -0.36); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 2 });
    return g;
  }, []);
  switch (tipo) {
    case "bufanda":
      return (
        <>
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
                <cylinderGeometry args={[0.018, 0.018, 0.1, 6]} /><Mat color={C.claro} />
              </mesh>
            ))}
          </group>
        </>
      );
    case "mono":
      return (
        <group position={[0, 1.4, 0.44]} rotation={[-0.2, 0, 0]} scale={1.35}>
          {[-1, 1].map((l) => (
            <mesh key={l} position={[l * 0.11, 0, 0]} rotation={[0, 0, l * Math.PI / 2]} scale={[1, 1, 0.45]} castShadow>
              <coneGeometry args={[0.1, 0.22, 24]} /><Mat color={C.principal} rugoso={0.5} />
            </mesh>
          ))}
          <mesh scale={[1, 1, 0.75]}><sphereGeometry args={[0.055, 16, 12]} /><Mat color={C.oscuro} rugoso={0.5} /></mesh>
        </group>
      );
    case "corbata":
      return (
        <group position={[0, 1.4, 0.42]} rotation={[-0.22, 0, vaiven * 0.15]}>
          <mesh rotation={[Math.PI, Math.PI / 4, 0]} scale={[1, 1, 0.5]}><cylinderGeometry args={[0.075, 0.045, 0.09, 4]} /><Mat color={C.oscuro} /></mesh>
          <mesh position={[0, -0.25, 0.01]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.35]} castShadow>
            <cylinderGeometry args={[0.05, 0.13, 0.4, 4]} /><Mat color={C.principal} rugoso={0.5} />
          </mesh>
          <mesh position={[0, -0.51, 0.01]} rotation={[Math.PI, Math.PI / 4, 0]} scale={[1, 1, 0.35]}>
            <coneGeometry args={[0.13, 0.12, 4]} /><Mat color={C.principal} rugoso={0.5} />
          </mesh>
        </group>
      );
    case "collar":
      return (
        <>
          <mesh position={[0, 1.44, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.37, 0.055, 12, 40]} /><Mat color={C.principal} rugoso={0.5} /></mesh>
          <group position={[0, 1.31, 0.42]}>
            <mesh castShadow><sphereGeometry args={[0.1, 20, 16]} /><Metal color={C.dorado} /></mesh>
            <mesh position={[0, -0.03, 0.085]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.012, 0.06, 4, 8]} /><Mat color={C.tinta} /></mesh>
          </group>
        </>
      );
    case "panuelo":
      return (
        <>
          <mesh position={[0, 1.44, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.37, 0.045, 12, 40]} /><Mat color={C.principal} rugoso={0.7} /></mesh>
          <group position={[0, 1.43, 0.4]} rotation={[-0.32, 0, vaiven * 0.15]}>
            <mesh geometry={panuelo} castShadow><Mat color={C.principal} rugoso={0.7} /></mesh>
            {[[-0.15, -0.05], [0.15, -0.05], [0, -0.12], [-0.06, -0.22], [0.06, -0.22]].map(([x, y], i) => (
              <mesh key={i} position={[x, y, 0.035]} scale={[1, 1, 0.4]}><sphereGeometry args={[0.022, 10, 8]} /><Mat color="#ffffff" /></mesh>
            ))}
          </group>
        </>
      );
    case "medalla":
      return (
        <>
          {[-1, 1].map((l) => (
            <mesh key={l} position={[l * 0.08, 1.3, 0.43]} rotation={[-0.32, 0, l * 0.42]}>
              <boxGeometry args={[0.07, 0.3, 0.02]} /><Mat color={C.principal} rugoso={0.6} />
            </mesh>
          ))}
          <group position={[0, 1.12, 0.48]} rotation={[-0.2, 0, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.12, 0.12, 0.035, 32]} /><Metal color={C.dorado} /></mesh>
            <mesh geometry={estrella} position={[0, 0, 0.025]}><Mat color="#ffffff" rugoso={0.4} /></mesh>
          </group>
        </>
      );
    case "capa":
      return (
        <mesh position={[0, 1.42, 0.38]}><sphereGeometry args={[0.07, 16, 12]} /><Metal color={C.acento} /></mesh>
      );
    default:
      return null;
  }
};

// ---------- cola ----------

const Cola: React.FC<{ tipo: Aspecto["cola"]; C: Colores; cuerpo: string; mueve: number }> = ({ tipo, C, cuerpo, mueve }) => {
  const geo = useMemo(() => {
    if (tipo === "gato") return geoTubo([[0, 0, 0], [0.05, -0.06, -0.22], [0.16, 0.1, -0.42], [0.2, 0.42, -0.46], [0.3, 0.6, -0.36]], 0.055);
    if (tipo === "perro") return geoTubo([[0, 0, 0], [0.02, 0.04, -0.26], [0.08, 0.3, -0.46]], 0.08);
    if (tipo === "dragon") return geoTubo([[0, 0, 0], [0, -0.14, -0.28], [0.12, -0.1, -0.56], [0.22, 0.14, -0.7]], 0.065);
    return null;
  }, [tipo]);
  if (tipo === "ninguna") return null;
  return (
    <group position={[0, 0.76, -0.36]} rotation={[0, mueve, 0]}>
      {geo && <mesh geometry={geo} castShadow><Mat color={cuerpo} rugoso={0.5} /></mesh>}
      {tipo === "perro" && <mesh position={[0.08, 0.3, -0.46]}><sphereGeometry args={[0.08, 14, 10]} /><Mat color={cuerpo} rugoso={0.5} /></mesh>}
      {tipo === "gato" && <mesh position={[0.3, 0.6, -0.36]}><sphereGeometry args={[0.055, 14, 10]} /><Mat color={cuerpo} rugoso={0.5} /></mesh>}
      {tipo === "conejo" && <Esponja position={[0, 0.02, -0.08]} scale={1.25} />}
      {tipo === "zorro" && (
        <group rotation={[0.75, 0, 0.25]}>
          <mesh position={[0, 0, -0.3]} scale={[0.17, 0.17, 0.36]} castShadow><sphereGeometry args={[1, 24, 16]} /><Piel color={C.piel} /></mesh>
          <mesh position={[0, 0, -0.62]} scale={[0.11, 0.11, 0.13]} castShadow><sphereGeometry args={[1, 20, 14]} /><Mat color="#ffffff" rugoso={0.9} /></mesh>
        </group>
      )}
      {tipo === "dragon" && (
        <>
          {[[0, -0.11, -0.25], [0.07, -0.12, -0.45], [0.16, -0.02, -0.63]].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y + 0.08, z]} castShadow><coneGeometry args={[0.045, 0.12, 4]} /><Mat color={C.acento} rugoso={0.4} /></mesh>
          ))}
          <mesh position={[0.24, 0.2, -0.72]} rotation={[-0.6, 0, -0.3]} scale={[1, 1, 0.4]} castShadow>
            <coneGeometry args={[0.11, 0.2, 4]} /><Mat color={C.acento} rugoso={0.4} />
          </mesh>
        </>
      )}
    </group>
  );
};

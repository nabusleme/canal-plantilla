/**
 * Catálogo de escenas 3D. Cada toma del video elige una escena y la llena con sus datos
 * (texto, planeta, acción del personaje...). Las escenas reciben el tiempo local de la toma.
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import { Easing, interpolate } from "remotion";
import {
  azar, Camara, Cielo, entre, parpadeo, Etiqueta, FlechaGiro, FondoEspacio, Letrero, low, NombrePlaneta, Planeta,
  PLANETAS, resorte, Sol, suave, suaveS, texturaMadera, texturaPasto,
} from "./comun";
import { Personaje3D, Pose3D } from "./Personaje3D";
import { Animal, NombreAnimal } from "./animales";
import { EscenaEstructura, type Estructura } from "./escenas3";
import { NombreObjeto, Objeto } from "./objetos";
import {
  EscenaCuerpo, EscenaHistoria, EscenaLaboratorio, EscenaMar, EscenaMicroscopio, EscenaPaisaje, Epoca, formaToma, Lugar, Organo,
} from "./escenas2";

export type Escena3D =
  | "pueblo" | "espacio" | "orbita" | "mesa" | "superficie" | "mar" | "paisaje" | "laboratorio" | "microscopio" | "cuerpo" | "historia"
  | "estructura" | "foto";

export type Toma3D = {
  desde: number; // segundos (del video completo)
  hasta: number;
  escena: Escena3D;
  /** pueblo: qué hace el personaje */
  accion?: "llega" | "duda" | "explica" | "despide" | "piensa"; // piensa: solo trivia (el personaje a la derecha)
  /** texto principal (letrero o etiqueta de arriba) y secundario (abajo) */
  texto?: string;
  texto2?: string;
  planeta?: NombrePlaneta;
  /** el planeta gira al revés (flecha roja) */
  reves?: boolean;
  /** orbita: "una" = un planeta dando la vuelta al Sol; "varias" = varios planetas */
  modo?: "una" | "varias";
  /** mesa: uno a tres objetos */
  objeto?: NombreObjeto;
  objetos?: NombreObjeto[];
  /** animal protagonista (mar, paisaje, laboratorio, microscopio, pueblo) */
  animal?: NombreAnimal;
  /** paisaje: montana | volcan | desierto | polo | selva */
  lugar?: Lugar;
  /** cuerpo: corazon | cerebro | pulmones | estomago | huesos | ojo */
  organo?: Organo;
  /** estructura: construcción o vehículo grande (torre_eiffel, cohete, tren, moai...) */
  estructura?: Estructura;
  /** historia: prehistoria | hielo | egipto | roma | medieval */
  epoca?: Epoca;
  /** tardígrado: "barril" se seca durante la toma, "revive" vuelve a la vida */
  transforma?: "barril" | "revive";
  /** false = sin el personaje en la toma (mar, paisaje) */
  pompon?: boolean;
  /** foto: imagen de fondo (ruta en public/), con el personaje 3D encima */
  foto?: string;
  /** foto: varias imágenes que se suceden durante la toma (la primera es `foto`) */
  fotos?: string[];
  /** foto: el personaje con casco de astronauta (en la Luna, en el espacio) */
  casco?: boolean;
  /** número que cuenta hacia arriba durante la toma (se dibuja encima del 3D) */
  contador?: { hasta: number; sufijo: string };
};

export type PropsEscena = { t: number; dur: number; boca: number; toma: Toma3D };

const PARPADEO = parpadeo;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ============ PUEBLO ============

const Pino: React.FC<{ p: [number, number, number]; s?: number; color?: string }> = ({ p, s = 1, color = "#3f9b4f" }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.4, 0]} castShadow><cylinderGeometry args={[0.1, 0.15, 0.8, 8]} />{suave("#8a5a3b")}</mesh>
    {[[1.05, 0.82, 1.1], [1.55, 0.66, 0.95], [2.0, 0.48, 0.8]].map(([y, r, h], i) => (
      <mesh key={i} position={[0, y, 0]} castShadow receiveShadow><coneGeometry args={[r, h, 8]} />{low(color)}</mesh>
    ))}
  </group>
);

const ArbolRedondo: React.FC<{ p: [number, number, number]; s?: number; color?: string }> = ({ p, s = 1, color = "#5cb85c" }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.5, 0]} castShadow><cylinderGeometry args={[0.1, 0.16, 1.0, 10]} />{suave("#93623f")}</mesh>
    {[[0, 1.45, 0, 0.62], [-0.38, 1.25, 0.1, 0.42], [0.4, 1.28, -0.05, 0.45], [0.1, 1.85, -0.1, 0.42]].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} castShadow receiveShadow><icosahedronGeometry args={[r, 2]} />{suave(color, 0.9)}</mesh>
    ))}
  </group>
);

const Arbusto: React.FC<{ p: [number, number, number]; s?: number; flores?: boolean }> = ({ p, s = 1, flores }) => (
  <group position={p} scale={s}>
    {[[-0.25, 0.22, 0, 0.3], [0.22, 0.2, 0.05, 0.27], [0, 0.32, -0.05, 0.33]].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} castShadow receiveShadow><icosahedronGeometry args={[r, 2]} />{suave("#4e9f4a", 0.95)}</mesh>
    ))}
    {flores && [[-0.2, 0.42, 0.2], [0.15, 0.5, 0.18], [0.3, 0.3, 0.22], [-0.05, 0.6, 0.05]].map(([x, y, z], i) => (
      <mesh key={i} position={[x, y, z]}><sphereGeometry args={[0.055, 10, 8]} />{suave(i % 2 ? "#ffd1dc" : "#fff3a6", 0.6)}</mesh>
    ))}
  </group>
);

const Ventana: React.FC<{ p: [number, number, number] }> = ({ p }) => (
  <group position={p}>
    <mesh><boxGeometry args={[0.5, 0.5, 0.06]} />{suave("#ffffff", 0.6)}</mesh>
    <mesh position={[0, 0, 0.02]}><boxGeometry args={[0.4, 0.4, 0.04]} /><meshStandardMaterial color="#8ccbf0" roughness={0.15} metalness={0.1} /></mesh>
    <mesh position={[0, 0, 0.045]}><boxGeometry args={[0.04, 0.4, 0.02]} />{suave("#ffffff", 0.6)}</mesh>
    <mesh position={[0, 0, 0.045]}><boxGeometry args={[0.4, 0.04, 0.02]} />{suave("#ffffff", 0.6)}</mesh>
    <mesh position={[0, -0.3, 0.08]}><boxGeometry args={[0.55, 0.12, 0.16]} />{suave("#a0663c")}</mesh>
    {[-0.18, -0.06, 0.06, 0.18].map((x, i) => (
      <mesh key={x} position={[x, -0.2, 0.1]}><sphereGeometry args={[0.05, 8, 6]} />{suave(["#ff6b8a", "#ffd34d", "#ff9ec0", "#ffffff"][i], 0.6)}</mesh>
    ))}
  </group>
);

const Casa: React.FC<{ p: [number, number, number]; r?: number; techo?: string; muro?: string; t: number }> = ({ p, r = 0, techo = "#e2683c", muro = "#f6ecd9", t }) => {
  const R = 1.155, sy = 0.62;
  const alto = 1.5 * R * sy, base = 1.6;
  const ang = Math.atan2(alto, 1);
  const largo = Math.hypot(1, alto) + 0.3;
  return (
    <group position={p} rotation={[0, r, 0]}>
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow><boxGeometry args={[2.25, 0.16, 1.85]} />{suave("#cfc6b8")}</mesh>
      <mesh position={[0, 0.8, 0]} castShadow receiveShadow><boxGeometry args={[2, 1.44, 1.6]} />{suave(muro, 0.85)}</mesh>
      <mesh position={[0, base + R * sy * 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, sy]} castShadow>
        <cylinderGeometry args={[R, R, 1.6, 3]} />{suave(muro, 0.85)}
      </mesh>
      {[-1, 1].map((lado) => (
        <mesh key={lado} position={[lado * 0.52, base + alto / 2 + 0.07, 0]} rotation={[0, 0, -lado * ang]} castShadow receiveShadow>
          <boxGeometry args={[largo, 0.13, 2.0]} />{suave(techo, 0.7)}
        </mesh>
      ))}
      <mesh position={[0.55, base + 0.75, -0.3]} castShadow><boxGeometry args={[0.28, 0.7, 0.28]} />{suave("#b5654a")}</mesh>
      {[0, 1, 2, 3].map((i) => {
        const f = ((t * 0.35 + i / 4) % 1);
        return (
          <mesh key={i} position={[0.55 + f * 0.5, base + 1.2 + f * 1.6, -0.3]} scale={0.12 + f * 0.25}>
            <icosahedronGeometry args={[1, 2]} />
            <meshStandardMaterial color="#f2f2f2" transparent opacity={0.75 * (1 - f)} roughness={1} depthWrite={false} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.6, 0.81]}><boxGeometry args={[0.5, 0.95, 0.06]} />{suave("#7a4b2d", 0.7)}</mesh>
      <mesh position={[0.15, 0.58, 0.85]}><sphereGeometry args={[0.04, 10, 8]} /><meshStandardMaterial color="#e8c35a" metalness={0.7} roughness={0.3} /></mesh>
      <Ventana p={[-0.62, 0.95, 0.82]} />
      <Ventana p={[0.62, 0.95, 0.82]} />
    </group>
  );
};

const Cerco: React.FC<{ desde: [number, number]; hasta: [number, number] }> = ({ desde, hasta }) => {
  const largo = Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1]);
  const n = Math.round(largo / 0.6);
  const ang = Math.atan2(hasta[1] - desde[1], hasta[0] - desde[0]);
  const cx = (desde[0] + hasta[0]) / 2, cz = (desde[1] + hasta[1]) / 2;
  return (
    <group>
      {Array.from({ length: n + 1 }, (_, i) => (
        <mesh key={i} position={[desde[0] + (hasta[0] - desde[0]) * (i / n), 0.32, desde[1] + (hasta[1] - desde[1]) * (i / n)]} castShadow>
          <boxGeometry args={[0.1, 0.64, 0.1]} />{suave("#f3e7d3", 0.8)}
        </mesh>
      ))}
      {[0.22, 0.46].map((y) => (
        <mesh key={y} position={[cx, y, cz]} rotation={[0, -ang, 0]} castShadow>
          <boxGeometry args={[largo, 0.07, 0.05]} />{suave("#f3e7d3", 0.8)}
        </mesh>
      ))}
    </group>
  );
};

/** Escenario del pueblo (sin el personaje ni letrero). */
const Pueblito: React.FC<{ t: number }> = ({ t }) => {
  const pasto = useMemo(() => texturaPasto(), []);
  const nubes = useMemo(() => {
    const r = azar(7);
    return Array.from({ length: 6 }, () => [(r() - 0.5) * 16, 4.6 + r() * 1.6, -10 - r() * 8, 0.6 + r() * 0.6] as const);
  }, []);
  const decor = useMemo(() => {
    const r = azar(5);
    const flores = Array.from({ length: 46 }, () => [(r() - 0.5) * 13, 0.3 + r() * 5.5, r()] as const)
      .filter(([fx, fz]) => Math.abs(fz - 0.9) > 0.9 || Math.abs(fx) > 6);
    const pastitos = Array.from({ length: 90 }, () => [(r() - 0.5) * 16, -6 + r() * 12, r()] as const)
      .filter(([fx, fz]) => Math.abs(fz - 0.9) > 0.8 && !(Math.abs(fx + 3.2) < 1.4 && Math.abs(fz + 3.5) < 1.2));
    const piedras = Array.from({ length: 16 }, (_, i) => {
      const px = -9 + i * 1.2 + r() * 0.4;
      return [px, 0.8 - px * 0.12 + (r() - 0.5) * 1.0, r() * 3, 0.13 + r() * 0.06] as const;
    });
    return { flores, pastitos, piedras };
  }, []);
  return (
    <>
      <Cielo paradas={[[0, "#2f8fe6"], [0.3, "#6fbdf5"], [0.46, "#bfe4ff"], [0.5, "#e2f3ff"], [1, "#e2f3ff"]]} />
      <fog attach="fog" args={["#cfe9ff", 24, 55]} />
      <hemisphereLight args={["#e3f3ff", "#88bf62", 0.95]} />
      <directionalLight position={[6, 9, 7]} intensity={2.8} color="#fff0d8" castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={6}
        shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={11} shadow-camera-bottom={-11} />
      <directionalLight position={[-7, 4, 4]} intensity={0.55} color="#bcd7ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[45, 64]} />
        <meshStandardMaterial map={pasto} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0.12]} position={[0, 0.012, 0.8]} receiveShadow>
        <planeGeometry args={[30, 1.5]} />{suave("#e6cf9c", 1)}
      </mesh>
      {decor.piedras.map(([px, pz, rot, rad], i) => (
        <mesh key={i} position={[px, 0.03, pz]} rotation={[0, rot, 0]} scale={[1, 0.35, 0.8]} receiveShadow>
          <dodecahedronGeometry args={[rad, 0]} />{low("#c9b48a")}
        </mesh>
      ))}
      {([[-11, -18, 6, "#79c25c"], [0, -22, 8, "#6bb653"], [11, -17, 6.5, "#80c862"], [-20, -14, 5, "#86cc68"]] as const).map(([hx, hz, hr, col], i) => (
        <mesh key={i} position={[hx, -hr * 0.35, hz]} scale={[1.4, 0.75, 1]}>
          <sphereGeometry args={[hr, 40, 24]} />{suave(col, 1)}
        </mesh>
      ))}
      <Casa p={[-3.2, 0, -3.5]} r={0.3} t={t} />
      <Casa p={[3.7, 0, -4.6]} r={-0.4} techo="#3b82f6" muro="#fdf1f5" t={t + 1.3} />
      <Cerco desde={[-6.5, -1.3]} hasta={[-1.6, -1.6]} />
      <Pino p={[-5.6, 0, -2.6]} s={1.2} />
      <ArbolRedondo p={[-0.9, 0, -5.8]} s={1.3} />
      <ArbolRedondo p={[6.0, 0, -2.2]} s={1.0} color="#6cc36a" />
      <Pino p={[1.4, 0, -7.4]} s={1.6} color="#2f8f4e" />
      <Pino p={[-7.8, 0, -6.5]} s={1.5} />
      <ArbolRedondo p={[8.5, 0, -8]} s={1.6} color="#58ad55" />
      <Arbusto p={[-1.6, 0, -2.2]} flores />
      <Arbusto p={[2.6, 0, -2.6]} s={0.9} />
      <Arbusto p={[5.0, 0, -0.6]} s={1.1} flores />
      <Arbusto p={[-4.8, 0, 2.2]} s={1.2} flores />
      {[[-2.4, 1.9], [4.6, 1.7], [0.6, -2.4]].map(([rx, rz], i) => (
        <mesh key={i} position={[rx, 0.12, rz]} scale={[1, 0.7, 1]} castShadow receiveShadow><dodecahedronGeometry args={[0.3, 1]} />{low("#b3ada6")}</mesh>
      ))}
      {decor.flores.map(([fx, fz, v], i) => (
        <group key={i} position={[fx, 0, -fz + 3]}>
          <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.012, 0.012, 0.2, 4]} />{suave("#3f8f3a")}</mesh>
          <mesh position={[0, 0.21, 0]}><sphereGeometry args={[0.05, 8, 6]} />{suave(v < 0.33 ? "#ffffff" : v < 0.66 ? "#ffd84d" : "#ff8fb0", 0.6)}</mesh>
        </group>
      ))}
      {decor.pastitos.map(([gx, gz, v], i) => (
        <mesh key={i} position={[gx, 0.09, gz]} rotation={[0, v * 6, 0]}>
          <coneGeometry args={[0.07, 0.2 + v * 0.12, 4]} />{low(v < 0.5 ? "#5fae47" : "#74c056")}
        </mesh>
      ))}
      {nubes.map(([nx, ny, nz, s], i) => (
        <group key={i} position={[nx + t * 0.15, ny, nz]} scale={[s * 1.2, s * 0.8, s]}>
          {[[-0.9, 0, 0, 0.8], [0, 0.35, 0, 1.1], [0.95, 0.05, 0, 0.85], [0.3, -0.15, 0.4, 0.7]].map(([dx, dy, dz, rr], j) => (
            <mesh key={j} position={[dx, dy, dz]}>
              <sphereGeometry args={[rr, 24, 16]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.35} roughness={1} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
};

export const EscenaPueblo: React.FC<PropsEscena> = ({ t, dur, boca, toma }) => {
  const accion = toma.accion ?? "explica";
  let x = -0.7, pose: Partial<Pose3D> = { boca, parpadeo: PARPADEO(t) };
  let cam: [number, number, number] = [0, 2.3, 8.6], mira: [number, number, number] = [0.1, 1.5, -0.5];
  const k = suaveS(entre(t, 0, dur));
  if (accion === "llega") {
    const avance = interpolate(t, [0, 2.4], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });
    x = -3.0 + 2.3 * avance;
    const caminando = interpolate(t, [2.0, 2.5], [1, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
    pose = {
      ...pose, paso: t * 9, caminando,
      giro: interpolate(t, [0, 2.0, 2.6], [Math.PI / 2, Math.PI / 2, 0.15], { ...clamp, easing: Easing.inOut(Easing.quad) }),
      saludo: interpolate(t, [2.6, 3.0, dur - 0.4, dur], [0, 1, 1, 0], { ...clamp, easing: Easing.inOut(Easing.cubic) }), saludoFase: t * 14,
    };
    cam = [-0.6 + 0.9 * k, 3.2 - 1.0 * k, 13 - 4 * k];
  } else if (accion === "duda") {
    x = -0.75;
    pose = {
      ...pose, cejas: 1, ladeo: Math.sin(t * 1.8) * 0.16, saludo: 0.42, saludoFase: Math.PI / 2,
      giro: 0.25 + Math.sin(t * 0.9) * 0.15,
    };
    cam = [0.35, 2.2 - 0.2 * k, 8.6 - 1.2 * k]; mira = [0.25, 1.75, -0.5];
  } else if (accion === "piensa") {
    // trivia: el personaje a la derecha pensando; a la izquierda van las tarjetas A/B/C
    x = 1.3;
    pose = {
      ...pose, cejas: 1, ladeo: Math.sin(t * 1.6) * 0.14, saludo: 0.42, saludoFase: Math.PI / 2,
      giro: -0.35 + Math.sin(t * 0.8) * 0.12,
    };
    cam = [0.0, 2.2, 10.2 - 0.5 * k]; mira = [0.0, 1.7, -0.5];
  } else if (accion === "despide") {
    x = -0.5;
    const fase = (t % 1.6) / 0.7;
    const salto = fase < 1 ? Math.sin(fase * Math.PI) * 0.45 : 0;
    pose = {
      ...pose, saludo: 1, saludoFase: t * 14, salto,
      estira: fase < 1 ? 0.4 * Math.cos(fase * Math.PI) : fase < 1.4 ? -0.45 * Math.sin(((fase - 1) / 0.4) * Math.PI) : 0,
      giro: 0.15,
    };
    // salta: la cámara no se acerca tanto y mira un poco más arriba, para que el pompón no se corte arriba
    cam = [0.2, 2.6 - 0.35 * k, 10 - 1.6 * k]; mira = [0.1, 1.75, -0.5];
  } else {
    // explica: junto al letrero, apuntándolo
    x = -1.1;
    pose = { ...pose, saludo: 0.62, saludoFase: Math.PI / 2 + Math.sin(t * 3) * 0.3, giro: 0.45, cejas: 0.4 };
    cam = [0.1, 2.4, 9.2 - 1.2 * k];
  }
  return (
    <>
      <Camara pos={cam} mira={mira} t={t} />
      <Pueblito t={t} />
      {toma.texto && (
        <Letrero t={t} desde={-1 /* ya está en el escenario al cortar: aparecer a los 0,3 s se veía "de la nada" (Gemini, 4 revisiones) */} texto={toma.texto}
          // en la despedida va más a la derecha: la mano que saluda le tapaba el "¡S" de "¡SÍGUEME!"
          position={[accion === "despide" ? 1.3 : 1.05, 0, -1.6]} rotation={[0, -0.25, 0]} scale={0.85} />
      )}
      {(accion === "duda" || accion === "piensa") && [0, 1, 2].map((i) => (
        <Etiqueta key={i} t={t} desde={0.3 + i * 0.35} texto="?" color="#facc15" ancho={0.9}
          p={[x - 0.2 + i * 0.55, 3.35 + i * 0.25 + Math.sin(t * 2 + i) * 0.08, 0.4]} />
      ))}
      {toma.animal && <Animal forma={formaToma(toma, t, dur)} nombre={toma.animal} t={t} position={[0.55, 0, 1.4]} rotation={[0, -0.5, 0]} scale={1.1} />}
      {toma.pompon !== false && <Personaje3D position={[x, 0, 0.6]} pose={pose} />}
    </>
  );
};

// ============ ESPACIO (un planeta de cerca) ============

export const EscenaEspacio: React.FC<PropsEscena> = ({ t, dur, boca, toma }) => {
  const nombre = toma.planeta ?? "venus";
  const reves = toma.reves ?? nombre === "venus";
  const a = -0.5 + 0.06 * Math.max(dur, 1) * suaveS(entre(t, 0, Math.max(dur, 1)));
  const cerca = interpolate(t, [0, Math.max(dur, 1)], [11, 9], { easing: Easing.inOut(Easing.cubic) });
  const cam = new THREE.Vector3(Math.sin(a) * cerca, 1.2, Math.cos(a) * cerca);
  const adelante = new THREE.Vector3(0, 0.3, 0).sub(cam).normalize();
  const derecha = new THREE.Vector3().crossVectors(adelante, new THREE.Vector3(0, 1, 0)).normalize();
  const arriba = new THREE.Vector3().crossVectors(derecha, adelante);
  const pp = cam.clone().addScaledVector(adelante, 4.2).addScaledVector(derecha, -0.5 + 0.02 * Math.sin(t))
    .addScaledVector(arriba, -0.1 + Math.sin(t * 1.6) * 0.05);
  const mirada = Math.atan2(cam.x - pp.x, cam.z - pp.z);
  return (
    <>
      <Camara pos={[cam.x, cam.y, cam.z]} mira={[0, 0.3, 0]} fov={42} t={t} />
      <FondoEspacio t={t} />
      <ambientLight intensity={0.35} color="#9db4ff" />
      <directionalLight position={[3, 3, 10]} intensity={0.9} color="#aebdff" />
      <pointLight position={[-14, 3, -6]} intensity={1100} decay={2} color="#fff1d6" />
      <Sol position={[-14, 3, -6]} />
      <group rotation={[0, 0, Math.PI * 0.02]}>
        <Planeta nombre={nombre} radio={1.45} giro={(reves ? -1 : 1) * t * 0.35} />
        {/* más inclinada: el arco de adelante pasa bajo los pies del personaje y el de atrás queda tras el planeta
            (con 0,25 cruzaba su cuerpo; Gemini lo marcó como que lo atravesaba) */}
        <FlechaGiro radio={1.95} t={t} reves={reves} color={reves ? "#facc15" : "#4ade80"} inclinacion={0.62} />
      </group>
      {toma.texto && <Etiqueta t={t} desde={0.35} texto={toma.texto} p={[0.75, 2.45, 0]} ancho={2.3} />}
      {toma.texto2 && <Etiqueta t={t} desde={Math.min(1.6, dur * 0.45)} texto={toma.texto2} color="#facc15" p={[0, -2.75, 0.6]} ancho={2.4} />}
      {toma.animal && <Animal forma={formaToma(toma, t, dur)} nombre={toma.animal} t={t} position={[pp.x, pp.y - 0.1, pp.z]} scale={0.32} rotation={[0.3, mirada + t * 0.3, 0.2]} />}
      {!toma.animal && toma.pompon !== false && <Personaje3D casco sombra={false} position={[pp.x, pp.y - 0.45, pp.z]} scale={0.22}
        rotation={[0.1, mirada + 0.45, Math.sin(t * 1.2) * 0.1]}
        pose={{ saludo: interpolate(t, [0.4, 0.8, 1.8, 2.2], [0, 0.8, 0.8, 0], { ...clamp, easing: Easing.inOut(Easing.cubic) }), saludoFase: t * 10,
          paso: t * 2.2, caminando: 0.35, boca, parpadeo: PARPADEO(t, 3.1) }} />}
    </>
  );
};

// ============ ÓRBITA (planetas alrededor del Sol) ============

const ORBITAS: { nombre: NombrePlaneta; radio: number; vel: number }[] = [
  { nombre: "mercurio", radio: 0.95, vel: 1.6 },
  { nombre: "venus", radio: 1.45, vel: 1.15 },
  { nombre: "tierra", radio: 1.95, vel: 0.95 },
  { nombre: "marte", radio: 2.45, vel: 0.75 },
];

const Anillo: React.FC<{ radio: number; opacidad?: number; color?: string; arco?: number; inicio?: number }> = ({ radio, opacidad = 0.25, color = "#c7d2fe", arco = Math.PI * 2, inicio = 0 }) => (
  <mesh rotation={[Math.PI / 2, 0, inicio]}>
    <torusGeometry args={[radio, 0.012, 6, 160, arco]} />
    <meshBasicMaterial color={color} transparent opacity={opacidad} toneMapped={false} />
  </mesh>
);

export const EscenaOrbita: React.FC<PropsEscena> = ({ t, dur, toma }) => {
  const modo = toma.modo ?? "una";
  const foco = toma.planeta ?? "venus";
  const k = suaveS(entre(t, 0, dur));
  const tamano = (n: NombrePlaneta) => 0.11 + Math.sqrt(PLANETAS[n].radio) * 0.12;
  const sistema = modo === "una"
    ? [{ nombre: foco, radio: 1.8, vel: (Math.PI * 2 * 0.92) / Math.max(dur, 1) }]
    : ORBITAS;
  return (
    <>
      <Camara pos={[0, 9.2 - 1.2 * k, 8.4 - 0.6 * k]} mira={[0, -0.3, 0]} fov={42} t={t} />
      <FondoEspacio t={t} />
      <ambientLight intensity={0.6} color="#b4c4ff" />
      <pointLight position={[0, 0, 0]} intensity={9} decay={1} color="#fff1d6" />
      <directionalLight position={[0, 6, 8]} intensity={0.35} color="#c7d2ff" />
      <Sol radio={0.55} halo={4.2} />
      {sistema.map((o, i) => {
        const ang = 0.6 + i * 1.3 + t * o.vel;
        const r = tamano(o.nombre);
        const esFoco = o.nombre === foco;
        const reves = esFoco && (toma.reves ?? false);
        return (
          <group key={o.nombre}>
            <Anillo radio={o.radio} opacidad={esFoco ? 0.45 : 0.2} />
            {/* estela del recorrido del planeta en foco */}
            {esFoco && modo === "una" && (
              <Anillo radio={o.radio} opacidad={0.95} color="#facc15" inicio={-ang} arco={Math.max(0.001, t * o.vel)} />
            )}
            <group position={[Math.cos(ang) * o.radio, 0, -Math.sin(ang) * o.radio]}>
              <Planeta nombre={o.nombre} radio={r * (modo === "una" ? 1.7 : 1.45)} giro={(reves ? -1 : 1) * t * 1.4} />
              {modo === "varias" && (
                <FlechaGiro radio={r * 2.6} t={t * 1.5} reves={reves} color={reves ? "#f43f5e" : "#4ade80"} inclinacion={0.1} />
              )}
            </group>
          </group>
        );
      })}
      {toma.texto && <Etiqueta t={t} desde={0.3} texto={toma.texto} p={[0, 2.6, -1.6]} ancho={3.6} />}
      {toma.texto2 && <Etiqueta t={t} desde={Math.min(1.4, dur * 0.4)} texto={toma.texto2} color="#facc15" p={[0, -1.6, 3.2]} ancho={2.6} />}
    </>
  );
};

// ============ MESA (un objeto de cerca) ============

export const EscenaMesa: React.FC<PropsEscena> = ({ t, dur, boca, toma }) => {
  const madera = useMemo(() => texturaMadera(), []);
  const objetos = (toma.objetos ?? [toma.objeto ?? "trompo"]).slice(0, 3);
  // cerca de la cámara el cuadro mide ~±0,6 de ancho: los objetos no pasan de ahí (la lupa salía cortada)
  const xs = objetos.length === 1 ? [-0.25] : objetos.length === 2 ? [-0.4, 0.1] : [-0.44, -0.14, 0.16];
  const k = suaveS(entre(t, 0, dur));
  return (
    <>
      {/* mira más arriba: la mesa y el personaje bajan en el cuadro y arriba queda aire para el rótulo y el contador
          (antes el contador caía sobre su gorro) */}
      <Camara pos={[0.15, 1.85 - 0.15 * k, 3.6 - 0.8 * k]} mira={[0, 1.55, 0]} fov={38} t={t} />
      <Cielo paradas={[[0, "#f6d7b0"], [0.5, "#f3cfa2"], [1, "#e8b98a"]]} radio={30} />
      <hemisphereLight args={["#fff2e0", "#8a5a3b", 0.9]} />
      <directionalLight position={[-3, 5, 3]} intensity={2.4} color="#fff0d6" castShadow shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={5}
        shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} />
      <pointLight position={[2, 2.5, 2]} intensity={6} color="#ffd9a8" />
      {/* pared con ventana luminosa */}
      <mesh position={[0, 2.5, -2.5]} receiveShadow><planeGeometry args={[14, 7]} />{suave("#f1dcc0", 1)}</mesh>
      <mesh position={[-1.6, 2.8, -2.48]}><planeGeometry args={[1.6, 1.8]} /><meshBasicMaterial color="#fff6e0" toneMapped={false} /></mesh>
      {[[-1.6, 2.8, 0.06, 1.8], [-1.6, 2.8, 1.6, 0.06]].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, -2.46]}><boxGeometry args={[w, h, 0.04]} />{suave("#c58b5a")}</mesh>
      ))}
      {/* mesa */}
      <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.2, 0.14, 2.4]} />
        <meshStandardMaterial map={madera} roughness={0.7} />
      </mesh>
      {[[-1.9, -1], [1.9, -1], [-1.9, 1], [1.9, 1]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.45, z]} castShadow><boxGeometry args={[0.14, 0.9, 0.14]} />{suave("#8a5a35")}</mesh>
      ))}
      {/* adornos: libros y una planta */}
      {[["#ef4444", 0], ["#2563eb", 0.09], ["#facc15", 0.18]].map(([col, y], i) => (
        <mesh key={i} position={[1.45, 1.06 + (y as number), -0.6]} rotation={[0, 0.2 * i, 0]} castShadow>
          <boxGeometry args={[0.75, 0.085, 0.55]} />{suave(col as string, 0.6)}
        </mesh>
      ))}
      <mesh position={[-1.5, 1.2, -0.7]} castShadow><cylinderGeometry args={[0.18, 0.13, 0.35, 16]} />{suave("#d4734f")}</mesh>
      {[[-1.5, 1.55, -0.7, 0.22], [-1.62, 1.48, -0.6, 0.16], [-1.38, 1.5, -0.78, 0.17]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow><icosahedronGeometry args={[r, 2]} />{suave("#4e9f4a", 0.9)}</mesh>
      ))}
      {objetos.map((o, i) => (
        <Objeto key={i} nombre={o} t={t + i * 0.7} dur={dur} position={[xs[i] ?? 0, 1.02, 0.1]} scale={objetos.length > 2 ? 0.7 : objetos.length > 1 ? 0.85 : 1} />
      ))}
      {toma.texto && <Etiqueta t={t} desde={Math.min(0.8, dur * 0.3)} texto={toma.texto} p={[0.12, 1.98, 0.2]} ancho={0.85} color="#ffffff" />}
      {/* el personaje se asoma por un costado */}
      {toma.pompon !== false && (
      // a la derecha, entero en el cuadro (con 3 objetos quedaba cortado en el borde)
      <Personaje3D position={[0.4, 0.12, -1.3]} scale={0.6} rotation={[0, -0.28, 0]}
        pose={{ boca, cejas: 1, ladeo: Math.sin(t * 1.5) * 0.1, parpadeo: PARPADEO(t) }} />
      )}
    </>
  );
};

// ============ SUPERFICIE (de un planeta, con el Sol saliendo) ============

export const EscenaSuperficie: React.FC<PropsEscena> = ({ t, dur, boca, toma }) => {
  const k = suaveS(entre(t, 0, dur));
  const rocas = useMemo(() => {
    const r = azar(44);
    return Array.from({ length: 40 }, () => [(r() - 0.5) * 22, -1 - r() * 16, 0.15 + r() * 0.6, r() * 3] as const);
  }, []);
  const solY = interpolate(t, [0, dur], [-0.6, 2.6], { easing: Easing.out(Easing.quad) });
  return (
    <>
      <Camara pos={[0.6, 1.9, 7.5 - 0.8 * k]} mira={[-0.8, 1.7, -4]} fov={44} t={t} />
      <Cielo paradas={[[0, "#c2410c"], [0.32, "#f59e0b"], [0.47, "#fcd9a0"], [0.5, "#f4c27a"], [1, "#b45309"]]} />
      <fog attach="fog" args={["#e9a85a", 8, 34]} />
      <hemisphereLight args={["#ffd59a", "#7c3a12", 0.9]} />
      <directionalLight position={[-12, solY + 2, -20]} intensity={1.6 + k} color="#ffd08a" castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-normalBias={0.03} shadow-radius={5}
        shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} />
      <directionalLight position={[4, 3, 6]} intensity={0.6} color="#ffb070" />
      <Sol position={[-10, solY, -24]} radio={1.4} halo={12} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[60, 64]} />{suave("#a4552a", 1)}
      </mesh>
      {rocas.map(([x, z, s, rot], i) => (
        <mesh key={i} position={[x, s * 0.3, z]} rotation={[rot, rot * 2, 0]} scale={s} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />{low(i % 3 ? "#8a4421" : "#6e3418")}
        </mesh>
      ))}
      {/* volcanes al fondo */}
      {[[8, -26, 7], [16, -30, 9], [-20, -32, 6]].map(([x, z, h], i) => (
        <mesh key={i} position={[x, h / 2 - 0.5, z]}><coneGeometry args={[h * 1.3, h, 9]} />{low("#7a3a1a")}</mesh>
      ))}
      {/* nubes gruesas y bajas */}
      {[[-6, 7, -18, 3], [5, 8, -20, 4], [12, 6.5, -16, 2.6], [-14, 6, -15, 3]].map(([x, y, z, s], i) => (
        <group key={i} position={[x + t * 0.25, y, z]} scale={[s * 1.4, s * 0.5, s]}>
          {[[-0.8, 0, 0.9], [0, 0.25, 1.1], [0.9, 0, 0.8]].map(([dx, dy, rr], j) => (
            <mesh key={j} position={[dx, dy, 0]}><sphereGeometry args={[rr, 20, 14]} />
              <meshStandardMaterial color="#f7c98b" emissive="#f0a050" emissiveIntensity={0.3} roughness={1} /></mesh>
          ))}
        </group>
      ))}
      {/* dentro del cuadro (antes OESTE salía cortado y ESTE quedaba fuera) */}
      <Etiqueta t={t} desde={0.6} texto="OESTE" color="#ffffff" p={[-1.95, 3.1, -3]} ancho={1.3} />
      <Etiqueta t={t} desde={1.0} texto="ESTE" color="#ffffff" p={[0.75, 3.1, -3]} ancho={1.1} />
      {toma.texto && <Etiqueta t={t} desde={Math.min(1.6, dur * 0.4)} texto={toma.texto} color="#facc15" p={[0, 4.4, -3]} ancho={3.0} />}
      {toma.pompon !== false && (
      <Personaje3D casco position={[0.75, 0, 0.9]} scale={0.55} rotation={[0, -0.5 + 0.25 * k, 0]}
        pose={{ boca, saludo: interpolate(t, [0.8, 1.2], [0, 0.62], { ...clamp, easing: Easing.inOut(Easing.cubic) }), saludoFase: Math.PI / 2, cejas: 1, parpadeo: PARPADEO(t) }} />
      )}
    </>
  );
};

// ============ FOTO (fondo realista + el personaje 3D) ============

/** Solo el personaje, sus luces y su sombra: el fondo es la imagen que Short3D pone detrás del lienzo transparente.
 * Mismo encuadre que el pueblo (el personaje abajo a la izquierda, los subtítulos a la derecha). */
export const EscenaFoto: React.FC<PropsEscena> = ({ t, dur, boca, toma }) => {
  const k = suaveS(entre(t, 0, dur));
  const accion = toma.accion ?? "explica";
  let pose: Partial<Pose3D> = { boca, parpadeo: PARPADEO(t) };
  if (accion === "duda") {
    pose = { ...pose, cejas: 1, ladeo: Math.sin(t * 1.8) * 0.16, saludo: 0.42, saludoFase: Math.PI / 2, giro: 0.25 + Math.sin(t * 0.9) * 0.15 };
  } else if (accion === "llega") {
    pose = { ...pose, saludo: interpolate(t, [0.2, 0.6, dur - 0.4, dur], [0, 1, 1, 0], clamp), saludoFase: t * 14, giro: 0.2 };
  } else {
    pose = { ...pose, saludo: 0.62, saludoFase: Math.PI / 2 + Math.sin(t * 3) * 0.3, giro: 0.45, cejas: 0.4 };
  }
  return (
    <>
      {/* más lejos que en el pueblo: el personaje chico y entero en la esquina, para que se vea la imagen (a 9 m salía
          cortado por el borde y tapaba la mitad del fondo). Un poco más chico (0,8): el titular de 4 líneas del
          gancho le tapaba el gorro (túnel a China, Gemini 8/10), y bajarlo lo dejaba bajo los subtítulos */}
      <Camara pos={[0.1, 2.0, 12.5 - 0.5 * k]} mira={[0.1, 2.1, -0.5]} t={t} />
      <hemisphereLight args={["#e8eeff", "#5a4a3a", 1.0]} />
      <directionalLight position={[5, 8, 7]} intensity={2.4} color="#fff0d8" castShadow
        shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} shadow-radius={8}
        shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} />
      <directionalLight position={[-6, 3, -4]} intensity={1.2} color="#9ec5ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.35, 0.001, 0.6]} receiveShadow>
        <circleGeometry args={[1.6, 40]} />
        <shadowMaterial transparent opacity={0.45} />
      </mesh>
      {toma.pompon !== false && <Personaje3D casco={toma.casco} position={[-1.35, 0, 0.6]} scale={0.8} pose={pose} />}
    </>
  );
};

export const ESCENAS: Record<Escena3D, React.FC<PropsEscena>> = {
  foto: EscenaFoto,
  pueblo: EscenaPueblo,
  espacio: EscenaEspacio,
  orbita: EscenaOrbita,
  mesa: EscenaMesa,
  superficie: EscenaSuperficie,
  mar: EscenaMar,
  paisaje: EscenaPaisaje,
  laboratorio: EscenaLaboratorio,
  microscopio: EscenaMicroscopio,
  cuerpo: EscenaCuerpo,
  historia: EscenaHistoria,
  estructura: EscenaEstructura,
};

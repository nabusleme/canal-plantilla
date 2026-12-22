/**
 * Carátula de un Short en 3D: la primera toma del video (el gancho) congelada en un buen momento,
 * con el texto corto de "miniatura" enorme abajo y el personaje sorprendido en la esquina (como la
 * carátula 2D), para que el titular nunca le tape la cara. Sin subtítulos ni letreros de la toma, para que
 * el titular sea lo único que se lee.
 *   npx remotion still Miniatura3D out.jpg --props=props.json --gl=angle
 */
import React from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { FUENTE } from "../fuente";
import { largoTitular, Titular } from "../Miniaturas";
import { ESCENAS, Toma3D } from "./escenas";
import { Personaje3D } from "./Personaje3D";

/** foto: el primer fondo realista del video (ruta en public/), en el estilo mixto. Sin foto, la toma 3D.
 *  etiqueta: la serie, arriba del titular (ej. "¿QUÉ PASARÍA SI...?"). */
export type DatosMiniatura3D = { texto: string; toma: Toma3D; foto?: string; etiqueta?: string };

const MOMENTO = 1.6; // segundos dentro de la toma: la cámara ya se acercó y todo entró

export const Miniatura3D: React.FC<DatosMiniatura3D> = ({ texto, toma, foto, etiqueta }) => {
  const Escena = ESCENAS[toma.escena] ?? ESCENAS.pueblo;
  // sin los textos de la toma: el titular de la carátula los reemplaza
  const limpia: Toma3D = { ...toma, texto: undefined, texto2: undefined, contador: undefined, pompon: false,
    accion: toma.accion === "despide" ? "llega" : toma.accion };
  const dur = Math.max(2.5, (toma.hasta ?? 4) - (toma.desde ?? 0));
  // textos largos van más chicos: el titular no debe subir hasta tapar al protagonista (máx. ~3 líneas)
  const tam = Math.min(170, 960 / (largoTitular(texto) * 0.8), 3000 / Math.max(texto.length, 1));
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {/* la escena un poco más cerca y con colores más vivos: se lee mejor en miniatura chica */}
      <AbsoluteFill style={{ transform: "scale(1.1)", transformOrigin: "50% 35%", filter: "saturate(1.3) contrast(1.08) brightness(1.04)" }}>
        {foto ? (
          // estilo mixto: la escena "foto" solo dibuja al personaje; el fondo es la imagen
          <Img src={staticFile(foto)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <ThreeCanvas width={1080} height={1920} shadows="soft" dpr={1}
            gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}>
            <Escena t={MOMENTO} dur={dur} boca={0.75} toma={limpia} />
          </ThreeCanvas>
        )}
      </AbsoluteFill>
      {/* más contraste: viñeta y sombra abajo, donde va el titular */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(0,0,0,0) 50%, rgba(5,5,25,0.45) 100%)" }} />
      {foto ? (
        // con foto: banda oscura detrás del titular (centro), que es lo único que se lee en la cuadrícula
        <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(5,8,30,0) 22%, rgba(5,8,30,0.62) 38%, rgba(5,8,30,0.62) 62%, rgba(5,8,30,0) 78%)" }} />
      ) : (
        <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0) 48%, rgba(5,8,30,0.7) 85%, rgba(5,8,30,0.75) 100%)" }} />
      )}
      {/* el personaje sorprendido abajo a la derecha, sobre un círculo claro */}
      <div style={{
        position: "absolute", right: -110, bottom: -200, width: 600, height: 600, borderRadius: "50%",
        background: "#dbeafe", border: "12px solid #1a1a1a",
      }} />
      <div style={{ position: "absolute", right: -20, bottom: -70, width: 520, height: 600 }}>
        <ThreeCanvas width={520} height={600} dpr={1} gl={{ antialias: true, preserveDrawingBuffer: true, alpha: true }}>
          <ambientLight intensity={0.9} />
          <directionalLight position={[2, 4, 5]} intensity={2.2} />
          <directionalLight position={[-3, 2, -2]} intensity={0.8} color="#bfdbfe" />
          <Bustito />
        </ThreeCanvas>
      </div>
      {/* signos de sorpresa junto al personaje */}
      <div style={{ position: "absolute", left: 360, bottom: 150, transform: "rotate(-12deg)", ...signo(190) }}>!</div>
      <div style={{ position: "absolute", left: 230, bottom: 230, transform: "rotate(-24deg)", ...signo(140) }}>?</div>
      {foto ? (
        <div style={{ position: "absolute", top: 0, bottom: 0, left: 40, right: 40, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", gap: 34, paddingBottom: 60 }}>
          {etiqueta && (
            <div style={{
              fontFamily: FUENTE, fontSize: 72, lineHeight: 1, color: "#1a1a1a", background: "#facc15",
              padding: "18px 34px 14px", borderRadius: 22, border: "8px solid #1a1a1a", transform: "rotate(-3deg)",
            }}>{etiqueta}</div>
          )}
          <div style={{ transform: "rotate(-3deg)" }}><Titular texto={texto} tam={tam} ancho={1000} /></div>
        </div>
      ) : (
        <div style={{ position: "absolute", bottom: 470, left: 40, right: 40, display: "flex", justifyContent: "center", transform: "rotate(-3deg)" }}>
          <Titular texto={texto} tam={tam} ancho={1000} />
        </div>
      )}
    </AbsoluteFill>
  );
};

const signo = (tam: number): React.CSSProperties => ({
  fontFamily: FUENTE, fontSize: tam, lineHeight: 1, color: "#facc15",
  WebkitTextStroke: `${tam * 0.12}px #1a1a1a`, paintOrder: "stroke fill",
});

/** el personaje de medio cuerpo, con cara de sorpresa, mirando un poco hacia el centro. */
const Bustito: React.FC = () => {
  const { camera } = useThree();
  React.useLayoutEffect(() => {
    camera.position.set(0.35, 2.05, 4.3);
    camera.lookAt(0, 1.95, 0);
    (camera as THREE.PerspectiveCamera).fov = 30;
    camera.updateProjectionMatrix();
  }, [camera]);
  return (
    <Personaje3D sombra={false} rotation={[0, -0.35, 0]}
      pose={{ cejas: 1, boca: 0.85, ladeo: 0.12, parpadeo: 1 }} />
  );
};

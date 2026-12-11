import React from "react";
import { AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { FUENTE, PESO } from "./fuente";
import { alfa, C, patron, radio, ROJO } from "./estilo";
import { Busto, Interrogacion, MARCA_POR_DEFECTO, texto } from "./Marca";
import { Personaje, POSE_BASE, Pose } from "./Personaje";
import { poseEn } from "./animacion";
import { Episodio, panelVisible } from "./guion";
import { Ilustraciones } from "./Ilustraciones";
import { Subtitulos } from "./Subtitulos";
import { Cuenta, Tarjetas } from "./Trivia";

// Recopilación semanal: video horizontal 1920×1080 con su propia escena (no son los Shorts
// encajados). Cada dato se vuelve a animar aquí: pizarra a la izquierda con los dibujos o las
// opciones de la trivia, el personaje grande a la derecha y subtítulos abajo.

const TINTA = C.tinta;
const AMARILLO = C.acento;
const AZUL = C.principal;

const POSE_SORPRESA: Pose = { ...POSE_BASE, ojosTam: 1.3, boca: 0.7, cabeza: 6 };

/** El personaje sobre un círculo claro (su gorro azul no se pierde en el fondo azul). */
const EnCirculo: React.FC<{ ancho: number; pose?: Pose }> = ({ ancho, pose }) => (
  <div style={{
    width: ancho * 1.05, height: ancho * 1.05, borderRadius: "50%", background: C.claro,
    border: `10px solid ${TINTA}`, boxShadow: `0 12px 0 ${TINTA}`, overflow: "hidden",
    display: "flex", alignItems: "flex-end", justifyContent: "center", flexShrink: 0, paddingRight: ancho * 0.06,
  }}>
    <Busto ancho={ancho * 1.22} pose={pose} />
  </div>
);

const Fondo: React.FC = () => (
  <>
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.medio} 0%, ${AZUL} 60%, ${C.oscuro} 100%)` }} />
    <AbsoluteFill style={{
      ...patron(alfa("#ffffff", 0.14), 70),
    }} />
  </>
);

const Pildora: React.FC<{ fondo: string; color?: string; tam: number; giro?: number; children: React.ReactNode }> =
  ({ fondo, color = TINTA, tam, giro = -2, children }) => (
    <div style={{
      fontFamily: FUENTE, fontWeight: PESO, fontSize: tam, color, background: fondo, border: `6px solid ${TINTA}`,
      padding: `${tam * 0.3}px ${tam * 0.7}px`, borderRadius: 999, transform: `rotate(${giro}deg)`,
      boxShadow: `0 8px 0 ${TINTA}`, whiteSpace: "nowrap",
    }}>{children}</div>
  );

/** Textos que cambian entre la recopilación de datos y la trivia larga. */
export type Rotulos = {
  linea1: string; // "DATOS" / "PREGUNTAS"
  linea2: string; // "CURIOSOS" / tema ("DEL ESPACIO")
  cartel: string; // arriba en la intro
  unidad: string; // "DATO" / "PREGUNTA" (DATO 3 DE 7)
  lema: string; // bajo "¡SUSCRÍBETE!"
};
export const ROTULOS_DATOS: Rotulos = {
  linea1: "DATOS", linea2: "CURIOSOS", cartel: "LOS DATOS DE LA SEMANA", unidad: "DATO",
  lema: "UN DATO CURIOSO NUEVO CADA DÍA",
};

export type DatosPortada = { total: number; subtitulo: string; rotulos?: Rotulos };

/** Portada de unos segundos al comienzo del video. */
export const PortadaRecopilacion: React.FC<DatosPortada> = ({ total, subtitulo, rotulos: r = ROTULOS_DATOS }) => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <Fondo />
    <Interrogacion x={110} y={110} tam={170} giro={-14} color={AMARILLO} />
    <Interrogacion x={1700} y={760} tam={190} giro={12} color={AMARILLO} />
    <div style={{
      position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 40,
    }}>
      <EnCirculo ancho={560} pose={POSE_SORPRESA} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 30 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 30 }}>
          <span style={texto(230, AMARILLO)}>{total}</span>
          <span style={{ ...texto(110, "#ffffff"), lineHeight: 1.05 }}>{r.linea1}<br />{r.linea2}</span>
        </div>
        <Pildora fondo={TINTA} color="#ffffff" tam={48}>{subtitulo}</Pildora>
      </div>
    </div>
  </AbsoluteFill>
);

/** Miniatura del video largo (1280×720): se lee incluso muy chica. */
export const MiniaturaRecopilacion: React.FC<DatosPortada> = ({ total, rotulos: r = ROTULOS_DATOS }) => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <AbsoluteFill style={{ background: `radial-gradient(circle at 30% 50%, #ffffff 0%, ${AMARILLO} 50%, ${AMARILLO} 100%)` }} />
    <Interrogacion x={500} y={40} tam={130} giro={-14} />
    <div style={{ position: "absolute", left: 10, bottom: 40 }}>
      <Busto ancho={600} pose={POSE_SORPRESA} />
    </div>
    <div style={{
      position: "absolute", right: 50, top: 0, bottom: 0, display: "flex", flexDirection: "column",
      justifyContent: "center", alignItems: "flex-end", gap: 10,
    }}>
      <span style={texto(260, "#ffffff")}>{total}</span>
      <span style={{ ...texto(r.linea2.length > 10 ? 72 : 96, "#ffffff"), textAlign: "right", lineHeight: 1.05 }}>{r.linea1}<br />{r.linea2}</span>
    </div>
  </AbsoluteFill>
);


// Pizarra (izquierda)
const PIZ = { left: 70, top: 160, width: 1060, height: 640 };

export type Segmento = {
  tipo: "intro" | "dato" | "outro";
  ep: Episodio;
  cuadros: number;
  numero?: number;
  titulo?: string;
};
export type DatosRecopilacion = { total: number; segmentos: Segmento[]; rotulos?: Rotulos };

const Escena: React.FC<{ seg: Segmento; total: number; r: Rotulos }> = ({ seg, total, r }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const { ep } = seg;
  const pose = poseEn(frame, fps, ep);
  const entra = spring({ frame: frame + 4, fps, config: { damping: 14, stiffness: 170 } });
  const enCuenta = ep.trivia && t >= ep.trivia.cuenta.desde && t <= ep.trivia.cuenta.hasta;

  return (
    <AbsoluteFill>
      <Audio src={staticFile(ep.audio)} />

      {/* Arriba: qué dato es */}
      <div style={{ position: "absolute", left: PIZ.left, top: 48, display: "flex", gap: 24, transform: `scale(${entra})`, transformOrigin: "0 50%" }}>
        {seg.tipo === "dato" && <Pildora fondo={AMARILLO} tam={44}>{r.unidad} {seg.numero} DE {total}</Pildora>}
        {seg.tipo === "dato" && ep.trivia && r.unidad !== "PREGUNTA" && <Pildora fondo={AZUL} color="#ffffff" tam={44} giro={2}>TRIVIA</Pildora>}
        {seg.tipo === "intro" && <Pildora fondo={AMARILLO} tam={44}>{r.cartel}</Pildora>}
        {seg.tipo === "outro" && <Pildora fondo={ROJO} color="#ffffff" tam={44}>¡NOS VEMOS!</Pildora>}
      </div>

      {/* Pizarra */}
      <div style={{
        position: "absolute", ...PIZ, background: C.muyClaro, border: `10px solid ${TINTA}`, borderRadius: radio(48),
        boxShadow: `0 16px 0 ${TINTA}`, display: "flex", alignItems: "center", justifyContent: "center",
        padding: 60, boxSizing: "border-box", textAlign: "center",
      }}>
        {seg.tipo === "intro" && (
          <div style={{ display: "flex", alignItems: "baseline", gap: 30, transform: `scale(${entra})` }}>
            <span style={texto(240, AMARILLO)}>{total}</span>
            <span style={{ ...texto(r.linea2.length > 10 ? 90 : 120, "#ffffff"), lineHeight: 1.05, textAlign: "left" }}>{r.linea1}<br />{r.linea2}</span>
          </div>
        )}
        {seg.tipo === "dato" && !ep.trivia && (
          // El título llena la pizarra mientras no hay dibujo (debajo del dibujo no se ve)
          <div style={{
            fontFamily: FUENTE, fontWeight: PESO, fontSize: seg.titulo && seg.titulo.length > 50 ? 70 : 84, color: AZUL,
            lineHeight: 1.15, opacity: 1 - panelVisible(t, ep),
          }}>
            {seg.titulo?.toUpperCase()}
          </div>
        )}
        {seg.tipo === "outro" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 44 }}>
            <Pildora fondo={ROJO} color="#ffffff" tam={96} giro={-3}>¡SUSCRÍBETE!</Pildora>
            <span style={texto(56, AZUL)}>{r.lema}</span>
          </div>
        )}
      </div>

      <Tarjetas ep={ep} caja={{ left: PIZ.left + 50, top: PIZ.top, height: PIZ.height }} />
      <Cuenta ep={ep} caja={{ left: PIZ.left + 600, right: "auto", width: 430, top: PIZ.top + 120 }} />
      <Ilustraciones ep={ep} caja={{ left: PIZ.left + (PIZ.width - 490) / 2, top: PIZ.top + 40 }} />

      {/* Subtítulos abajo de la pizarra */}
      <div style={{ opacity: enCuenta ? 0 : 1 }}>
        <Subtitulos palabras={ep.palabras} escala={0.8}
          caja={{ top: PIZ.top + PIZ.height + 40, left: PIZ.left, right: "auto", width: PIZ.width, height: 230 }} />
      </div>

      {/* Personaje (derecha), sobre un foco claro para que el gorro azul no se pierda */}
      <div style={{
        position: "absolute", left: 1170, top: 120, width: 700, height: 700, borderRadius: "50%",
        background: `radial-gradient(circle, ${C.muyClaro} 0%, ${C.claro} 60%, ${alfa(C.claro, 0)} 71%)`,
      }} />
      <div style={{ position: "absolute", left: 1160, width: 720, top: -40 }}>
        <Personaje pose={pose} style={{ width: 720 }} />
      </div>
    </AbsoluteFill>
  );
};

/** El video largo: intro hablada, cada dato animado de nuevo (sin su cierre) y despedida. */
export const Recopilacion: React.FC<DatosRecopilacion> = ({ total, segmentos, rotulos = ROTULOS_DATOS }) => {
  let desde = 0;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Fondo />
      {/* Piso bajo el personaje */}
      <div style={{ position: "absolute", left: 1180, width: 680, top: 940, height: 200, borderRadius: "50%", background: C.oscuro }} />
      <div style={{ position: "absolute", right: 40, top: 40, display: "flex", gap: 12 }}>
        <span style={texto(40, "#ffffff")}>{MARCA_POR_DEFECTO.linea1}</span>
        <span style={texto(40, AMARILLO)}>{MARCA_POR_DEFECTO.linea2}</span>
      </div>
      {segmentos.map((seg, i) => {
        const tramo = (
          <Sequence key={i} from={desde} durationInFrames={seg.cuadros}>
            <Escena seg={seg} total={total} r={rotulos} />
          </Sequence>
        );
        desde += seg.cuadros;
        return tramo;
      })}
    </AbsoluteFill>
  );
};

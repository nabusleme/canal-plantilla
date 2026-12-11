import React from "react";
import { FUENTE, PESO } from "./fuente";
import { alfa, C, patron } from "./estilo";
import { AbsoluteFill, Audio, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Personaje } from "./Personaje";
import { poseEn } from "./animacion";
import { Subtitulos } from "./Subtitulos";
import { Ilustraciones } from "./Ilustraciones";
import { Episodio, panelVisible, suave } from "./guion";
import { Cuenta, Tarjetas } from "./Trivia";

export const Short: React.FC<Episodio> = (ep) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pose = poseEn(frame, fps, ep);

  // Entrada: el personaje aparece con un pequeño rebote
  // (empieza "antes" del video: en el primer cuadro el personaje y el cartel ya están casi enteros)
  const entrada = spring({ frame: frame + 6, fps, config: { damping: 12, stiffness: 160 } });
  // Se corre a la derecha cuando aparece una ilustración
  const corrida = panelVisible(frame / fps, ep) * 235;
  // En la trivia, los subtítulos dan paso a la cuenta regresiva
  const enCuenta = ep.trivia ? suave(frame / fps, ep.trivia.cuenta, 0.2) : 0;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.claro} 0%, ${C.muyClaro} 100%)` }}>
      <AbsoluteFill style={patron(alfa(C.principal, 0.07), 90)} />
      <Audio src={staticFile(ep.audio)} />

      {/* Piso */}
      <div style={{
        position: "absolute", left: -200, right: -200, bottom: 0, height: 330,
        background: alfa(C.principal, 0.22), borderTopLeftRadius: "50%", borderTopRightRadius: "50%",
      }} />

      {/* Etiqueta */}
      <div style={{
        position: "absolute", top: 170, width: "100%", display: "flex", justifyContent: "center",
      }}>
        <div style={{
          background: C.principal, color: "#fff", fontFamily: FUENTE,
          fontWeight: PESO, fontSize: 54, letterSpacing: 4, padding: "18px 44px", borderRadius: 999,
          transform: `scale(${entrada})`, boxShadow: `0 10px 0 ${C.oscuro}`,
        }}>
          {ep.etiqueta}
        </div>
      </div>

      <div style={{ opacity: enCuenta > 0 ? 0 : 1 }}>
        <Subtitulos palabras={ep.palabras} />
      </div>
      <Cuenta ep={ep} />

      {/* Personaje */}
      <div style={{
        position: "absolute", left: 0, right: 0, bottom: 110, display: "flex", justifyContent: "center",
        transform: `translateX(${corrida}px) scale(${0.6 + 0.4 * entrada})`, transformOrigin: "50% 100%",
        opacity: Math.min(1, entrada * 2),
      }}>
        <Personaje pose={pose} style={{ width: 840 }} />
      </div>

      <Tarjetas ep={ep} />
      <Ilustraciones ep={ep} />
    </AbsoluteFill>
  );
};

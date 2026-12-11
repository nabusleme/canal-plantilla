import React from "react";
import { FUENTE, PESO } from "./fuente";
import { C, ESTILO, radio } from "./estilo";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";

type Palabra = { texto: string; inicio: number; fin: number };

const MAX_POR_GRUPO = 3;
const MAX_LETRAS = 17; // así un grupo ocupa como máximo 2 líneas y no baja hasta el dibujo
const PAUSA = 0.2; // segundos de silencio que cortan un grupo

/** Agrupa las palabras en frases cortas, cortando en pausas. */
function agrupar(palabras: Palabra[]): Palabra[][] {
  const grupos: Palabra[][] = [];
  let actual: Palabra[] = [];
  palabras.forEach((w, i) => {
    const anterior = palabras[i - 1];
    const letras = actual.reduce((n, x) => n + x.texto.length + 1, 0) + w.texto.length;
    if (actual.length && (actual.length >= MAX_POR_GRUPO || letras > MAX_LETRAS
        || (anterior && w.inicio - anterior.fin > PAUSA))) {
      grupos.push(actual);
      actual = [];
    }
    actual.push(w);
  });
  if (actual.length) grupos.push(actual);
  return grupos;
}

/** caja: otra posición (los videos largos horizontales); por defecto, la del Short. */
export const Subtitulos: React.FC<{ palabras: Palabra[]; caja?: React.CSSProperties; escala?: number }> = ({ palabras, caja, escala = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const grupos = React.useMemo(() => agrupar(palabras), [palabras]);

  // El grupo visible es el último que ya empezó (se mantiene en pantalla durante las pausas)
  // El primero se ve desde el cuadro 0 (la voz parte una fracción de segundo después): gancho a la vista
  const grupo = [...grupos].reverse().find((g, i) => i === grupos.length - 1 || g[0].inicio <= t + 0.05);
  if (!grupo || t > grupo[grupo.length - 1].fin + 0.6) return null;

  // Una sola palabra muy larga también se achica para no pasar de 2 líneas
  const largo = Math.max(...grupo.map((w) => w.texto.length));
  const tamano = (largo > 13 ? 84 : largo > 11 ? 96 : 104) * escala;
  const caj = ESTILO.subtitulos === "caja";
  const sombra = ESTILO.subtitulos === "sombra";
  const pop = grupo === grupos[0] ? 1 : interpolate(t - grupo[0].inicio, [0, 0.12], [0.85, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  return (
    <div style={{
      position: "absolute", top: 330, left: 60, right: 60, height: 320,
      display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap",
      gap: "0 28px", textAlign: "center", transform: `scale(${pop})`, ...caja,
    }}>
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: "0 28px",
        ...(caj ? { background: C.principal, border: `8px solid ${C.tinta}`, borderRadius: radio(36),
          padding: "14px 36px", boxShadow: `0 12px 0 ${C.tinta}` } : {}),
      }}>
      {grupo.map((w, i) => {
        const activa = t >= w.inicio && t < w.fin + 0.05;
        return (
          <span key={i} style={{
            fontFamily: FUENTE, fontWeight: PESO, fontSize: tamano,
            lineHeight: 1.1, textTransform: "uppercase",
            color: activa ? C.acento : "#ffffff",
            // contorno: borde grueso; sombra: borde fino y sombra larga; caja: sobre un recuadro de color
            WebkitTextStroke: caj ? `${tamano * 0.06}px ${C.tinta}` : sombra ? `${tamano * 0.08}px ${C.tinta}` : `14px ${C.tinta}`,
            paintOrder: "stroke fill",
            textShadow: caj ? "none" : sombra ? `${tamano * 0.07}px ${tamano * 0.1}px 0 ${C.oscuro}` : `0 8px 0 ${C.tinta}`,
          }}>
            {w.texto}
          </span>
        );
      })}
      </div>
    </div>
  );
};

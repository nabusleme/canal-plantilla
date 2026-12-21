/**
 * Música de fondo y efectos de sonido (opcionales). Los elige automatizacion/producir.py desde la carpeta
 * sonidos/ del repo; si no hay archivos, el episodio no trae "musica" ni "efectos" y aquí no suena nada.
 */
import React from "react";
import { Audio, interpolate, Sequence, staticFile, useVideoConfig } from "remotion";
import { FPS } from "../guion";
import type { Episodio3D } from "./Short3D";

export type TipoEfecto = "whoosh" | "pop" | "ding" | "boing";
export type Efectos = Partial<Record<TipoEfecto, string[]>>;

const MUSICA = 0.1; // bajito: la voz manda
const VOLUMEN: Record<TipoEfecto, number> = { whoosh: 0.35, pop: 0.4, ding: 0.45, boing: 0.3 };
const PRIORIDAD: Record<TipoEfecto, number> = { ding: 3, whoosh: 2, pop: 1, boing: 0 };
const SEPARACION = 0.3; // segundos: dos efectos más juntos que esto se pisan

type Golpe = { t: number; tipo: TipoEfecto };

/** Cuándo suena cada efecto: cambio de toma (whoosh), titular (pop), remate (ding), saltito (boing). */
export const golpes = (ep: Episodio3D): Golpe[] => {
  const g: Golpe[] = [];
  if (ep.gancho) g.push({ t: 0.05, tipo: "pop" });
  ep.tomas.slice(1).forEach((x) => g.push({ t: Math.max(0, x.desde - 0.08), tipo: "whoosh" }));
  if (ep.trivia) g.push({ t: ep.trivia.revela, tipo: "ding" });
  else ep.momentos.sorpresa.slice(1).forEach((s) => g.push({ t: s.desde, tipo: "ding" }));
  let previo = -99;
  for (const e of ep.momentos.enfasis) {
    if (e < 0.5 || e - previo < 2) continue; // igual que el golpe de zoom: no más de uno cada 2 s
    previo = e;
    g.push({ t: e, tipo: "boing" });
  }
  // si dos se pisan, queda el más importante
  const elegidos: Golpe[] = [];
  for (const x of [...g].sort((a, b) => PRIORIDAD[b.tipo] - PRIORIDAD[a.tipo] || a.t - b.t)) {
    if (!elegidos.some((y) => Math.abs(y.t - x.t) < SEPARACION)) elegidos.push(x);
  }
  return elegidos.sort((a, b) => a.t - b.t);
};

export const Sonidos: React.FC<{ ep: Episodio3D }> = ({ ep }) => {
  const { durationInFrames } = useVideoConfig();
  const efectos = ep.efectos ?? {};
  const usados: Partial<Record<TipoEfecto, number>> = {};
  const lista = golpes(ep).filter((x) => (efectos[x.tipo]?.length ?? 0) > 0);
  return (
    <>
      {ep.musica ? (
        <Audio
          src={staticFile(ep.musica)}
          loop
          volume={(f) => MUSICA * interpolate(f, [0, 0.4 * FPS, durationInFrames - 1.2 * FPS, durationInFrames],
            [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        />
      ) : null}
      {lista.map((x, i) => {
        const variantes = efectos[x.tipo]!;
        const n = usados[x.tipo] ?? 0;
        usados[x.tipo] = n + 1;
        const desde = Math.round(x.t * FPS);
        if (desde >= durationInFrames) return null;
        return (
          <Sequence key={i} from={desde} durationInFrames={Math.min(3 * FPS, durationInFrames - desde)}>
            <Audio src={staticFile(variantes[n % variantes.length])} volume={VOLUMEN[x.tipo]} />
          </Sequence>
        );
      })}
    </>
  );
};

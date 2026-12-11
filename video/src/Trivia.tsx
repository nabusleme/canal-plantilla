import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { FUENTE, PESO } from "./fuente";
import { alfa, C as COL, CORRECTO, radio } from "./estilo";
import { Episodio, panelVisible, suave, ventanaTrivia } from "./guion";

const TINTA = COL.tinta;
const VERDE = CORRECTO;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Tarjetas A, B y C en el panel de la izquierda; al revelar, la correcta se pone verde. */
export const Tarjetas: React.FC<{ ep: Episodio; caja?: React.CSSProperties }> = ({ ep, caja }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const tr = ep.trivia;
  const v = ventanaTrivia(ep);
  if (!tr || !v || t < v.desde || t > v.hasta + 0.35) return null;

  const visible = panelVisible(t, ep);
  const sale = interpolate(t, [v.hasta, v.hasta + 0.3], [1, 0], clamp); // da paso a los dibujos
  const revelado = interpolate(t, [tr.revela, tr.revela + 0.25], [0, 1], clamp);

  return (
    <div style={{
      position: "absolute", left: 36, top: 690, width: 520, height: 640,
      display: "flex", flexDirection: "column", justifyContent: "center", gap: 26,
      transform: `translateX(${(1 - visible) * -580}px)`, opacity: sale, ...caja,
    }}>
      {tr.opciones.map((o, i) => {
        const esCorrecta = i === tr.correcta;
        // Ya están desde el comienzo; cuando el personaje nombra una, da un saltito
        const nombrada = t - (o.desde - 0.1);
        const entra = nombrada >= 0 && nombrada < 0.35 ? 1 + 0.1 * Math.sin((Math.PI * nombrada) / 0.35) : 1;
        const latido = esCorrecta && revelado > 0 ? 1 + 0.06 * Math.sin(Math.PI * Math.min(1, (t - tr.revela) / 0.5)) : 1;
        const fondo = esCorrecta ? alfa(CORRECTO, revelado) : "#fff";
        return (
          <div key={o.letra} style={{
            display: "flex", alignItems: "center", gap: 22, minHeight: 178, padding: "12px 22px",
            background: revelado > 0 && esCorrecta ? VERDE : fondo,
            border: `8px solid ${TINTA}`, borderRadius: radio(40), boxShadow: `0 12px 0 ${TINTA}`,
            transform: `scale(${entra * latido}) rotate(${(i - 1) * -1.5}deg)`,
            opacity: esCorrecta ? 1 : 1 - 0.6 * revelado,
          }}>
            <div style={{
              flex: "0 0 auto", width: 108, height: 108, borderRadius: "50%", display: "flex",
              alignItems: "center", justifyContent: "center", fontFamily: FUENTE, fontWeight: PESO, fontSize: 64,
              background: esCorrecta && revelado > 0 ? "#fff" : COL.principal,
              color: esCorrecta && revelado > 0 ? VERDE : "#fff", border: `6px solid ${TINTA}`,
            }}>
              {esCorrecta && revelado > 0.5 ? (
                <svg width={60} height={60} viewBox="0 0 60 60">
                  <path d="M12 31 L25 44 L49 16" fill="none" stroke={VERDE} strokeWidth={11}
                    strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : o.letra}
            </div>
            <div style={{
              fontFamily: FUENTE, fontWeight: PESO, fontSize: o.texto.length > 16 ? 44 : o.texto.length > 9 ? 52 : 64, lineHeight: 1.08,
              color: esCorrecta && revelado > 0 ? "#fff" : TINTA, textTransform: "uppercase",
              WebkitTextStroke: esCorrecta && revelado > 0 ? `8px ${TINTA}` : undefined, paintOrder: "stroke fill",
            }}>
              {o.texto}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Cuenta regresiva 3, 2, 1 en grande mientras el personaje piensa. */
export const Cuenta: React.FC<{ ep: Episodio; caja?: React.CSSProperties }> = ({ ep, caja }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const tr = ep.trivia;
  if (!tr) return null;
  const tics = tr.tics;
  const visible = suave(t, tr.cuenta, 0.2);
  if (visible <= 0) return null;

  const rel = t - tr.cuenta.desde;
  const n = tics.filter((s) => rel >= s - 0.05).length; // cuántos tics ya sonaron
  const numero = Math.max(1, tics.length - Math.max(0, n - 1));
  const desde = tics[Math.max(0, n - 1)] ?? 0;
  const golpe = interpolate(rel - desde, [0, 0.12, 0.3], [0.6, 1.15, 1], clamp);
  const progreso = Math.min(1, Math.max(0, rel / (tr.cuenta.hasta - tr.cuenta.desde)));
  const R = 140;
  const C = 2 * Math.PI * (R - 22);

  return (
    <div style={{
      position: "absolute", top: 300, left: 0, right: 0, height: 380, display: "flex",
      flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: visible, ...caja,
    }}>
      <div style={{
        fontFamily: FUENTE, fontWeight: PESO, fontSize: 64, color: "#fff", WebkitTextStroke: `12px ${TINTA}`,
        paintOrder: "stroke fill", textShadow: `0 6px 0 ${TINTA}`, marginBottom: 6,
      }}>
        ¡PIENSA!
      </div>
      <svg width={320} height={320} viewBox="-160 -160 320 320">
        <circle r={R} fill={COL.acento} stroke={TINTA} strokeWidth={10} />
        <circle r={R - 22} fill="none" stroke="#fff" strokeWidth={18} strokeLinecap="round"
          strokeDasharray={`${C * (1 - progreso)} ${C}`} transform="rotate(-90)" opacity={0.8} />
        <text y={58} textAnchor="middle" fontFamily={FUENTE} fontWeight={PESO} fontSize={170} fill={TINTA}
          transform={`scale(${n > 0 ? golpe : 1})`}>
          {n > 0 ? numero : 3}
        </text>
      </svg>
    </div>
  );
};

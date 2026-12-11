import React from "react";
import { FUENTE, PESO } from "./fuente";
import { C, radio } from "./estilo";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Episodio, panelVisible } from "./guion";

const TINTA = "#1a1a1a";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const CORAZON = "M0 22 C-34 0 -26 -34 0 -16 C26 -34 34 0 0 22 Z";

/** Aparece con un rebote: 0 → 1.12 → 1 en ~0.3 s desde `desde`. */
const pop = (t: number, desde: number) =>
  interpolate(t - desde, [0, 0.18, 0.3], [0, 1.12, 1], clamp);

const latido = (t: number) => 1 + 0.08 * Math.max(0, Math.sin(2 * Math.PI * t * 1.6)) ** 4;

export const Pulpo: React.FC<{ t: number; tres?: number | null }> = ({ t, tres = null }) => {
  const tentaculos = [-75, -45, -15, 15, 45, 75];
  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%">
      {tentaculos.map((dx, i) => {
        const w = 10 * Math.sin(2 * Math.PI * (t * 1.2 + i * 0.17));
        const x = 100 + dx * 0.55;
        return (
          <path key={i} fill="none" stroke="#a855f7" strokeWidth={15} strokeLinecap="round"
            d={`M${x} 105 Q${x + dx * 0.25 + w} 140 ${x + dx * 0.45 - w} 175`} />
        );
      })}
      <ellipse cx={100} cy={78} rx={58} ry={54} fill="#c084fc" stroke={TINTA} strokeWidth={5} />
      <ellipse cx={80} cy={84} rx={8} ry={11} fill={TINTA} />
      <ellipse cx={120} cy={84} rx={8} ry={11} fill={TINTA} />
      <circle cx={77} cy={80} r={3} fill="#fff" />
      <circle cx={117} cy={80} r={3} fill="#fff" />
      <path d="M90 102 Q100 110 110 102" fill="none" stroke={TINTA} strokeWidth={4} strokeLinecap="round" />
      <ellipse cx={64} cy={98} rx={9} ry={6} fill="#f9a8d4" />
      <ellipse cx={136} cy={98} rx={9} ry={6} fill="#f9a8d4" />
      {tres !== null && [60, 100, 140].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i === 1 ? 14 : 26}) scale(${0.7 * pop(t, tres + i * 0.2) * latido(t + i * 0.2)})`}>
          <path d={CORAZON} fill="#ef4444" stroke={TINTA} strokeWidth={4} />
        </g>
      ))}
    </svg>
  );
};

const Corazones: React.FC<{ t: number; desde: number }> = ({ t, desde }) => (
  <svg viewBox="0 0 200 200" width="100%" height="100%">
    {[45, 100, 155].map((x, i) => {
      const s = pop(t, desde + i * 0.28) * latido(t + i * 0.2);
      return (
        <g key={x} transform={`translate(${x} ${i === 1 ? 95 : 120}) scale(${1.35 * s})`}>
          <path d={CORAZON} fill="#ef4444" stroke={TINTA} strokeWidth={4} />
          <ellipse cx={-10} cy={-12} rx={5} ry={3} fill="#fff" opacity={0.7} transform="rotate(-30 -10 -12)" />
        </g>
      );
    })}
  </svg>
);

export const Gota: React.FC<{ t: number }> = ({ t }) => (
  <svg viewBox="0 0 200 200" width="100%" height="100%">
    <g transform={`translate(0 ${4 * Math.sin(2 * Math.PI * t * 0.8)})`}>
      <path d="M100 20 C100 20 45 90 45 125 A55 55 0 0 0 155 125 C155 90 100 20 100 20 Z"
        fill="#2563eb" stroke={TINTA} strokeWidth={5} />
      <ellipse cx={75} cy={110} rx={9} ry={18} fill="#fff" opacity={0.45} transform="rotate(20 75 110)" />
      <text x={100} y={148} textAnchor="middle" fontFamily={FUENTE} fontSize={46} fill="#fff">Cu</text>
    </g>
  </svg>
);

const Pausa: React.FC<{ t: number; desde: number; enfasis: number[] }> = ({ t, desde, enfasis }) => {
  // El corazón late hasta "se detiene" y luego queda quieto y gris
  const detenido = enfasis.find((e) => e > desde) ?? desde + 1;
  const gris = interpolate(t, [detenido, detenido + 0.3], [0, 1], clamp);
  const s = gris > 0 ? 1 : latido(t);
  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%">
      <g transform={`translate(100 95) scale(${2.6 * s})`}>
        <path d={CORAZON} fill={gris > 0.5 ? "#9ca3af" : "#ef4444"} stroke={TINTA} strokeWidth={2} />
      </g>
      <g opacity={gris} transform={`translate(100 95) scale(${0.6 + 0.4 * gris})`}>
        <circle r={36} fill="#fff" stroke={TINTA} strokeWidth={5} />
        <rect x={-14} y={-18} width={9} height={36} rx={3} fill={TINTA} />
        <rect x={5} y={-18} width={9} height={36} rx={3} fill={TINTA} />
      </g>
    </svg>
  );
};

/**
 * SVG de la IA (ya validado en Python: sin scripts, eventos ni enlaces).
 * Se recorta solo al tamaño real del dibujo, para que llene el recuadro aunque la IA lo haya hecho chico.
 */
export const SvgIA: React.FC<{ svg: string; t: number }> = ({ svg, t }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const html = React.useMemo(() => svg.replace(/<script[\s\S]*?<\/script>/gi, ""), [svg]);
  React.useLayoutEffect(() => {
    const el = ref.current?.querySelector("svg");
    if (!el) return;
    el.setAttribute("width", "100%");
    el.setAttribute("height", "100%");
    el.setAttribute("preserveAspectRatio", "xMidYMid meet");
    el.style.overflow = "visible";
    try {
      const b = el.getBBox();
      if (b.width > 10 && b.height > 10) {
        const m = Math.max(b.width, b.height) * 0.05 + 5; // margen para el grosor del contorno
        el.setAttribute("viewBox", `${b.x - m} ${b.y - m} ${b.width + 2 * m} ${b.height + 2 * m}`);
      }
    } catch {
      // si el navegador no puede medirlo, queda con su viewBox original
    }
  }, [html]);
  const flota = 6 * Math.sin(2 * Math.PI * t * 0.7);
  const giro = 2 * Math.sin(2 * Math.PI * t * 0.45);
  return (
    <div ref={ref} dangerouslySetInnerHTML={{ __html: html }}
      style={{ width: "100%", height: "100%", transform: `translateY(${flota}px) rotate(${giro}deg)` }} />
  );
};

/** Panel a la izquierda que muestra la ilustración del momento. */
export const Ilustraciones: React.FC<{ ep: Episodio; caja?: React.CSSProperties }> = ({ ep, caja }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const visible = panelVisible(t, ep);
  if (visible <= 0) return null;

  const actual = ep.ilustraciones.find((i) => t >= i.desde - 0.3 && t < i.hasta + 0.3);
  const ultima = [...ep.ilustraciones].reverse().find((i) => t >= i.desde);
  const item = actual ?? ultima;
  if (!item) return null;

  const desde = item.desde;
  const entra = pop(t, desde);

  return (
    <div style={{
      position: "absolute", left: 40, top: 720, width: 490, height: 560,
      background: "#fff", border: `8px solid ${C.tinta}`, borderRadius: radio(48),
      boxShadow: `0 14px 0 ${TINTA}`, display: "flex", flexDirection: "column", alignItems: "center",
      transform: `translateX(${(1 - visible) * -560}px) rotate(${-3 + 3 * visible}deg)`, ...caja,
    }}>
      <div style={{ width: 420, height: 420, marginTop: 22, transform: `scale(${entra})` }}>
        {item.componente === "pulpo" && <Pulpo t={t} tres={ep.momentos.tres ?? null} />}
        {item.componente === "corazones" && <Corazones t={t} desde={desde + 0.1} />}
        {item.componente === "gota" && <Gota t={t} />}
        {item.componente === "pausa" && <Pausa t={t} desde={desde} enfasis={ep.momentos.enfasis} />}
        {!item.componente && item.svg && <SvgIA svg={item.svg} t={t} />}
      </div>
      <div style={{
        fontFamily: FUENTE, fontSize: item.etiqueta.length > 16 ? 34 : item.etiqueta.length > 12 ? 40 : 50, color: C.principal, marginTop: 6, fontWeight: PESO,
        transform: `scale(${entra})`, textAlign: "center", padding: "0 16px",
      }}>
        {item.etiqueta}
      </div>
    </div>
  );
};

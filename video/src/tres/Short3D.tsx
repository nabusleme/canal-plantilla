/**
 * Short en 3D hecho por código: la voz y los subtítulos vienen del episodio, y la imagen
 * es una lista de tomas (cada una con su escena del catálogo de escenas.tsx).
 * Si el episodio trae "trivia", encima van las tarjetas A/B/C y la cuenta regresiva.
 * Los textos de las tomas van en una capa 2D fija (arriba), no flotando en la escena: así no se
 * enciman con el contador, el titular del gancho ni entre ellos. Solo el letrero del pueblo y la
 * pizarra del laboratorio quedan dentro de la escena.
 *   npx remotion render Short3D out.mp4 --props=episodio.json --gl=angle
 */
import React from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill, Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { Efectos, Sonidos } from "./Sonidos";
import { FUENTE } from "../fuente";
import { largoTitular, Titular } from "../Miniaturas";
import { Episodio, FPS } from "../guion";
import { Cuenta, Tarjetas } from "../Trivia";
import { ESCENAS, Toma3D } from "./escenas";

/** gancho: titular grande de los primeros segundos (el mismo texto de la miniatura). */
/** musica/efectos: opcionales, desde la carpeta sonidos/ (ver Sonidos.tsx). */
export type Episodio3D = Episodio & { tomas: Toma3D[]; gancho?: string; musica?: string; efectos?: Efectos };

const GANCHO_DURA = 2.6; // segundos en pantalla

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Rebote 0→1 que parte en `desde` segundos (0 antes). */
const rebote = (t: number, desde: number, damping = 11, stiffness = 190, mass = 0.7) =>
  t < desde ? 0 : spring({ frame: (t - desde) * FPS, fps: FPS, config: { damping, stiffness, mass } });

/**
 * Entrada de una palabra (tipografía cinética): sube desde abajo, pasa un poco de su tamaño y se asienta.
 * Las palabras van escalonadas (`paso` segundos entre una y otra), nunca todas a la vez.
 */
const entradaPalabra = (t: number, desde: number, i: number, paso = 0.045): React.CSSProperties => {
  // corta (~0,25 s todo el rótulo): si dura más, un cuadro a medio armar parece texto cortado
  const d = desde + i * paso;
  const s = t < d ? 0 : rebote(t, d, 16, 320, 0.6);
  // la línea entera se ve desde el primer cuadro (todas las palabras a la vez); lo escalonado es solo cómo
  // se asienta cada una. Con palabras que faltaban, Gemini leía el rótulo a medio armar como "texto cortado"
  const o = interpolate(t, [desde, desde + 0.06], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  // el sobrepaso del rebote va solo en la subida: si la palabra crece más de su tamaño se monta sobre la
  // siguiente (Gemini vio "ATARDECERNARANJO" encimado)
  return { opacity: o, transform: `translateY(${(1 - s) * 0.4}em) scale(${0.8 + 0.2 * Math.min(1, s)})` };
};

/**
 * Titular del gancho. Se lee completo desde el primer cuadro (no hay tiempo que perder), pero cada palabra
 * da un golpe en su turno, como si alguien lo dijera fuerte; al final las palabras se van hacia arriba
 * una tras otra, acelerando (ease-in).
 */
const Gancho: React.FC<{ texto: string; top?: number; dura?: number }> = ({ texto, top = 210, dura = GANCHO_DURA }) => {
  const t = useCurrentFrame() / FPS;
  if (t > dura + 0.2) return null;
  const bajoCartel = top > 250;
  // más abajo (trivia, bajo el cartel) va más chico: no debe llegar a las tarjetas A/B/C (top 640)
  const tam = Math.min(bajoCartel ? 112 : 150, 900 / (largoTitular(texto) * 0.8));
  const porPalabra = (i: number, n: number): React.CSSProperties => {
    // golpe: crece rápido y vuelve con un pequeño rebote (Easing.back), una palabra cada 0,16 s
    const g0 = 0.05 + i * 0.16;
    const sube = interpolate(t, [g0, g0 + 0.08], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    const baja = interpolate(t, [g0 + 0.08, g0 + 0.34], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2.2)) });
    // salta hacia arriba y crece apenas: si crece mucho se come el espacio entre palabras ("LASALVÓ")
    const golpe = sube - baja;
    // salida escalonada: la primera palabra se va antes
    const s0 = dura - 0.4 + (i / Math.max(1, n - 1)) * 0.15;
    const sale = interpolate(t, [s0, s0 + 0.28], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
    // bajo el cartel TRIVIA no se va hacia arriba (pasaría por encima del cartel): se encoge y se apaga
    const arriba = bajoCartel ? 0 : 160;
    return { opacity: 1 - sale, transform: `translateY(${-0.13 * tam * golpe - arriba * sale}px) rotate(${-4 * sale}deg) scale(${(1 + 0.05 * golpe) * (bajoCartel ? 1 - 0.25 * sale : 1)})` };
  };
  return (
    <div style={{ position: "absolute", top, width: "100%", display: "flex", justifyContent: "center", transform: "rotate(-3deg)" }}>
      <Titular texto={texto} tam={tam} ancho={960} porPalabra={porPalabra} />
    </div>
  );
};

const FUNDIDO = 0.25; // segundos de mezcla entre tomas

/** Textos que se quedan dentro de la escena (son parte del decorado). */
const DENTRO: Partial<Record<Toma3D["escena"], "texto">> = { pueblo: "texto", laboratorio: "texto" };

const estiloRotulo = (tam: number, color: string): React.CSSProperties => ({
  display: "inline-block", fontFamily: FUENTE, fontSize: tam, lineHeight: 1.05, color, maxWidth: 980,
  WebkitTextStroke: `${Math.round(tam * 0.16)}px #1e1b4b`, paintOrder: "stroke fill",
  textShadow: `0 ${Math.round(tam * 0.09)}px 0 rgba(0,0,0,0.35)`,
});

/** Rótulo de arriba (blanco) y segundo rótulo (amarillo): entra palabra por palabra, con rebote. */
const Rotulo: React.FC<{ texto: string; t: number; desde: number; top: number; tam: number; color: string }> =
  ({ texto, t, desde, top, tam, color }) => {
    if (t < desde) return null;
    const ajuste = Math.min(tam, 940 / (texto.length * 0.82)); // siempre en una sola línea: no tapa lo de abajo
    const palabras = texto.split(/\s+/).filter(Boolean);
    return (
      <div aria-label={texto} style={{ position: "absolute", top, width: "100%", textAlign: "center" }}>
        <span style={{ ...estiloRotulo(ajuste, color), whiteSpace: "nowrap" }}>
          {palabras.map((p, i) => (
            <span key={i} aria-hidden style={{ display: "inline-block", marginRight: i < palabras.length - 1 ? "0.32em" : 0, ...entradaPalabra(t, desde, i) }}>{p}</span>
          ))}
        </span>
      </div>
    );
  };

const Toma: React.FC<{ toma: Toma3D; boca: number[]; primera: boolean; inicioCuadro: number; libreDesde: number;
  dicho?: number }> = ({ toma: original, boca, primera, inicioCuadro, libreDesde, dicho }) => {
  const frame = useCurrentFrame(); // local a la toma
  const { width, height } = useVideoConfig();
  const Escena = ESCENAS[original.escena];
  const t = frame / FPS;
  // los textos que no son decorado salen de la escena y van a la capa 2D
  const dentro = DENTRO[original.escena];
  const rotulo1 = dentro === "texto" ? undefined : original.texto;
  const rotulo2 = original.texto2;
  const toma: Toma3D = { ...original, texto: dentro === "texto" ? original.texto : undefined, texto2: undefined };
  const dur = toma.hasta - toma.desde;
  // no aparecen mientras está el titular del gancho (libreDesde, en segundos de esta toma)
  const d1 = Math.max(0.35, libreDesde);
  const d2 = Math.max(Math.min(1.4, dur * 0.4), d1 + 0.5);
  const topContador = rotulo1 ? 400 : 250;
  // pegado al contador: más abajo cae sobre el gorro del personaje
  const top2 = toma.contador ? topContador + (toma.contador.sufijo.trim() ? 245 : 175) : rotulo1 ? 400 : 250;
  // corte directo (el fundido dejaba ver al personaje duplicado, "efecto fantasma"); la entrada la marca el zoom
  const opacidad = 1;
  // la primera toma parte con un acercamiento que se suelta: movimiento desde el primer cuadro
  const zoom = primera ? interpolate(t, [0, 0.7], [1.12, 1], { extrapolateRight: "clamp", easing: (x) => 1 - (1 - x) ** 3 })
    : interpolate(t, [0, 0.45], [1.09, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ opacity: opacidad, transform: `scale(${zoom})` }}>
      {toma.foto && <Fotos srcs={toma.fotos?.length ? toma.fotos : [toma.foto]} t={t} dur={dur} />}
      <ThreeCanvas width={width} height={height} shadows="soft" dpr={1}
        gl={{ antialias: true, preserveDrawingBuffer: true, alpha: !!toma.foto, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
        <Escena t={t} dur={dur} boca={boca[inicioCuadro + frame] ?? 0} toma={toma} />
      </ThreeCanvas>
      {toma.escena === "microscopio" && <Lente />}
      {rotulo1 && <Rotulo texto={rotulo1} t={t} desde={d1} top={230} tam={104} color="#ffffff" />}
      {/* el número llega cuando la voz lo dice (dicho: segundos de esta toma), no al empezar la toma: en la
          Luna el "23°" aparecía 5 s antes de "23 grados" */}
      {toma.contador && <Contador t={t} dur={dur} top={topContador}
        desde={dicho === undefined ? d1 : Math.max(d1, dicho - 1.1)} {...toma.contador} />}
      {rotulo2 && <Rotulo texto={rotulo2} t={t} desde={d2} top={top2} tam={96} color="#facc15" />}
    </AbsoluteFill>
  );
};

/** Imágenes de fondo de la escena "foto": se reparten la toma en partes iguales, con corte directo (cada 1,5 a
 * 2 s, como los canales virales). Cada una entra con un pequeño golpe de zoom que frena al llegar (ease-out) y
 * después se acerca despacio (sin movimiento se ve como diapositiva), alternando hacia arriba y hacia abajo.
 * La sombra de arriba hace que el rótulo blanco se lea sobre cielos claros. */
const Fotos: React.FC<{ srcs: string[]; t: number; dur: number }> = ({ srcs, t, dur }) => {
  const n = srcs.length;
  const tramo = Math.max(dur, 0.5) / n;
  const i = Math.min(n - 1, Math.max(0, Math.floor(t / tramo)));
  const tl = t - i * tramo;
  // la primera imagen ya entra con el zoom de la toma: el golpe es solo para los cortes de dentro
  const golpe = i === 0 ? 0 : interpolate(tl, [0, 0.35], [0.06, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const k = interpolate(tl, [0, Math.max(tramo, 0.5)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const sentido = i % 2 === 0 ? -1 : 1;
  return (
    <AbsoluteFill>
      <Img src={staticFile(srcs[i])} style={{ width: "100%", height: "100%", objectFit: "cover",
        transform: `scale(${1.04 + 0.06 * k + golpe}) translateY(${12 * sentido * k}px)` }} />
      {/* la siguiente queda cargada de antemano: sin parpadeo en el corte */}
      {i + 1 < n && <Img src={staticFile(srcs[i + 1])} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} />}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.35) 100%)" }} />
    </AbsoluteFill>
  );
};

/** Máscara redonda del ocular del microscopio, con retícula. */
const Lente: React.FC = () => (
  <>
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 46%, rgba(0,0,0,0) 0, rgba(0,0,0,0) 470px, rgba(0,0,0,0.55) 490px, #05070a 520px)" }} />
    <div style={{ position: "absolute", left: 540 - 1, top: 883 - 380, width: 2, height: 760, background: "rgba(20,60,50,0.25)" }} />
    <div style={{ position: "absolute", left: 540 - 380, top: 883 - 1, width: 760, height: 2, background: "rgba(20,60,50,0.25)" }} />
  </>
);

/** Ancho fijo para cada cifra: el número no "baila" mientras cuenta (como tabular-nums). */
const anchoCifra = (c: string) => (/\d/.test(c) ? "0.7em" : "0.34em");

/**
 * Número grande que cuenta hacia arriba (por ejemplo "243 DÍAS"), como una cifra de infografía:
 * 1) el número aparece con rebote, 2) sube rápido y frena al llegar (ease-out: "se asienta" en el valor),
 * 3) al llegar da un pequeño golpe, 4) la palabra de abajo entra suave, sin competir con el número.
 * Un año no cuenta: sus cifras caen una por una.
 */
const Contador: React.FC<{ t: number; dur: number; hasta: number; sufijo: string; top: number; desde: number }> = (
  { t, dur, hasta, sufijo, top, desde }) => {
  if (t < desde) return null;
  // segundos que tarda en llegar: siempre llega ~1 s antes del corte (en una toma corta quedaba en "19 AÑOS"
  // mientras la voz decía "veinte")
  const cuenta = Math.min(1.4, Math.max(0.35, dur - desde - 1.0));
  const k = interpolate(t, [desde + 0.1, desde + 0.1 + cuenta], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  // un año ("1889") no cuenta desde 0 ni lleva puntos; el resto sí: 2.500.000
  const anio = !sufijo.trim() && Number.isInteger(hasta) && hasta >= 1000 && hasta <= 2100;
  const n = anio ? String(hasta) : Math.round(hasta * k).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  // "1 AÑOS" no: en 1 la primera palabra va en singular (AÑOS→AÑO, MESES→MES, PIEZAS→PIEZA)
  if (n === "1") sufijo = sufijo.replace(/^(\S*?)(?:([LNRDSZJ])ES|S)\b/i, (_, raiz, c) => raiz + (c ?? ""));
  const entra = rebote(t, desde, 11, 170);
  const llega = anio ? desde + 0.1 + 0.08 * n.length : desde + 0.1 + cuenta;
  // golpe al llegar al valor final (sube rápido, vuelve con rebote)
  const golpe = 1 + 0.12 * interpolate(t, [llega, llega + 0.08], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) })
    - 0.12 * interpolate(t, [llega + 0.08, llega + 0.4], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  // un símbolo (°, %) va pegado al número, no solo y chiquito en la línea de abajo
  const simbolo = /^[°º%]$/.test(sufijo.trim()) ? sufijo.trim() : "";
  if (simbolo) sufijo = "";
  const final = (anio ? n : Math.round(hasta).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")) + simbolo;
  const tam = Math.min(150, 900 / (final.length * 0.7)); // el tamaño sale del número final: no cambia al contar
  const sufijoEntra = interpolate(t, [desde + 0.3, desde + 0.65], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <div aria-label={`${final} ${sufijo}`} style={{ position: "absolute", top, width: "100%", textAlign: "center" }}>
      <div aria-hidden style={{
        display: "inline-flex", justifyContent: "center", fontFamily: FUENTE, fontSize: tam, lineHeight: 1, color: "#facc15",
        WebkitTextStroke: "18px #1e1b4b", paintOrder: "stroke fill", textShadow: "0 10px 0 rgba(0,0,0,0.35)",
        transform: `scale(${(0.4 + 0.6 * entra) * golpe})`,
      }}>
        {(n + simbolo).split("").map((c, i) => {
          // año: cada cifra cae en su turno con rebote
          const cae = anio ? rebote(t, desde + 0.1 + i * 0.08, 10, 200) : 1;
          return (
            <span key={i} style={{
              display: "inline-block", width: anchoCifra(c), textAlign: "center",
              opacity: anio ? Math.min(1, cae * 3) : 1, transform: anio ? `translateY(${(1 - cae) * -0.7}em)` : undefined,
            }}>{c}</span>
          );
        })}
      </div>
      {sufijo.trim() && (
        <div aria-hidden style={{
          fontFamily: FUENTE, fontSize: sufijo.length > 14 ? 54 : 64, color: "#fff", WebkitTextStroke: "12px #1e1b4b", paintOrder: "stroke fill",
          opacity: sufijoEntra, transform: `translateY(${(1 - sufijoEntra) * 18}px)`,
        }}>{sufijo}</div>
      )}
    </div>
  );
};

/** Agrupa las palabras en "páginas" de hasta 3 (corta antes en pausas o al terminar una frase). */
const paginas = (palabras: Episodio["palabras"]) => {
  const res: number[][] = [];
  let actual: number[] = [];
  palabras.forEach((p, i) => {
    const prev = palabras[i - 1];
    const corta = actual.length >= 3 || (prev && (p.inicio - prev.fin > 0.35 || /[.!?…;:]$/.test(prev.texto)));
    if (corta && actual.length) { res.push(actual); actual = []; }
    actual.push(i);
  });
  if (actual.length) res.push(actual);
  return res;
};

/**
 * Escenas donde la cara del personaje queda a la altura del subtítulo, a un lado: ahí el subtítulo se corre
 * hacia el otro lado para no taparla (encuadre: el personaje en un tercio, el texto en el otro).
 */
const CARA_ABAJO: Partial<Record<Toma3D["escena"], "derecha" | "izquierda">> = {
  laboratorio: "derecha", superficie: "derecha", estructura: "izquierda",
};

/** Subtítulo estilo Shorts: grupos de 2-3 palabras; cada palabra salta al decirse y la que suena va en amarillo. */
const Subtitulo: React.FC<{ ep: Episodio3D; hasta?: number }> = ({ ep, hasta = Infinity }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const toma = ep.tomas.find((x) => t >= x.desde && t < x.hasta);
  const lado = toma && toma.pompon !== false ? CARA_ABAJO[toma.escena] : undefined;
  const grupos = React.useMemo(() => paginas(ep.palabras), [ep.palabras]);
  if (t >= hasta) return null;
  const P = ep.palabras;
  const g = grupos.find((g, k) => {
    const fin = grupos[k + 1] ? P[grupos[k + 1][0]].inicio : P[g[g.length - 1]].fin + 0.3;
    return t >= P[g[0]].inicio && t < fin;
  });
  if (!g) return null;
  // siempre en UNA línea: con dos, la de arriba tapa la cara del personaje (lo vio la revisión de diseño)
  const letras = g.reduce((n, i) => n + P[i].texto.length, 0) + g.length;
  const tam = Math.min(96, (lado ? 680 : 900) / (letras * 0.6));
  const caja = lado === "derecha" ? { left: 30, right: 330 } : lado === "izquierda" ? { left: 330, right: 30 } : { left: 40, right: 40 };
  return (
    <div style={{ position: "absolute", bottom: 400, ...caja, textAlign: "center", lineHeight: 1.08, whiteSpace: "nowrap" }}>
      {g.map((i) => {
        const p = P[i];
        const texto = p.texto.replace(/[.,;:]+$/, "");
        const dicha = t >= p.inicio;
        const activa = dicha && t < (P[i + 1]?.inicio ?? p.fin + 0.3);
        const enfasis = ep.momentos.enfasis.some((e) => Math.abs(e - p.inicio) < 0.12);
        const s = spring({ frame: Math.round((t - p.inicio) * FPS), fps: FPS, config: { damping: 11, mass: 0.6, stiffness: 200 } });
        const grande = enfasis ? 1.14 : 1;
        return (
          <span key={i} style={{
            display: "inline-block", margin: `0 ${Math.round(tam * 0.2)}px`, fontFamily: FUENTE, fontSize: tam * grande,
            color: activa || enfasis ? "#facc15" : "#fff", visibility: dicha ? "visible" : "hidden",
            WebkitTextStroke: `${Math.round(tam * 0.16)}px #111`, paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,0.35)",
            transform: `translateY(${(1 - s) * 18}px) scale(${(0.82 + 0.18 * s) * (activa ? 1.06 : 1)})`,
          }}>{texto}</span>
        );
      })}
    </div>
  );
};

/** Segundo (dentro de la toma) en que la voz dice el número del contador, si lo dice con cifras. */
const numeroDicho = (ep: Episodio3D, toma: Toma3D): number | undefined => {
  if (!toma.contador) return undefined;
  const cifra = String(toma.contador.hasta);
  const p = ep.palabras.find((w) => w.inicio >= toma.desde - 0.05 && w.inicio < toma.hasta
    && w.texto.replace(/\D/g, "") === cifra);
  return p ? p.inicio - toma.desde : undefined;
};

/** Acercamiento corto en cada palabra de énfasis (interrupción de ritmo): sube rápido y vuelve suave. */
const golpeZoom = (t: number, enfasis: number[]) => {
  let previo = -99;
  let z = 0;
  for (const e of enfasis) {
    if (e - previo < 2) continue; // no más de uno cada 2 s
    previo = e;
    if (t >= e && t < e + 0.7) {
      const sube = interpolate(t - e, [0, 0.14], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
      const baja = interpolate(t - e, [0.14, 0.7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.sin) });
      z = Math.max(z, sube * (1 - baja));
    }
  }
  return 1 + 0.06 * z;
};

export const Short3D: React.FC<Episodio3D> = (ep) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const ultima = ep.tomas[ep.tomas.length - 1];
  // en la trivia el titular es la pregunta en corto: queda bajo el cartel TRIVIA mientras el personaje la dice
  const duraGancho = ep.trivia ? Math.min(4.5, Math.max(GANCHO_DURA, ep.trivia.opciones[0]?.desde ?? 0)) : GANCHO_DURA;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile(ep.audio)} />
      <Sonidos ep={ep} />
      <AbsoluteFill style={{ transform: `scale(${golpeZoom(frame / FPS, ep.momentos.enfasis)})` }}>
      {ep.tomas.map((t0, i) => {
        // con titular de gancho, la primera toma no lleva sus rótulos de arriba (se taparían). El texto que es
        // decorado (pizarra, letrero del pueblo) se queda: sin él la pizarra quedaba en blanco al empezar
        const enEscena = DENTRO[t0.escena] === "texto";
        const toma = i === 0 && ep.gancho ? { ...t0, texto: enEscena ? t0.texto : undefined, texto2: undefined } : t0;
        const desde = Math.round(toma.desde * FPS);
        const final = i === ep.tomas.length - 1 ? durationInFrames : Math.round((toma.hasta + FUNDIDO) * FPS);
        return (
          <Sequence key={i} from={desde} durationInFrames={Math.max(1, final - desde)}>
            <Toma toma={toma} boca={ep.boca} primera={i === 0} inicioCuadro={desde} dicho={numeroDicho(ep, toma)}
              libreDesde={(ep.gancho ? duraGancho + 0.15 : 0) - toma.desde} />
          </Sequence>
        );
      })}
      </AbsoluteFill>
      {/* viñeta suave y un toque cálido */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(10,10,30,0.38) 100%)" }} />
      {ep.gancho ? <Gancho texto={ep.gancho} top={ep.trivia ? 345 : 210} dura={duraGancho} /> : null}
      {ep.trivia ? <CapaTrivia ep={ep} /> : null}
      {/* en la despedida el letrero del personaje ya dice "¡SÍGUEME!": sin subtítulo encima */}
      <Subtitulo ep={ep} hasta={ultima?.accion === "despide" ? ultima.desde - 0.05 : Infinity} />
    </AbsoluteFill>
  );
};

/** Trivia: cartel "TRIVIA" arriba, tarjetas A/B/C a la izquierda (el personaje queda a la derecha) y la cuenta. */
const CapaTrivia: React.FC<{ ep: Episodio3D }> = ({ ep: ep0 }) => {
  const t = useCurrentFrame() / FPS;
  const ep: Episodio = ep0;
  const tr = ep.trivia!;
  // el cartel se va antes del corte a la primera toma que no es la del personaje pensando: si no, quedaba encima
  // del rótulo de esa toma (Gemini, trivia de Marte v2). Las tarjetas pueden seguir: van más abajo, a la izquierda
  const corte = ep0.tomas.find((x) => x.accion !== "piensa")?.desde ?? Infinity;
  const finCartel = Math.min(tr.hasta, corte);
  // el cartel cae desde arriba con rebote y se endereza; al final se va hacia arriba acelerando
  const cae = rebote(t, -0.2, 9, 160, 0.8); // ya casi está en el primer cuadro: el gancho a la vista
  // se va antes del cambio de toma: así no se cruza con el rótulo de la toma siguiente
  const sale = interpolate(t, [finCartel - 0.35, finCartel - 0.05], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <>
      {sale < 1 && (
        <div style={{
          position: "absolute", top: 110, width: "100%", display: "flex", justifyContent: "center",
          transform: `translateY(${(1 - cae) * -260 - sale * 260}px)`,
        }}>
          <div style={{
            fontFamily: FUENTE, fontSize: 84, color: "#1a1a1a", background: "#facc15", padding: "12px 56px",
            borderRadius: 999, border: "9px solid #1a1a1a", boxShadow: "0 12px 0 #1a1a1a",
            transform: `rotate(${-3 - (1 - cae) * 10}deg)`,
          }}>TRIVIA</div>
        </div>
      )}
      <Tarjetas ep={ep} caja={{ left: 30, top: 640, width: 600, height: 700 }} />
      <Cuenta ep={ep} />
    </>
  );
};

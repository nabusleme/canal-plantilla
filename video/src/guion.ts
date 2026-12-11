/**
 * Datos de un episodio. Los genera automatizacion/producir.py (o el ejemplo del pulpo)
 * y llegan al video como props: `npx remotion render Short out.mp4 --props=episodio.json`.
 * Todos los tiempos van en segundos.
 */
export type Palabra = { texto: string; inicio: number; fin: number };
export type Ventana = { desde: number; hasta: number };

export type Ilustracion = Ventana & {
  etiqueta: string;
  /** SVG dibujado por la IA (viewBox 0 0 200 200) */
  svg?: string;
  /** o una ilustración animada hecha a mano */
  componente?: "pulpo" | "corazones" | "gota" | "pausa";
};

export type Episodio = {
  audio: string; // ruta dentro de public/
  etiqueta: string; // texto del cartel de arriba
  palabras: Palabra[]; // para subtítulos (con signos ¿? ¡!)
  boca: number[]; // apertura de boca por cuadro (0..1)
  finVoz: number;
  momentos: {
    sorpresa: Ventana[];
    enfasis: number[];
    apuntaGorro: Ventana | null;
    salto: number | null;
    tres?: number | null; // solo ejemplo del pulpo: corazones sobre el pulpo
  };
  ilustraciones: Ilustracion[];
  /** Solo en las trivias */
  trivia?: Trivia;
};

export type Trivia = {
  opciones: { letra: string; texto: string; desde: number }[]; // desde: cuando el personaje la nombra
  correcta: number; // 0, 1 o 2
  cuenta: Ventana; // cuenta regresiva en silencio
  tics: number[]; // segundos desde cuenta.desde en que suena cada número (3, 2, 1)
  revela: number; // cuando dice la respuesta
  hasta: number; // cuando se van las tarjetas
};

/** Ventana en que se ven las tarjetas de la trivia (ya están en el primer cuadro). */
export const ventanaTrivia = (ep: Episodio): Ventana | null =>
  ep.trivia ? { desde: -0.4, hasta: ep.trivia.hasta } : null; // desde el cuadro 0: el gancho a la vista

export const FPS = 30;
export const COLA = 1.3; // segundos extra después de la voz

/** 0→1→0 con rampas suaves de `rampa` segundos en los bordes de la ventana. */
export function suave(t: number, v: Ventana | null, rampa = 0.25): number {
  if (!v) return 0;
  const x = Math.min((t - v.desde) / rampa, (v.hasta - t) / rampa);
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c); // smoothstep
}

/** Visibilidad del panel de ilustraciones (une ventanas seguidas para que no parpadee). */
export function panelVisible(t: number, ep: Episodio): number {
  const tarjetas = ventanaTrivia(ep);
  const vs: Ventana[] = [...ep.ilustraciones, ...(tarjetas ? [tarjetas] : [])].sort((a, b) => a.desde - b.desde);
  const unidas: Ventana[] = [];
  for (const v of vs) {
    const ult = unidas[unidas.length - 1];
    if (ult && v.desde - ult.hasta < 0.6) ult.hasta = Math.max(ult.hasta, v.hasta);
    else unidas.push({ desde: v.desde, hasta: v.hasta });
  }
  return Math.max(0, ...unidas.map((v) => suave(t, v, 0.3)));
}

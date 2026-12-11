import { interpolate } from "remotion";
import { Pose, POSE_BASE } from "./Personaje";
import { Episodio, panelVisible, suave } from "./guion";

const onda = (t: number, periodo: number) => Math.sin((2 * Math.PI * t) / periodo);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const DURACION_SALTO = 1.3;
const DURACION_ENFASIS = 0.35;

/** Calcula la postura del personaje en un cuadro dado. */
export function poseEn(frame: number, fps: number, ep: Episodio): Pose {
  const t = frame / fps;
  const p: Pose = { ...POSE_BASE };
  const hablando = t < ep.finVoz;
  const MOMENTOS = ep.momentos;

  // Respirar y parpadear (siempre)
  p.escalaY = 1 + 0.015 * onda(t, 3);
  const fase = (t % 4) / 4;
  p.ojos = interpolate(fase, [0.92, 0.95, 0.98], [1, 0.1, 1], clamp);

  // Hablar: boca según el volumen, cabeza que asiente, un brazo que gesticula
  p.boca = ep.boca[frame] ?? 0;
  if (hablando) {
    p.cabeza = 2 * onda(t, 1.8);
    p.cabezaY = 1.5 * onda(t, 0.9);
    p.brazoIzq = 12 * (1 - Math.cos((2 * Math.PI * t) / 1.8));
    p.cola = 2 * onda(t, 1.8);
  }

  // Sorpresa: ojos grandes
  const sorpresa = Math.max(0, ...MOMENTOS.sorpresa.map((v) => suave(t, v, 0.15)));
  p.ojosTam = 1 + 0.3 * sorpresa;

  // Cuando hay ilustración, mira hacia ella (a la izquierda)
  const panel = panelVisible(t, ep);
  p.miradaX = -7 * panel;
  p.cabeza += -4 * panel;

  // Sin saludo al comienzo: el video parte directo con el gancho (los primeros segundos deciden si se quedan)

  // "como mi gorro": levanta la mano hacia el gorro y mira arriba
  const gorro = suave(t, MOMENTOS.apuntaGorro, 0.15);
  if (gorro > 0) {
    p.saludo = -18 + 3 * onda(t, 0.5);
    p.cabeza += 5 * gorro;
  }

  // Saltitos de énfasis en palabras clave
  for (const e of MOMENTOS.enfasis) {
    const u = (t - e) / DURACION_ENFASIS;
    if (u >= 0 && u <= 1) {
      p.cuerpoY += -22 * Math.sin(Math.PI * u);
      p.escalaY *= 1 + 0.05 * Math.sin(Math.PI * u);
      p.escalaX *= 1 - 0.03 * Math.sin(Math.PI * u);
      p.sombra *= 1 - 0.15 * Math.sin(Math.PI * u);
    }
  }

  // Salto final: feliz
  if (MOMENTOS.salto !== null) {
    const u = (t - MOMENTOS.salto) / DURACION_SALTO;
    if (u >= 0) p.ojosFelices = true;
    if (u >= 0 && u <= 1) {
      const k = [0, 0.15, 0.4, 0.55, 0.78, 0.9, 1];
      p.cuerpoY = interpolate(u, k, [0, 0, -105, -110, 0, 0, 0], clamp);
      p.escalaX = interpolate(u, k, [1, 1.08, 0.95, 1, 1.06, 1, 1], clamp);
      p.escalaY = interpolate(u, k, [1, 0.86, 1.08, 1, 0.9, 1, 1], clamp);
      const brazos = interpolate(u, [0, 0.15, 0.4, 0.55, 0.85, 1], [0, 0, 110, 110, 0, 0], clamp);
      p.brazoIzq = brazos;
      p.brazoDer = -brazos;
      p.sombra = interpolate(u, [0, 0.15, 0.4, 0.55, 0.78, 1], [1, 1, 0.55, 0.55, 1, 1], clamp);
      p.cola = interpolate(u, [0, 0.15, 0.4, 0.6, 0.85, 1], [0, 0, -4, 8, 0, 0], clamp);
    }
  }

  return p;
}

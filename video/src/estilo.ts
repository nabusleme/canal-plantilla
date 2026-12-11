/**
 * Estilo visual del canal: colores, letra, fondo, subtítulos y esquinas.
 * Se elige en canal.json → "estilo": { "tema": "<uno de TEMAS>", ...cambios }.
 * Cualquier valor se puede cambiar encima del tema, por ejemplo:
 *   "estilo": { "tema": "selva", "fuente": "bangers", "colores": { "acento": "#f472b6" } }
 * Para ver todos los temas juntos: python scripts/muestras_estilo.py (desde video\).
 */
import React from "react";
import { getInputProps } from "remotion";
import canal from "../../canal.json";

export type Colores = {
  principal: string; // carteles, letras de trivia, gorro/bufanda del personaje de ejemplo
  oscuro: string; // sombras y piso del video largo
  medio: string; // brillos del personaje, degradados
  claro: string; // fondo del Short (arriba), círculo detrás del personaje (puede ser oscuro)
  muyClaro: string; // fondo del Short (abajo), pizarra del video largo (puede ser oscuro)
  acento: string; // palabra que se está diciendo, números, segunda línea del nombre
  tinta: string; // contornos y bordes
};
export type Fondo = "puntos" | "rayas" | "cuadricula" | "estrellas" | "ondas" | "liso";
export type EstiloSubtitulos = "contorno" | "caja" | "sombra";
export type Esquinas = "redondeadas" | "rectas";
export type NombreFuente = keyof typeof FUENTES;

export type Estilo = {
  colores: Colores;
  fuente: NombreFuente;
  fondo: Fondo;
  subtitulos: EstiloSubtitulos;
  esquinas: Esquinas;
};

/** Letras gruesas y legibles en un celular (Google Fonts, gratis). */
export const FUENTES = {
  archivo: { modulo: "ArchivoBlack", peso: "400", descripcion: "gruesa y seria (la del ejemplo)" },
  lilita: { modulo: "LilitaOne", peso: "400", descripcion: "redonda y simpática" },
  titan: { modulo: "TitanOne", peso: "400", descripcion: "redonda y muy gruesa, tipo caricatura" },
  luckiest: { modulo: "LuckiestGuy", peso: "400", descripcion: "de cómic, divertida" },
  bangers: { modulo: "Bangers", peso: "400", descripcion: "de cómic, alta y con energía" },
  bungee: { modulo: "Bungee", peso: "400", descripcion: "geométrica, retro de letrero" },
  fredoka: { modulo: "Fredoka", peso: "700", descripcion: "suave y amigable" },
  anton: { modulo: "Anton", peso: "400", descripcion: "alta y angosta, tipo titular" },
  righteous: { modulo: "Righteous", peso: "400", descripcion: "futurista, redondeada" },
  changa: { modulo: "ChangaOne", peso: "400", descripcion: "deportiva, con fuerza" },
} as const;

export const TEMAS: Record<string, Estilo & { descripcion: string }> = {
  clasico: {
    descripcion: "Azul y amarillo, puntos (el del canal de ejemplo)",
    colores: { principal: "#2563eb", oscuro: "#1d4ed8", medio: "#3b82f6", claro: "#dbeafe", muyClaro: "#eff6ff", acento: "#facc15", tinta: "#1a1a1a" },
    fuente: "archivo", fondo: "puntos", subtitulos: "contorno", esquinas: "redondeadas",
  },
  selva: {
    descripcion: "Verde y naranjo, rayas, letra redonda",
    colores: { principal: "#16a34a", oscuro: "#15803d", medio: "#22c55e", claro: "#dcfce7", muyClaro: "#f0fdf4", acento: "#fb923c", tinta: "#1c1917" },
    fuente: "lilita", fondo: "rayas", subtitulos: "contorno", esquinas: "redondeadas",
  },
  atardecer: {
    descripcion: "Naranjo y rosado, ondas, letra de caricatura",
    colores: { principal: "#ea580c", oscuro: "#c2410c", medio: "#f97316", claro: "#ffedd5", muyClaro: "#fff7ed", acento: "#f472b6", tinta: "#2a1410" },
    fuente: "titan", fondo: "ondas", subtitulos: "sombra", esquinas: "redondeadas",
  },
  espacial: {
    descripcion: "Morado y celeste, estrellas, letra futurista",
    colores: { principal: "#6d28d9", oscuro: "#4c1d95", medio: "#8b5cf6", claro: "#ede9fe", muyClaro: "#f5f3ff", acento: "#22d3ee", tinta: "#140a2e" },
    fuente: "righteous", fondo: "estrellas", subtitulos: "caja", esquinas: "redondeadas",
  },
  caramelo: {
    descripcion: "Rosado y menta, puntos, letra suave",
    colores: { principal: "#db2777", oscuro: "#be185d", medio: "#ec4899", claro: "#fce7f3", muyClaro: "#fdf2f8", acento: "#6ee7b7", tinta: "#2a0f1c" },
    fuente: "fredoka", fondo: "puntos", subtitulos: "contorno", esquinas: "redondeadas",
  },
  retro: {
    descripcion: "Rojo y crema, rayas, letra de letrero, esquinas rectas",
    colores: { principal: "#dc2626", oscuro: "#991b1b", medio: "#ef4444", claro: "#fef3c7", muyClaro: "#fffbeb", acento: "#fbbf24", tinta: "#1f1300" },
    fuente: "bungee", fondo: "rayas", subtitulos: "sombra", esquinas: "rectas",
  },
  comic: {
    descripcion: "Celeste y amarillo, puntos de cómic, letra de cómic",
    colores: { principal: "#0284c7", oscuro: "#075985", medio: "#0ea5e9", claro: "#e0f2fe", muyClaro: "#f0f9ff", acento: "#fde047", tinta: "#0a0a0a" },
    fuente: "luckiest", fondo: "puntos", subtitulos: "contorno", esquinas: "redondeadas",
  },
  noche: {
    descripcion: "Fondo oscuro, celeste y verde limón, cuadrícula, letra de titular, esquinas rectas",
    colores: { principal: "#0891b2", oscuro: "#155e75", medio: "#06b6d4", claro: "#1e293b", muyClaro: "#0f172a", acento: "#a3e635", tinta: "#020617" },
    fuente: "anton", fondo: "cuadricula", subtitulos: "caja", esquinas: "rectas",
  },
  deportivo: {
    descripcion: "Verde azulado y amarillo, cuadrícula, letra deportiva",
    colores: { principal: "#0f766e", oscuro: "#115e59", medio: "#14b8a6", claro: "#ccfbf1", muyClaro: "#f0fdfa", acento: "#facc15", tinta: "#04201d" },
    fuente: "changa", fondo: "cuadricula", subtitulos: "contorno", esquinas: "rectas",
  },
};

type Pedido = Partial<Omit<Estilo, "colores">> & { tema?: string; colores?: Partial<Colores> };
// Las muestras (scripts/muestras_estilo.py) prueban otro estilo sin tocar canal.json
const muestra = (getInputProps() as { estiloMuestra?: Pedido }).estiloMuestra;
const pedido: Pedido = muestra ?? ((canal as { estilo?: Pedido }).estilo) ?? {};
const base = TEMAS[pedido.tema ?? "clasico"] ?? TEMAS.clasico;

export const ESTILO: Estilo = {
  colores: { ...base.colores, ...(pedido.colores ?? {}) },
  fuente: pedido.fuente && pedido.fuente in FUENTES ? pedido.fuente : base.fuente,
  fondo: pedido.fondo ?? base.fondo,
  subtitulos: pedido.subtitulos ?? base.subtitulos,
  esquinas: pedido.esquinas ?? base.esquinas,
};
export const C = ESTILO.colores;
/** Verde de la respuesta correcta (igual en todos los temas: se entiende como "correcto"). */
export const CORRECTO = "#22c55e";
export const ROJO = "#ef4444";

/** Radio de esquinas según el estilo (las píldoras siguen redondas). */
export const radio = (px: number) => (ESTILO.esquinas === "rectas" ? Math.round(px * 0.25) : px);

/** "#rrggbb" + transparencia 0..1 → rgba(). */
export const alfa = (hex: string, a: number) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** Patrón de fondo (va encima de un color o degradado). `color` es el de las figuras. */
export const patron = (color: string, tam = 70): React.CSSProperties => {
  switch (ESTILO.fondo) {
    case "puntos":
      return { backgroundImage: `radial-gradient(${color} ${tam * 0.085}px, transparent ${tam * 0.1}px)`, backgroundSize: `${tam}px ${tam}px` };
    case "rayas":
      return { backgroundImage: `repeating-linear-gradient(-45deg, ${color} 0 ${tam * 0.22}px, transparent ${tam * 0.22}px ${tam * 0.6}px)` };
    case "cuadricula":
      return {
        backgroundImage: `linear-gradient(${color} 3px, transparent 3px), linear-gradient(90deg, ${color} 3px, transparent 3px)`,
        backgroundSize: `${tam}px ${tam}px`,
      };
    case "estrellas":
      return {
        backgroundImage: `radial-gradient(${color} ${tam * 0.05}px, transparent ${tam * 0.065}px), radial-gradient(${color} ${tam * 0.1}px, transparent ${tam * 0.12}px)`,
        backgroundSize: `${tam * 1.3}px ${tam * 1.3}px, ${tam * 3.1}px ${tam * 3.1}px`,
        backgroundPosition: `0 0, ${tam * 0.7}px ${tam * 1.1}px`,
      };
    case "ondas":
      return {
        backgroundImage: `radial-gradient(circle at 50% 100%, transparent ${tam * 0.32}px, ${color} ${tam * 0.33}px, ${color} ${tam * 0.42}px, transparent ${tam * 0.43}px)`,
        backgroundSize: `${tam}px ${tam * 0.55}px`,
      };
    default:
      return {};
  }
};

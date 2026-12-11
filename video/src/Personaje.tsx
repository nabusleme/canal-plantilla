import React from "react";
import { getInputProps } from "remotion";
import canal from "../../canal.json";
import { C } from "./estilo";
import { leerAspecto, PersonajeDibujo, type Pose } from "./personajeDibujo";

export { POSE_BASE, type Pose } from "./personajeDibujo";

// Piezas del personaje: canal.json → "personaje": { "aspecto": { piel, forma, sombrero, accesorio, cara } }
// (las muestras de estilo pueden probar otro aspecto sin tocar canal.json)
const muestra = (getInputProps() as { aspectoMuestra?: unknown }).aspectoMuestra;
export const ASPECTO = leerAspecto(muestra ?? (canal as { personaje?: { aspecto?: unknown } }).personaje?.aspecto);

/** El personaje con los colores del estilo del canal y su aspecto. */
export const Personaje: React.FC<{ pose: Pose; style?: React.CSSProperties }> = ({ pose, style }) => (
  <PersonajeDibujo pose={pose} colores={C} aspecto={ASPECTO} style={style} />
);

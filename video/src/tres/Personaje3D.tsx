/**
 * El personaje del canal en 3D, hecho solo con formas simples (sin modelos descargados).
 * Mide ~2,9 unidades de alto con los pies en y = 0, mirando hacia +z.
 *
 * Se arma solo desde el personaje 2D de canal.json ("personaje" → "aspecto"): cada pieza del dibujo
 * (forma, orejas, sombrero, ojos, nariz, cara, accesorio, cola, cuerpo) tiene su versión 3D en
 * PersonajeBase3D.tsx, que es el mismo archivo que usa la vista previa de la app.
 *
 * Opcional, solo si quieres forzar algo distinto al dibujo:
 *   "personaje_3d": { "piel": "#fdba74", "principal": "#e11d48", "cuerpo": "#e11d48",
 *                     "gorro": false, "bufanda": true, "orejas": "gato" }
 */
import React from "react";
import type { ThreeElements } from "@react-three/fiber";
import canal from "../../../canal.json";
import { C as ESTILO_C } from "../estilo";
import { leerAspecto, type Aspecto } from "../personajeDibujo";
import { PersonajeBase3D, type Pose3D } from "./PersonajeBase3D";

export { POSE3D_BASE, type Pose3D } from "./PersonajeBase3D";

type Config3D = { piel?: string; principal?: string; cuerpo?: string; gorro?: boolean; bufanda?: boolean; orejas?: string };
const CONF: Config3D = ((canal as Record<string, unknown>).personaje_3d ?? {}) as Config3D;

function aspectoFinal(): Aspecto {
  const a = { ...leerAspecto((canal as { personaje?: { aspecto?: unknown } }).personaje?.aspecto) } as Record<string, string>;
  if (CONF.gorro === true) a.sombrero = "gorro";
  if (CONF.gorro === false && a.sombrero === "gorro") a.sombrero = "ninguno";
  if (CONF.bufanda === true) a.accesorio = "bufanda";
  if (CONF.bufanda === false && a.accesorio === "bufanda") a.accesorio = "ninguno";
  if (CONF.orejas) a.orejas = CONF.orejas;
  return leerAspecto(a);
}
const ASPECTO = aspectoFinal();
const AJUSTES = { piel: CONF.piel, principal: CONF.principal, cuerpo: CONF.cuerpo };

export const Personaje3D: React.FC<{ pose?: Partial<Pose3D>; casco?: boolean; sombra?: boolean } & ThreeElements["group"]> = (props) => (
  <PersonajeBase3D
    aspecto={ASPECTO}
    principal={CONF.principal ?? ESTILO_C.principal}
    acento={ESTILO_C.acento}
    ajustes={AJUSTES}
    {...props}
  />
);

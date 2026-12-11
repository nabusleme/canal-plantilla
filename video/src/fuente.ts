// La letra del canal se elige en canal.json → "estilo" (ver estilo.ts). Son de Google Fonts:
// se ven igual en Windows y en Linux (GitHub Actions).
import * as Anton from "@remotion/google-fonts/Anton";
import * as ArchivoBlack from "@remotion/google-fonts/ArchivoBlack";
import * as Bangers from "@remotion/google-fonts/Bangers";
import * as Bungee from "@remotion/google-fonts/Bungee";
import * as ChangaOne from "@remotion/google-fonts/ChangaOne";
import * as Fredoka from "@remotion/google-fonts/Fredoka";
import * as LilitaOne from "@remotion/google-fonts/LilitaOne";
import * as LuckiestGuy from "@remotion/google-fonts/LuckiestGuy";
import * as Righteous from "@remotion/google-fonts/Righteous";
import * as TitanOne from "@remotion/google-fonts/TitanOne";
import { ESTILO, FUENTES } from "./estilo";

type Cargador = { loadFont: (estilo: "normal", opciones: { weights: string[]; subsets: string[] }) => { fontFamily: string } };
const MODULOS: Record<string, Cargador> = {
  Anton, ArchivoBlack, Bangers, Bungee, ChangaOne, Fredoka, LilitaOne, LuckiestGuy, Righteous, TitanOne,
} as unknown as Record<string, Cargador>;

const elegida = FUENTES[ESTILO.fuente];
const { fontFamily } = MODULOS[elegida.modulo].loadFont("normal", { weights: [elegida.peso], subsets: ["latin"] });

export const FUENTE = `${fontFamily}, 'Arial Black', sans-serif`;
/** Grosor con que se cargó la letra (casi todas 400; Fredoka 700). */
export const PESO = Number(elegida.peso);

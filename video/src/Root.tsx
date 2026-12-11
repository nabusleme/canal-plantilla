import React from "react";
import { CalculateMetadataFunction, Composition, Still } from "remotion";
import { Short } from "./Short";
import { COLA, Episodio, FPS } from "./guion";
import { Banner, Logo, MARCA_POR_DEFECTO } from "./Marca";
import ejemplo from "../public/episodios/ejemplo/episodio.json";
import { MiniaturaLarga, MiniaturaShort } from "./Miniaturas";
import {
  DatosRecopilacion, MiniaturaRecopilacion, PortadaRecopilacion, Recopilacion,
} from "./Recopilacion";

// La duración depende del largo de la voz de cada episodio
const duracion: CalculateMetadataFunction<Episodio> = ({ props }) => ({
  durationInFrames: Math.ceil((props.finVoz + COLA) * FPS),
});

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Short"
      component={Short}
      defaultProps={ejemplo as Episodio}
      calculateMetadata={duracion}
      durationInFrames={FPS * 30}
      fps={FPS}
      width={1080}
      height={1920}
    />
    <Still id="Logo" component={Logo} width={800} height={800} defaultProps={MARCA_POR_DEFECTO} />
    <Still id="Banner" component={Banner} width={2560} height={1440} defaultProps={MARCA_POR_DEFECTO} />
    {/* Videos largos horizontales (recopilación y trivia larga) */}
    <Composition
      id="Recopilacion"
      component={Recopilacion}
      defaultProps={{ total: 0, segmentos: [] } as DatosRecopilacion}
      calculateMetadata={({ props }) => ({
        durationInFrames: Math.max(1, props.segmentos.reduce((s, seg) => s + seg.cuadros, 0)),
      })}
      durationInFrames={90}
      fps={FPS}
      width={1920}
      height={1080}
    />
    <Still id="PortadaRecopilacion" component={PortadaRecopilacion} width={1920} height={1080}
      defaultProps={{ total: 7, subtitulo: "LOS DATOS DE LA SEMANA" }} />
    <Still id="MiniaturaRecopilacion" component={MiniaturaRecopilacion} width={1280} height={720}
      defaultProps={{ total: 7, subtitulo: "" }} />
    {/* Carátulas */}
    <Still id="MiniaturaShort" component={MiniaturaShort} width={1080} height={1920}
      defaultProps={{ texto: "Tres corazones", trivia: false }} />
    <Still id="MiniaturaLarga" component={MiniaturaLarga} width={1280} height={720}
      defaultProps={{ total: 7, linea1: "DATOS", linea2: "CURIOSOS", gancho: "¡El 3 te va a sorprender!", svgs: [] }} />
  </>
);

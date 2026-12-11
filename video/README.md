# Video corto del personaje

Genera un YouTube Short (1080×1920, 30 fps) con el personaje del canal hablando un guion.

## Hacer un video nuevo

Los videos se producen con `../automatizacion/producir.py` (ver su README): escribe el guion,
genera la voz y renderiza con los datos del episodio (`--props=episodio.json`).

Para ver el episodio de ejemplo (pulpo) en vivo: `npm run studio`.

## Piezas

- `src/Personaje.tsx` — el dibujo, con cada parte articulada.
- `src/animacion.ts` — cómo se mueve en cada cuadro (respirar, parpadear, hablar, saludar, saltar).
- `src/Subtitulos.tsx` — subtítulos grandes con la palabra actual resaltada.
- `src/Short.tsx` — la escena: fondo, etiqueta, subtítulos y personaje.
- `src/guion.ts` — el formato de datos de un episodio (palabras, boca, momentos, ilustraciones).
- `scripts/voz.py` — voz con edge-tts (la voz se elige en `../canal.json`).
- `scripts/boca.py` — calcula la apertura de la boca por cuadro según el volumen de la voz.

## Momentos ligados al guion

Cada episodio trae sus momentos ya convertidos a segundos: ojos de sorpresa, saltitos de énfasis,
el salto final ("¡Sígueme!") y qué ilustración mostrar en cada tramo. Las ilustraciones pueden ser
un SVG (dibujado por la IA, se muestra como imagen) o un componente animado hecho a mano
(`src/Ilustraciones.tsx`: pulpo, corazones, gota, pausa).

## Logo y banner del canal

Se generan en `../marca/` con el personaje (están en `src/Marca.tsx`):

```
npx remotion still Logo ../marca/logo.png
npx remotion still Banner ../marca/banner.png
```

Para otro nombre, pásalo en dos partes (la segunda va en amarillo):

```
npx remotion still Banner ../marca/banner.png --props="{\"linea1\":\"DATITO\",\"linea2\":\"AZUL\",\"lema\":\"Datos curiosos en menos de 1 minuto\"}"
```

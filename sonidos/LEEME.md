# Música y efectos de sonido

El video diario usa lo que dejes en estas dos carpetas. Si están vacías, sale igual que antes (solo la voz).

La plantilla ya trae 12 efectos en `efectos/` (hechos por código, libres de derechos). `musica/` viene vacía:
agrega tus pistas.

## musica/
- Pistas de fondo, en MP3 (también sirven WAV, M4A u OGG).
- Cada video usa una distinta (van rotando). La música suena bajito bajo la voz, entra suave y se apaga al final.
- Si la pista es más corta que el video, se repite sola. Lo ideal: unos 45 segundos, alegre y curiosa, sin voces ni letra.
- El nombre del archivo da lo mismo (ej.: `curiosa-1.mp3`).

## efectos/
El nombre del archivo tiene que EMPEZAR con el tipo de efecto. Puedes poner varias versiones de cada uno
(ej.: `whoosh-1.mp3`, `whoosh-2.mp3`) y se van turnando.

| Empieza con | Cuándo suena | Cómo debería sonar |
|---|---|---|
| `whoosh` | en cada cambio de escena | barrido de aire rápido, menos de 1 s |
| `pop` | cuando aparece el titular grande del inicio | burbuja o "pop" corto |
| `ding` | en el dato más sorprendente (o la respuesta de la trivia) | campanita brillante |
| `boing` | cuando el personaje da un saltito | resorte simpático, corto |

Si dos efectos caen casi juntos, suena solo el más importante (ding, luego whoosh, pop y boing).
Los archivos con otro nombre se ignoran.

Para subirlos: en GitHub entra a la carpeta, **Add file → Upload files**, arrastra los archivos y **Commit changes**.

## ¿De dónde saco la música y los efectos?
- **Biblioteca de audio de YouTube** (YouTube Studio → Biblioteca de audio): gratis y sin reclamos de derechos.
  Filtra por "Atribución no requerida".
- **Adobe Firefly** (si tienes cuenta): genera pistas de música a partir de una descripción ("ukelele alegre y
  curioso, 45 segundos, sin voces"). Descárgalas en MP3 y déjalas aquí.
- No uses canciones comerciales: YouTube reclama el video y puede quitarle las ganancias.

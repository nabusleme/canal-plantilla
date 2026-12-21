# Automatización del canal

Produce un YouTube Short completo sin intervención:

1. **Guion** — Claude (`claude-opus-5-5`) elige un tema que no se haya usado (por defecto un
   escenario "¿Qué pasaría si...?", ver `../canal.json` → `formato`), escribe el guion, el título, la descripción, las etiquetas, los momentos de animación y 2 a 4 ilustraciones
   en SVG con el estilo del canal.
2. **Verificación** — una segunda llamada a Claude revisa cada dato. Si algo está mal, se reescribe
   (hasta 3 intentos). También se revisa la forma: largo, apertura, cierre y que los SVG sean seguros.
3. **Voz** — edge-tts (la voz se elige en `../canal.json`) más los tiempos de cada palabra.
4. **Video** — Remotion: boca sincronizada, subtítulos, ilustraciones, saltos y expresiones.
5. **Salida** — `../salida/<fecha>_<tema>/` con `video.mp4`, `publicar.txt` (título, descripción
   con hashtags y etiquetas, listo para copiar) y `guion.json`.

## Primera vez: tu clave de Anthropic

Crea la clave en https://console.anthropic.com/settings/keys (es una cuenta de la Consola de Claude,
distinta de claude.ai, y necesita saldo) y pégala en `automatizacion/.env`:

```
ANTHROPIC_API_KEY=sk-ant-...
```

`.env` no se comparte ni se sube a ningún lado (está en `.gitignore`).

## Uso

```
python producir.py                  # un video, tema elegido por la IA
python producir.py --tema "abejas"  # sobre un tema
python producir.py --cantidad 3     # varios seguidos
python producir.py --formato trivia # forzar un formato (que_pasaria | dato | trivia); por defecto el de canal.json
python estadisticas.py              # informe de vistas y retención de cada video (solo lectura)
python producir.py --ejemplo        # rehace el episodio de ejemplo (pulpo), sin IA
python producir.py --rehacer <carpeta>  # rehace un video de salida con su guion, sin IA
python trivia_larga.py              # video largo de trivia, 5 a 10 preguntas nuevas (--no-subir para probar)
python recopilacion.py              # video largo con los Shorts públicos de los últimos 7 días (--no-subir)
```

O doble clic en `producir.bat`.

## Video diario

Lo corre GitHub Actions todos los días (`.github/workflows/video-diario.yml`), lanzado cada mañana
por cron-job.org (con horarios de respaldo de GitHub). Hace un solo video automático por día
(`../ultimo-automatico.txt`). Los videos largos (trivia larga y recopilación) se lanzan a mano
desde Actions. Los temas ya usados
quedan en `../historial.json` (la IA no los repite) y el registro en `../salida/registro.log`.

## Costo aproximado

Cada video hace 2 o más llamadas a Claude Opus 5.5: del orden de 0,15 a 0,30 USD por video
(unos 5 a 9 USD al mes con uno diario). La voz y el render son gratis.

## Archivos

- `producir.py` — orquesta todo y escribe la salida.
- `canal.py` — lee `../canal.json` (nombre, personaje, temas, voz...).
- `ia.py` — instrucciones para Claude (estilo del guion, reglas de exactitud, guía de dibujo SVG)
  y el verificador.
- `episodio.py` — convierte el guion y los tiempos de la voz en los datos del video.
- `youtube.py` — sube los videos a YouTube como privados .

Si hay credenciales de YouTube (`token.json` o las variables `YT_*`), `producir.py` sube cada video
apenas lo termina.

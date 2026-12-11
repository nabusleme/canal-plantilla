# Canal de Shorts automático

Canal de YouTube Shorts producido automáticamente: un video al día (dato curioso o trivia), que se
sube a tu canal como **privado** para que lo revises y lo publiques tú.

- `canal.json` — **lo que hace único a tu canal**: nombre, personaje, temas, voz, cierres, hashtags.
- `video/` — proyecto de Remotion que anima los episodios (el personaje está en `video/src/Personaje.tsx`).
- `automatizacion/` — guion con Claude, voz, render, subida a YouTube y estadísticas.
- `.github/workflows/video-diario.yml` — lo corre todo cada día en GitHub Actions.
- `historial.json` — temas ya usados (la IA no los repite).

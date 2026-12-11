"""Datos del canal (nombre, personaje, temas, voz...). Se editan en ../canal.json, no aquí."""
import json
from pathlib import Path

RUTA = Path(__file__).resolve().parent.parent / "canal.json"
CANAL = json.loads(RUTA.read_text(encoding="utf-8"))

NOMBRE = CANAL["nombre"]
PERSONAJE = CANAL["personaje"]["nombre"]
DESCRIPCION_PERSONAJE = CANAL["personaje"]["descripcion"]
IDIOMA = CANAL["idioma"]
PUBLICO = CANAL["publico"]
PARA_NINOS = bool(CANAL.get("contenido_para_ninos", False))  # decisión legal (COPPA) de la persona
TEMAS = CANAL["temas"]
CIERRE_DATO = CANAL["cierre_dato"]
CIERRE_TRIVIA = CANAL["cierre_trivia"]
PALABRA_SALTO = CANAL["palabra_salto"]
ETIQUETA_DATO = CANAL["etiqueta_dato"]
ETIQUETA_TRIVIA = CANAL["etiqueta_trivia"]
HASHTAGS = CANAL["hashtags"]
CATEGORIA = str(CANAL.get("categoria_youtube", "27"))
HASHTAGS_LARGO = CANAL.get("hashtags_largo") or " ".join(h for h in HASHTAGS.split() if h.lower() != "#shorts")
TEMAS_TRIVIA_LARGA = CANAL.get("temas_trivia_larga", [])

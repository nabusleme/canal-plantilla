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

# Desde la versión 2 de la plantilla (2026-12-21)
PAISES = CANAL.get("paises_publico", "Chile, México, Argentina, Perú y Colombia")  # de dónde es casi todo el público
ZONA = CANAL.get("zona_horaria", "America/Santiago")
HORA_PUBLICAR = CANAL.get("hora_publicar", "18:00")
FORMATO = CANAL.get("formato", "que_pasaria")  # formato del automático: "que_pasaria" o "alternar" (dato y trivia)
HASHTAGS_FORMATO = CANAL.get("hashtags_formato", {"que_pasaria": "#QuéPasaríaSi", "trivia": "#Trivia",
                                                   "dato": "#DatosCuriosos"})
PERSONAJE_3D = CANAL.get("personaje_3d", {})

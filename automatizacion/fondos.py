"""
Estilo mixto: 1 a 3 fondos realistas por frase (los describe Claude, los dibuja la IA de imágenes de Google) y el personaje 3D
encima, chico en la esquina de abajo a la izquierda. Es el estilo de los Shorts desde el 2026-12-14: en el análisis
del nicho, los "¿qué pasaría si...?" con millones de vistas muestran el escenario tal cual, con imágenes de cine.

    tomas = escribir_tomas_fotos(g, frases)       # Claude: qué imagen va en cada frase
    tomas = generar_fondos(tomas, destino/"fotos") # Gemini: las imágenes (si una falla, esa toma pasa a 3D)

Necesita GEMINI_API_KEY (además de ANTHROPIC_API_KEY). Cada imagen cuesta unos 4 centavos de dólar; un video de
~10 frases usa unas 20 (desde el 2026-12-20: los canales virales cambian de imagen cada 1 a 2 s, y con una imagen
por frase cada fondo duraba 4 a 5 s).
"""
from __future__ import annotations

import base64
import io
import json
import os
import urllib.request
from pathlib import Path

import anthropic

from canal import DESCRIPCION_PERSONAJE, NOMBRE, PERSONAJE  # ../canal.json
from ia import _pedir_json
from tomas3d import CIERRE, _corto

MODELO_IMAGEN = os.environ.get("IMAGENES_MODELO", "gemini-2.5-flash-image")
ANCHO, ALTO = 1080, 1920
ESTILO_IMAGEN = (
    " Cinematic vertical 9:16 photo, dramatic moody lighting, high contrast, rich detail, shot on a wide lens. "
    "Keep the lower-left third of the frame simple (open ground or floor, nothing important there). "
    "No text, no letters, no numbers, no logos, no watermark.")

SISTEMA_FOTOS = """Eres el director de arte de "NOMBRE_CANAL", un canal de YouTube Shorts de "¿Qué pasaría si...?".
Cada toma del video es una IMAGEN REALISTA DE CINE a pantalla completa, con PERSONAJE, la mascota 3D del canal
(DESCRIPCION), chiquito en la esquina de abajo a la izquierda, contando.

Recibes el guion dividido en frases numeradas (con su largo en palabras) y decides qué imágenes se ven
durante cada frase. La imagen cambia cada 1,5 a 2 segundos: eso sostiene la atención en un Short.

REGLAS DE LAS IMÁGENES
- La imagen muestra LITERALMENTE lo que dice su frase, el escenario imposible tal cual: si la frase dice "los
  túneles del metro se inundan", se ve un andén del metro inundado; si dice "zorros y ciervos en las avenidas",
  se ven zorros y ciervos en una avenida vacía. Nada genérico ni simbólico (nada de "una ampolleta" para hablar
  de la electricidad).
- Si la frase nombra varias cosas (zorros, ciervos y aves), la imagen las muestra todas.
- Escribe "imagen" en INGLÉS: una o dos frases concretas (qué se ve, dónde, a qué hora del día, el ambiente).
- Varía los planos: vista aérea, plano general, primer plano de un detalle. Que cada imagen se vea distinta de
  la anterior (lugar, color o luz).
- Personas: solo si la frase habla de gente, y siempre anónimas (de espaldas, a lo lejos, siluetas). Nunca
  famosos ni personas reales reconocibles, nunca heridos, sangre, cadáveres, armas ni desastres con víctimas.
- Nada de texto, letreros legibles ni números dentro de la imagen.
- Describe SOLO lo que se ve, en positivo. La IA de imágenes no entiende "sin" ni "no": si el prompt nombra
  algo, lo dibuja ("a helmet with no horns" sale CON cuernos). Escribe "a rounded iron helmet", nunca
  "without horns". Y nunca ilustres el mito que la frase desmiente: si el guion dice que algo NO era así,
  ninguna imagen del video lo muestra así.
- La IA de imágenes dibuja los estereotipos por su cuenta (un vikingo sale con cuernos aunque nadie los pida).
  Si el guion corrige un estereotipo, CADA imagen donde aparece ese personaje u objeto describe la versión
  correcta con palabras concretas ("a bareheaded Viking with braided hair", "a Viking in a rounded iron
  helmet"), también cuando sale de espaldas o en silueta.
- Una toma cubre 1 frase (2 solo si son muy cortas y hablan de lo mismo), y en "imagenes" lleva varias
  imágenes que se suceden mientras se dice: 1 si la toma tiene 5 palabras o menos, 2 si tiene de 6 a 13,
  y 3 si tiene 14 o más. Las imágenes de una misma toma son planos distintos de lo que dice la frase, en
  el orden en que lo dice (por ejemplo: la avenida vacía desde arriba, luego un zorro cruzándola de cerca).
  Máximo 16 tomas.
- LA PRIMERA IMAGEN DEL VIDEO es lo más impactante del escenario, ya ocurriendo, a pantalla llena: decide
  si la gente se queda o desliza. Nada de introducciones (nada de "una ciudad normal antes del cambio").

EXTRAS DE CADA TOMA
- texto: titular cortísimo en MAYÚSCULAS (máx. 3 palabras, 18 letras) que refuerza la frase. "" si sobra.
- accion de PERSONAJE: "llega" (solo la primera toma), "duda" (cuando la frase es una pregunta) o "explica".
- casco: true si la escena es en el espacio o en otro planeta (PERSONAJE lleva casco de astronauta).
- contador_hasta / contador_sufijo: si la frase dice un número clave (1000 años, 23 grados), el número que
  cuenta hacia arriba en pantalla y su unidad corta ("AÑOS", "°"). Si no, 0 y "".
"""
SISTEMA_FOTOS = (SISTEMA_FOTOS.replace("NOMBRE_CANAL", NOMBRE).replace("DESCRIPCION", DESCRIPCION_PERSONAJE)
                 .replace("PERSONAJE", PERSONAJE))

ESQUEMA_FOTOS = {
    "type": "object",
    "properties": {
        "tomas": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "frases": {"type": "integer"},
                    "imagenes": {"type": "array", "items": {"type": "string"}},
                    "texto": {"type": "string"},
                    "accion": {"type": "string", "enum": ["llega", "duda", "explica"]},
                    "casco": {"type": "boolean"},
                    "contador_hasta": {"type": "number"},
                    "contador_sufijo": {"type": "string"},
                },
                "required": ["frases", "imagenes", "texto", "accion", "casco", "contador_hasta", "contador_sufijo"],
                "additionalProperties": False,
            },
        },
    },
    "required": ["tomas"],
    "additionalProperties": False,
}


def disponible() -> bool:
    """Sin GEMINI_API_KEY o sin Pillow el video sale en 3D, en vez de caerse (el 2026-12-15 faltó Pillow en
    GitHub y se perdió el video del día)."""
    if not os.environ.get("GEMINI_API_KEY"):
        return False
    try:
        import PIL  # noqa: F401
    except ImportError:
        print("Falta Pillow (pip install pillow): sin fondos realistas, el video sale en 3D")
        return False
    return True


def escribir_tomas_fotos(g: dict, frases: list[str], log=print) -> list[dict]:
    """Claude decide la imagen de cada frase. El cierre ("¡Sígueme...!") queda en el pueblo 3D, como siempre."""
    numeradas = "\n".join(f"{i}. ({len(f.split())} palabras) {f}" for i, f in enumerate(frases[:-1], 1))
    cuerpo = max(1, len(frases) - 1)
    mensaje = (f"Tema: {g.get('tema', '')}\n\nGuion en {cuerpo} frases (sin el cierre):\n{numeradas}\n\n"
               f"Arma la lista de tomas (la suma de \"frases\" debe dar {cuerpo}).")
    log("Claude describe los fondos realistas...")
    from lecciones import para_prompt
    r = _pedir_json(anthropic.Anthropic(), SISTEMA_FOTOS + para_prompt("Fondos realistas"), mensaje,
                    ESQUEMA_FOTOS, effort="medium")
    tomas, usadas = [], 0
    for i, c in enumerate(r["tomas"]):
        if usadas >= cuerpo:
            break
        n = min(max(1, int(c.get("frases") or 1)), cuerpo - usadas)
        usadas += n
        imagenes = [x.strip() for x in (c.get("imagenes") or []) if x and x.strip()][:3] or ["a dramatic landscape"]
        t = {"n": n, "escena": "foto", "imagenes": imagenes, "imagen": imagenes[0],
             "accion": "llega" if i == 0 else (c.get("accion") if c.get("accion") in ("duda", "explica") else "explica")}
        if (c.get("texto") or "").strip():
            t["texto"] = _corto(c["texto"], 22)
        if c.get("casco"):
            t["casco"] = True
        if (c.get("contador_hasta") or 0) > 0:
            t["contador"] = {"hasta": c["contador_hasta"], "sufijo": _corto(c.get("contador_sufijo") or "", 18)}
        tomas.append(t)
    if usadas < cuerpo and tomas:
        tomas[-1]["n"] += cuerpo - usadas
    log(f"{len(tomas)} tomas con {sum(len(t['imagenes']) for t in tomas)} fondos realistas")
    return tomas + [dict(CIERRE)]


def _vertical(datos: bytes, destino: Path) -> None:
    """Recorta al centro a 9:16 y deja 1080x1920 en JPG."""
    from PIL import Image
    im = Image.open(io.BytesIO(datos)).convert("RGB")
    w, h = im.size
    if w / h > ANCHO / ALTO:
        nw = int(h * ANCHO / ALTO)
        im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else:
        nh = int(w * ALTO / ANCHO)
        y = int((h - nh) * 0.4)
        im = im.crop((0, y, w, y + nh))
    im.resize((ANCHO, ALTO), Image.LANCZOS).save(destino, quality=90)


def dibujar(prompt: str, destino: Path) -> None:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODELO_IMAGEN}:generateContent"
    cuerpo = {"contents": [{"parts": [{"text": prompt + ESTILO_IMAGEN}]}],
              "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "9:16"}}}
    req = urllib.request.Request(url, data=json.dumps(cuerpo).encode(), headers={
        "Content-Type": "application/json", "x-goog-api-key": os.environ["GEMINI_API_KEY"]})
    with urllib.request.urlopen(req, timeout=180) as resp:
        r = json.loads(resp.read())
    for parte in r.get("candidates", [{}])[0].get("content", {}).get("parts", []):
        datos = parte.get("inlineData") or parte.get("inline_data")
        if datos and datos.get("data"):
            _vertical(base64.b64decode(datos["data"]), destino)
            return
    raise RuntimeError(f"sin imagen: {str(r)[:200]}")


def generar_fondos(tomas: list[dict], carpeta: Path, log=print) -> list[dict]:
    """Dibuja las imágenes de cada toma "foto" (2 intentos cada una; las que ya están no se vuelven a pedir). Si una
    falla, la toma sigue con las otras; si fallan todas, pasa al laboratorio 3D con su titular en la pizarra: el
    video sale igual."""
    carpeta.mkdir(parents=True, exist_ok=True)
    for i, t in enumerate(tomas):
        if t.get("escena") != "foto":
            continue
        prompts = t.get("imagenes") or [t["imagen"]]
        hechas = []
        for j, prompt in enumerate(prompts):
            # la primera conserva el nombre de antes (fotoNN.jpg): los guiones ya hechos se rehacen sin redibujar
            archivo = f"foto{i:02d}.jpg" if j == 0 else f"foto{i:02d}-{j}.jpg"
            ruta = carpeta / archivo
            for intento in range(2):
                if ruta.exists():
                    break
                try:
                    dibujar(prompt, ruta)
                except Exception as e:  # noqa: BLE001
                    log(f"Fondo {i}.{j} falló (intento {intento + 1}): {str(e)[:150]}")
            if ruta.exists():
                hechas.append(archivo)
        if hechas:
            t["foto"], t["fotos"] = hechas[0], hechas
        else:
            t["escena"] = "laboratorio"
            for k in ("foto", "fotos", "casco", "accion"):
                t.pop(k, None)
    log(f"Fondos: {sum(len(t.get('fotos') or []) for t in tomas)} imágenes en {carpeta}")
    return tomas

"""Escritura y verificación de guiones con la API de Claude."""
import json
import re

import anthropic

from canal import (CIERRE_DATO, CIERRE_TRIVIA, DESCRIPCION_PERSONAJE, IDIOMA, NOMBRE, PARA_NINOS,
                   PERSONAJE, PUBLICO, TEMAS)

MODELO = "claude-opus-5-5"
BETAS = ["server-side-fallback-2026-07-01"]  # si un filtro de seguridad rechaza, reintenta con otro modelo

CIERRE = CIERRE_DATO  # se cambian en ../canal.json

# Si el canal NO es "contenido para niños" (canal.json → "contenido_para_ninos": false), Claude
# escribe para público general y se quitan las etiquetas infantiles. Ver references/3-disenar-canal.md.
PUBLICO_GENERAL = "" if PARA_NINOS else """
PÚBLICO (importante: el canal es de público general, NO "contenido para niños")
- Le hablas a adolescentes y adultos curiosos (y a cualquier familia que mire): tono de divulgador
  entusiasta, como un amigo que te cuenta algo increíble. No le hables a niños pequeños.
- Nada de "peques", "niños y niñas", "amiguitos", diminutivos infantiles ni explicaciones de
  jardín infantil. Simple no es infantil: palabras claras, pero ideas con contenido.
- En título, descripción y etiquetas no menciones niños ni contenido infantil (nada de "para
  niños", "infantil", "kids", "educativo para niños").
"""

SISTEMA_GUION = f"""Eres el guionista de "{NOMBRE}", un canal de YouTube Shorts.
{PERSONAJE} es {DESCRIPCION_PERSONAJE}. Cuenta un dato curioso por video, hablando a cámara en
primera persona. Temas del canal: {TEMAS}.

GUION
- {IDIOMA}, cercano y con energía, apto para {PUBLICO}.
- Entre 60 y 85 palabras (unos 25 a 35 segundos de voz).
- Termina EXACTAMENTE con: "{CIERRE}"
- Un solo tema. Primero el gancho, después el porqué en palabras simples,
  y antes del cierre un remate ("Lo más curioso...", "Y ojo...").

GANCHO (lo que decide si la gente se queda o desliza: los primeros 2 segundos)
- La PRIMERA frase suelta lo más sorprendente de inmediato, nombrando la cosa concreta.
  Máximo 9 palabras, con exclamación o como pregunta intrigante.
  Ejemplos: "¡Este animal hace popó en forma de cubo!", "¡En Venus el Sol sale por el oeste!",
  "¿Un pueblo chileno con escuela en la Antártica?".
- PROHIBIDO empezar con "¿Sabías que", "Hola", "Hoy", "Te cuento", presentaciones o rodeos.
- La segunda frase engancha a seguir mirando: promete el porqué ("Y la razón es muy curiosa.")
  o suma un detalle aún más raro.
- Sin emojis, sin hashtags, sin listas, sin abreviaturas raras. Frases cortas.

EXACTITUD (lo más importante)
- Elige datos bien documentados por fuentes confiables (enciclopedias, instituciones científicas).
- Nada de mitos populares, cifras dudosas, ni exageraciones ("siempre", "el único") que no sean ciertas.
- Si un número no es seguro, no lo des o usa uno aproximado y conservador ("más de", "cerca de").
- Evita salud/medicina como consejo, política, religión, tragedias y temas sensibles.
- En "afirmaciones" lista CADA afirmación factual del guion, una por línea, para revisarlas.

MOMENTOS (palabras del guion que disparan animaciones; escríbelas tal cual aparecen en el guion)
- "sorpresa": 1 palabra donde {PERSONAJE} abre grande los ojos (el remate, por ejemplo "curioso").
- "enfasis": 2 o 3 palabras clave donde {PERSONAJE} da un saltito.

ILUSTRACIONES (2 a 4, en orden de aparición)
- Cada una acompaña un tramo del guion: "desde" es la palabra donde aparece y "hasta" la palabra
  donde termina (puede ser la misma "desde" de la siguiente). Palabras exactas del guion, en orden.
- La ilustración debe aparecer JUSTO cuando {PERSONAJE} empieza a hablar de lo que muestra, nunca antes:
  "desde" es la primera palabra de la frase que nombra lo dibujado (para "SOL AL OESTE", la frase
  "el Sol sale por el oeste", no una frase anterior). Si una frase no habla de ninguna ilustración,
  no la cubras.
- La PRIMERA ilustración muestra lo que nombra el gancho y su "desde" es la primera palabra del
  guion: se ve desde el primer cuadro del video. Ninguna durante "{CIERRE}".
- "etiqueta": 1 a 3 palabras en MAYÚSCULAS, máximo 16 caracteres (ej.: "3 CORAZONES").
- "svg": un dibujo SVG completo, sencillo y reconocible al primer vistazo:
  * <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"> sin width/height.
  * Estilo caricatura plana y tierna: colores planos vivos, contornos #1a1a1a de 4 a 6 px con
    stroke-linejoin="round" y stroke-linecap="round". Puede llevar carita kawaii si es un animal u objeto.
  * Paleta sugerida: #2563eb #3b82f6 #facc15 #ef4444 #22c55e #a855f7 #f97316 #f9a8d4 #ffffff #1a1a1a.
  * Solo formas (path, circle, ellipse, rect, polygon, line, g). Sin degradados, filtros, máscaras,
    imágenes, texto largo, scripts, enlaces ni animaciones. Texto solo si es un símbolo de 1 a 4
    caracteres (ej. "H2O").
  * El dibujo llena casi todo el lienzo (de 10 a 190 en ambos ejes), grande y centrado,
    con 30 elementos como máximo. Nada de detalles diminutos: se ve en un celular.
{PUBLICO_GENERAL}
PUBLICACIÓN
- "titulo": máximo 70 caracteres, con gancho, sin clickbait engañoso, sin hashtags.
- "descripcion": 2 o 3 frases que amplíen el dato. Sin hashtags (se agregan después).
- "tags": 8 a 12 etiquetas en minúsculas.
- "miniatura": texto de la carátula, 2 a 4 palabras (máximo 26 caracteres) que den ganas de
  ver el video: lo más sorprendente del dato, distinto del título (ej.: "MÁS VIEJOS QUE LOS
  ÁRBOLES", "SU CORAZÓN ES AZUL"). Sin emojis ni hashtags.
"""

ESQUEMA_GUION = {
    "type": "object",
    "properties": {
        "tema": {"type": "string"},
        "titulo": {"type": "string"},
        "descripcion": {"type": "string"},
        "tags": {"type": "array", "items": {"type": "string"}},
        "miniatura": {"type": "string"},
        "guion": {"type": "string"},
        "afirmaciones": {"type": "array", "items": {"type": "string"}},
        "sorpresa": {"type": "array", "items": {"type": "string"}},
        "enfasis": {"type": "array", "items": {"type": "string"}},
        "ilustraciones": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "desde": {"type": "string"},
                    "hasta": {"type": "string"},
                    "etiqueta": {"type": "string"},
                    "svg": {"type": "string"},
                },
                "required": ["desde", "hasta", "etiqueta", "svg"],
                "additionalProperties": False,
            },
        },
    },
    "required": ["tema", "titulo", "descripcion", "tags", "miniatura", "guion", "afirmaciones",
                 "sorpresa", "enfasis", "ilustraciones"],
    "additionalProperties": False,
}

SISTEMA_VERIFICADOR = f"""Eres un verificador de datos estricto para un canal de divulgación para {PUBLICO}.
Revisas un guion corto antes de publicarlo. Para cada afirmación factual (las listadas y cualquier
otra que encuentres en el guion, el título o la descripción) decide si es correcta según el
consenso científico o fuentes confiables.

Apruébalo solo si TODAS son correctas y nada induce a error. Una simplificación está bien si sigue
siendo cierta. Rechaza mitos, cifras inventadas o dudosas, generalizaciones falsas ("todos",
"siempre", "el único") y causas mal explicadas. Si dudas razonablemente de un dato, recházalo.
También rechaza si el tema es inapropiado para {PUBLICO}.

En "problemas" explica en español cada error y cómo corregirlo. Vacío si se aprueba."""

ESQUEMA_VERIFICACION = {
    "type": "object",
    "properties": {
        "aprobado": {"type": "boolean"},
        "problemas": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["aprobado", "problemas"],
    "additionalProperties": False,
}


# ---------------------------------------------------------------- trivia

# CIERRE_TRIVIA viene de ../canal.json (ojo: la voz pronuncia "trivias" como "trivies")
LETRAS = "ABC"

SISTEMA_TRIVIA = f"""Eres el guionista de "{NOMBRE}", un canal de YouTube Shorts.
{PERSONAJE} es {DESCRIPCION_PERSONAJE}. Hoy toca una
TRIVIA: {PERSONAJE} hace una pregunta con 3 opciones, deja 3 segundos para pensar y revela la respuesta.

CÓMO SE ARMA EL VIDEO (tú escribes los campos, el programa los une)
1. {PERSONAJE} parte DIRECTO con tu "pregunta" (el cartel de arriba ya dice TRIVIA): es el gancho,
   lo primero que se escucha, así que debe dar ganas de responder en el primer segundo.
2. Lee las opciones: "A, <opción A>. B, <opción B>. O C, <opción C>."
3. Cuenta regresiva de 3 segundos en silencio.
4. Dice "¡Es la <letra>, <opción correcta>!" y luego tu "explicacion".
5. Cierra con: "{CIERRE_TRIVIA}"

PREGUNTA
- {IDIOMA}, apta para {PUBLICO}, entre 8 y 20 palabras, termina con "?".
- Sobre un dato curioso y sorprendente de estos temas: {TEMAS}. Que la respuesta correcta
  sorprenda, pero se pueda adivinar pensando.
- Sin "¿Sabías que"; directa, por ejemplo "¿Cuál es el único mamífero que puede volar?".

OPCIONES
- Exactamente 3, cortas (1 a 4 palabras, máximo 22 caracteres cada una), sin la letra delante.
- Solo UNA correcta sin discusión; las otras dos, plausibles pero claramente incorrectas.
- La correcta no siempre en la misma posición: "correcta" es 0, 1 o 2 (A, B o C).

EXPLICACIÓN
- Entre 25 y 45 palabras: por qué es esa la respuesta, en palabras simples, y un remate curioso.
- Sin repetir la respuesta al comienzo (ya la dijo {PERSONAJE}). Frases cortas, sin emojis ni listas.

EXACTITUD (lo más importante)
- Datos bien documentados por fuentes confiables. Nada de mitos, cifras dudosas ni exageraciones.
- Si un número no es seguro, no lo des o usa uno aproximado y conservador.
- Evita salud/medicina como consejo, política, religión, tragedias y temas sensibles.
- En "afirmaciones" lista CADA afirmación factual (incluida "la respuesta correcta es X" y que las
  otras opciones son incorrectas), una por línea, para revisarlas.

MOMENTOS (palabras exactas de la EXPLICACIÓN)
- "sorpresa": 1 palabra del remate donde {PERSONAJE} abre grande los ojos.
- "enfasis": 2 palabras clave donde {PERSONAJE} da un saltito.

ILUSTRACIONES (1 o 2, acompañan la EXPLICACIÓN, en orden)
- "desde"/"hasta": palabras exactas de la explicación. Aparece cuando la frase nombra lo dibujado.
- "etiqueta": 1 a 3 palabras en MAYÚSCULAS, máximo 16 caracteres.
- "svg": dibujo SVG completo, sencillo y reconocible al primer vistazo:
  * <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"> sin width/height.
  * Caricatura plana y tierna: colores planos vivos, contornos #1a1a1a de 4 a 6 px redondeados.
  * Paleta sugerida: #2563eb #3b82f6 #facc15 #ef4444 #22c55e #a855f7 #f97316 #f9a8d4 #ffffff #1a1a1a.
  * Solo formas (path, circle, ellipse, rect, polygon, line, g). Sin degradados, filtros, máscaras,
    imágenes, texto largo, scripts, enlaces ni animaciones. Texto solo de 1 a 4 caracteres.
  * Llena casi todo el lienzo (de 10 a 190), con 30 elementos como máximo.
{PUBLICO_GENERAL}
PUBLICACIÓN
- "titulo": máximo 70 caracteres, plantea el reto sin dar la respuesta (ej.: "¿Adivinas cuál
  es el único mamífero que vuela?"). Sin hashtags.
- "descripcion": 2 o 3 frases que inviten a responder, SIN revelar la respuesta.
- "tags": 8 a 12 etiquetas en minúsculas (incluye "trivia").
- "miniatura": texto de la carátula, 2 a 4 palabras (máximo 26 caracteres): el reto en corto,
  SIN la respuesta (ej.: "¿CUÁNTOS CORAZONES?", "¿QUIÉN GANA?"). Sin emojis ni hashtags.
"""

ESQUEMA_TRIVIA = {
    "type": "object",
    "properties": {
        "tema": {"type": "string"},
        "titulo": {"type": "string"},
        "descripcion": {"type": "string"},
        "tags": {"type": "array", "items": {"type": "string"}},
        "miniatura": {"type": "string"},
        "pregunta": {"type": "string"},
        "opciones": {"type": "array", "items": {"type": "string"}},
        "correcta": {"type": "integer"},
        "explicacion": {"type": "string"},
        "afirmaciones": {"type": "array", "items": {"type": "string"}},
        "sorpresa": {"type": "array", "items": {"type": "string"}},
        "enfasis": {"type": "array", "items": {"type": "string"}},
        "ilustraciones": ESQUEMA_GUION["properties"]["ilustraciones"],
    },
    "required": ["tema", "titulo", "descripcion", "tags", "miniatura", "pregunta", "opciones", "correcta",
                 "explicacion", "afirmaciones", "sorpresa", "enfasis", "ilustraciones"],
    "additionalProperties": False,
}


def partes_trivia(g: dict) -> tuple[str, str]:
    """Texto que dice {PERSONAJE} antes y después de la cuenta regresiva."""
    a, b, c = (o.strip().rstrip(".") for o in g["opciones"])
    antes = f"{g['pregunta'].strip()} A, {a}. B, {b}. O C, {c}."  # directo a la pregunta: es el gancho
    correcta = g["opciones"][g["correcta"]].strip().rstrip(".")
    despues = f"¡Es la {LETRAS[g['correcta']]}, {correcta}! {g['explicacion'].strip()} {CIERRE_TRIVIA}"
    return antes, despues


def problemas_trivia(g: dict) -> list[str]:
    probs = []
    if len(g["opciones"]) != 3:
        probs.append("Debe haber exactamente 3 opciones.")
    elif any(not o.strip() or len(o) > 26 for o in g["opciones"]):
        probs.append("Cada opción debe tener entre 1 y 22 caracteres.")
    elif len({o.strip().lower() for o in g["opciones"]}) < 3:
        probs.append("Las 3 opciones deben ser distintas.")
    if g["correcta"] not in (0, 1, 2):
        probs.append('"correcta" debe ser 0, 1 o 2.')
    if not g["pregunta"].strip().endswith("?"):
        probs.append('La pregunta debe terminar con "?".')
    n = len(g["pregunta"].split())
    if not 5 <= n <= 25:
        probs.append(f"La pregunta tiene {n} palabras; debe tener entre 8 y 20.")
    n = len(g["explicacion"].split())
    if not 18 <= n <= 55:
        probs.append(f"La explicación tiene {n} palabras; debe tener entre 25 y 45.")
    if len(g["titulo"]) > 100:
        probs.append("El título supera los 100 caracteres que permite YouTube.")
    if g["correcta"] in (0, 1, 2) and len(g["opciones"]) == 3:
        resp = g["opciones"][g["correcta"]].strip().lower()
        if len(resp) >= 4 and (resp in g["titulo"].lower() or resp in g["descripcion"].lower()):
            probs.append("El título o la descripción revelan la respuesta; no deben revelarla.")
    if not any(svg_valido(i["svg"]) for i in g["ilustraciones"]):
        probs.append("Se necesita al menos 1 ilustración con un SVG válido y sin elementos prohibidos.")
    return probs


class ErrorIA(RuntimeError):
    pass


def _pedir_json(client: anthropic.Anthropic, sistema: str, mensaje: str, esquema: dict, effort: str) -> dict:
    respuesta = client.beta.messages.create(
        model=MODELO,
        max_tokens=16000,
        betas=BETAS,
        fallbacks="default",
        output_config={"effort": effort, "format": {"type": "json_schema", "schema": esquema}},
        system=sistema,
        messages=[{"role": "user", "content": mensaje}],
    )
    if respuesta.stop_reason == "refusal":
        raise ErrorIA(f"El modelo rechazó la solicitud ({respuesta.stop_details})")
    if respuesta.stop_reason == "max_tokens":
        raise ErrorIA("La respuesta se cortó por largo (max_tokens)")
    texto = next((b.text for b in respuesta.content if b.type == "text"), None)
    if texto is None:
        raise ErrorIA("La respuesta no trajo texto")
    return json.loads(texto)


_SVG_PROHIBIDO = re.compile(r"<\s*(script|foreignObject|image|iframe|use)\b|\bon\w+\s*=|href\s*=|url\(|@import", re.I)


def svg_valido(svg: str) -> bool:
    s = svg.strip()
    return (s.startswith("<svg") and s.endswith("</svg>") and "viewBox" in s
            and len(s) < 20_000 and not _SVG_PROHIBIDO.search(s))


def problemas_de_forma(g: dict) -> list[str]:
    """Revisiones que no necesitan IA."""
    probs = []
    n = len(g["guion"].split())
    if not 50 <= n <= 100:
        probs.append(f"El guion tiene {n} palabras; debe tener entre 60 y 85.")
    if not g["guion"].strip().endswith(CIERRE):
        probs.append(f'El guion debe terminar exactamente con "{CIERRE}".')
    inicio = g["guion"].strip().lower()
    if inicio.startswith(("¿sabías que", "sabías que", "hola", "hoy ", "te cuento")):
        probs.append('El guion debe empezar directo con el gancho, sin "¿Sabías que", saludos ni rodeos.')
    primera = re.split(r"(?<=[.!?])\s", g["guion"].strip(), maxsplit=1)[0]
    if len(primera.split()) > 12:
        probs.append(f"La primera frase (el gancho) tiene {len(primera.split())} palabras; máximo 9.")
    if len(g["titulo"]) > 100:
        probs.append("El título supera los 100 caracteres que permite YouTube.")
    validas = [i for i in g["ilustraciones"] if svg_valido(i["svg"])]
    if len(validas) < 2:
        probs.append("Se necesitan al menos 2 ilustraciones con un SVG válido y sin elementos prohibidos.")
    return probs


def _para_verificar(g: dict, formato: str) -> str:
    if formato == "trivia":
        datos = {
            "titulo": g["titulo"], "descripcion": g["descripcion"], "pregunta": g["pregunta"],
            "opciones": {LETRAS[i]: o for i, o in enumerate(g["opciones"])},
            "respuesta_correcta": LETRAS[g["correcta"]] if g["correcta"] in (0, 1, 2) else "?",
            "explicacion": g["explicacion"], "afirmaciones": g["afirmaciones"],
            "nota": ("Es una trivia: revisa que la respuesta marcada sea correcta sin discusión, que las "
                     "otras dos opciones sean claramente incorrectas y que título y descripción no "
                     "revelen la respuesta."),
        }
    else:
        datos = {k: g[k] for k in ("titulo", "descripcion", "guion", "afirmaciones")}
    return json.dumps(datos, ensure_ascii=False, indent=1)


INFANTIL = re.compile(r"niñ|nin[oa]s|infantil|kids?\b|child|peques|para chicos|preescolar", re.I)


def etiquetas_publico_general(tags: list[str]) -> list[str]:
    """Saca etiquetas que dirigen el video a niños, salvo que el canal sea "contenido para niños"."""
    return tags if PARA_NINOS else [t for t in tags if not INFANTIL.search(t)]


def escribir_guion(temas_usados: list[str], tema: str | None = None,
                   intentos: int = 3, log=print, formato: str = "dato") -> dict:
    """Escribe un guion y lo hace verificar. Reintenta con las correcciones si no pasa.

    formato "dato" (dato curioso) o "trivia" (pregunta con 3 opciones).
    """
    client = anthropic.Anthropic()
    trivia = formato == "trivia"
    sistema, esquema = (SISTEMA_TRIVIA, ESQUEMA_TRIVIA) if trivia else (SISTEMA_GUION, ESQUEMA_GUION)
    revisar_forma = problemas_trivia if trivia else problemas_de_forma
    if trivia:
        pedido = (f"Escribe la trivia de hoy sobre este tema: {tema}." if tema
                  else "Escribe la trivia de hoy. Elige tú una pregunta curiosa y entretenida.")
    else:
        pedido = (f"Escribe el guion de hoy sobre este tema: {tema}." if tema
                  else "Escribe el guion de hoy. Elige tú un dato curioso sorprendente y poco conocido.")
    if temas_usados:
        pedido += "\n\nTemas ya publicados (no los repitas ni hagas variaciones cercanas):\n- " + \
                  "\n- ".join(temas_usados[-150:])

    mensaje = pedido
    for intento in range(1, intentos + 1):
        log(f"Escribiendo guion (intento {intento})...")
        g = _pedir_json(client, sistema, mensaje, esquema, effort="high")

        probs = revisar_forma(g)
        if not probs:
            log(f"Verificando datos de: {g['tema']}")
            v = _pedir_json(client, SISTEMA_VERIFICADOR, _para_verificar(g, formato),
                            ESQUEMA_VERIFICACION, effort="high")
            if v["aprobado"]:
                g["ilustraciones"] = [i for i in g["ilustraciones"] if svg_valido(i["svg"])]
                g["formato"] = formato
                g["tags"] = etiquetas_publico_general(g["tags"])
                if trivia:  # el texto completo, para publicar.txt y para rehacer el video
                    g["guion"] = " ".join(partes_trivia(g))
                return g
            probs = v["problemas"]

        log("No pasó la revisión: " + " | ".join(probs))
        mensaje = (pedido + "\n\nUn intento anterior fue rechazado por esto:\n- " + "\n- ".join(probs)
                   + "\n\nCorrige esos problemas (o elige otro dato si no tiene arreglo seguro).")

    raise ErrorIA(f"No se logró un guion aprobado en {intentos} intentos")

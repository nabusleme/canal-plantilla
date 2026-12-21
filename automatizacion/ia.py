"""Escritura y verificación de guiones con la API de Claude."""
import json
import random
import re

import anthropic

from canal import (CIERRE_DATO, CIERRE_TRIVIA, DESCRIPCION_PERSONAJE, IDIOMA, NOMBRE, PAISES, PARA_NINOS,
                   PERSONAJE, PUBLICO, TEMAS)  # ../canal.json

MODELO = "claude-opus-5-5"
BETAS = ["server-side-fallback-2026-07-01"]  # si un filtro de seguridad rechaza, reintenta con otro modelo

# Se cambian en ../canal.json. Mejor una razón concreta para seguir ("todos los días te cuento algo increíble")
# que un "sígueme" genérico.
CIERRE = CIERRE_DATO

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
{PERSONAJE} es {DESCRIPCION_PERSONAJE}. Temas del canal: {TEMAS}. {PERSONAJE} cuenta
un dato curioso por video, hablando a cámara en primera persona, como una HISTORIA corta.

GUION (formato historia corta, de 40 a 50 segundos)
- {IDIOMA}, cercano y con energía, apto para {PUBLICO}.
- Entre 100 y 120 palabras (unos 40 a 50 segundos de voz). Corto y denso: cada frase aporta un dato,
  nada de relleno. Un Short corto se ve completo y se repite, y eso es lo que hace que YouTube lo empuje.
- Termina EXACTAMENTE con: "{CIERRE}"
- Un solo tema contado como historia paso a paso: "cómo funciona", "cómo empezó" o "por qué pasa".
  Estructura:
  1. Gancho (lo más sorprendente) y la promesa de explicarlo.
  2. El contexto mínimo para entender: dónde, quién o qué (1 o 2 frases).
  3. La historia en 2 pasos, cada uno con un detalle concreto (un número, un nombre, una
     comparación con algo cotidiano). Cada paso deja una pequeña intriga que el siguiente resuelve
     ("Pero había un problema...", "Y aquí viene lo raro...", "Entonces...").
  4. El remate: la respuesta completa a lo que prometió el gancho ("Lo más curioso...", "Y ojo...").
  5. La pregunta para comentar y el cierre.
- Que cada frase muestre algo que se pueda ver (un lugar, un animal, un objeto, una máquina, un
  número): el video se arma con una escena por frase.

FINAL (lo que convierte a alguien que miró en alguien que comenta y te sigue)
- La PENÚLTIMA frase es una pregunta al espectador, de máximo 10 palabras, sobre el tema del video
  y fácil de contestar en los comentarios con una palabra, un número o un nombre. Que dé ganas de
  opinar o de apostar, no un "sí o no" genérico.
  Ejemplos: "¿Qué animal crees que tiene más corazones?", "¿Tú habrías aguantado un año en Venus?",
  "¿Cuál es la fruta más rara que has probado?".
- PROHIBIDO como pregunta: "¿Lo sabías?", "¿Qué te pareció?", "¿Te gustó?" (demasiado genéricas).
- Después, el cierre exacto. Nada más.

GANCHO (lo que decide si la gente se queda o desliza: los primeros 2 segundos)
Hoy cerca del 60 % desliza apenas empieza el video: el gancho es lo más importante después de la exactitud.
- Antes del guion, en "ganchos_candidatos", escribe 4 ganchos distintos, cada uno con una fórmula
  diferente de estas, y usa el MÁS fuerte como primera frase del guion:
  * Contradicción: choca con lo que todos creen ("¡La banana es una baya y la fresa no!").
  * Imposible a la vista: algo que suena a error ("¡En Venus un día dura más que un año!").
  * Número extremo y concreto ("¡Este animal tiene tres corazones!").
  * Contigo: lo conecta con quien mira ("¡Tu cuerpo brilla, pero no lo puedes ver!").
  El más fuerte es el que haría que alguien que iba a deslizar diga "¿qué?" y se quede.
- La PRIMERA frase suelta lo más sorprendente de inmediato, nombrando la cosa concreta.
  Máximo 9 palabras, con exclamación o como pregunta intrigante. Nada de contexto antes del dato.
  Ejemplos: "¡Este animal hace popó en forma de cubo!", "¡En Venus el Sol sale por el oeste!",
  "¿Un pueblo chileno con escuela en la Antártica?".
- PROHIBIDO empezar con "¿Sabías que", "Hola", "Hoy", "Te cuento", presentaciones o rodeos.
- La segunda frase abre una pregunta que solo se responde al final, para que se queden: promete el
  porqué ("Y la razón te va a sorprender.") o suma un detalle aún más raro. No expliques todo
  de una vez: la respuesta completa llega en el remate.
- Sin emojis, sin hashtags, sin listas, sin abreviaturas raras. Frases cortas.

EXACTITUD (lo más importante)
- Elige datos bien documentados por fuentes confiables (enciclopedias, instituciones científicas).
- Nada de mitos populares, cifras dudosas, ni exageraciones ("siempre", "el único") que no sean ciertas.
- Si un número no es seguro, no lo des o usa uno aproximado y conservador ("más de", "cerca de").
- Evita salud/medicina como consejo, política, religión, tragedias y temas sensibles.
- En "afirmaciones" lista CADA afirmación factual del guion, una por línea, para revisarlas.

MOMENTOS (palabras del guion que disparan animaciones; escríbelas tal cual aparecen en el guion)
- "sorpresa": 1 palabra donde {PERSONAJE} abre grande los ojos (el remate, por ejemplo "curioso").
- "enfasis": 3 a 5 palabras clave donde {PERSONAJE} da un saltito.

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
- "tags": 8 a 12 etiquetas en minúsculas, de público general.
- "titular": el texto grande que se ve desde el PRIMER cuadro del video, mientras {PERSONAJE} dice la
  primera frase. Es la MISMA idea de esa primera frase, en 2 a 4 palabras (máximo 22 caracteres) y
  con las mismas palabras que dice la voz: quien mira lee lo que oye. Afirmación que choca, no
  adivinanza ni respuesta adelantada. Ej.: guion "¡La Torre Eiffel debía desarmarse después de veinte
  años!" → "¡IBAN A DESARMARLA!" (no "LA SALVÓ LA RADIO", que es otra idea y adelanta el final);
  "¡Este animal hace popó en forma de cubo!" → "POPÓ EN CUBO".
- "miniatura": texto de la carátula (la imagen que se ve antes de abrir el video): 2 o 3
  palabras (máximo 20 caracteres) que se lean de un vistazo en una miniatura chica y den ganas de
  ver el video. Lo más sorprendente del dato, como afirmación que choca o pregunta que intriga,
  distinto del título (ej.: "SU SANGRE ES AZUL", "¿3 CORAZONES?", "MÁS VIEJO QUE LOS ÁRBOLES" es
  demasiado largo: mejor "MÁS VIEJO QUE UN ÁRBOL"). Sin emojis ni hashtags.
"""

ESQUEMA_GUION = {
    "type": "object",
    "properties": {
        "tema": {"type": "string"},
        "titulo": {"type": "string"},
        "descripcion": {"type": "string"},
        "tags": {"type": "array", "items": {"type": "string"}},
        "titular": {"type": "string"},
        "miniatura": {"type": "string"},
        "ganchos_candidatos": {"type": "array", "items": {"type": "string"}},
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
    "required": ["tema", "titulo", "descripcion", "tags", "titular", "miniatura", "ganchos_candidatos", "guion", "afirmaciones",
                 "sorpresa", "enfasis", "ilustraciones"],
    "additionalProperties": False,
}

# ---------------------------------------------------------------- ¿qué pasaría si...?
# El tema que más rinde hoy en Shorts en español (medición del 2026-12-14: mediana de 860 mil vistas y
# 30 de los 50 más vistos son de canales chicos). Usa el mismo esquema y video que el dato curioso.

def _sistema_que_pasaria(base: str) -> str:
    s = base
    cambios = [
        ("""un dato curioso por video, hablando a cámara en primera persona, como una HISTORIA corta.""",
         """un escenario imaginario por video ("¿Qué pasaría si...?"), hablando a cámara en primera persona,
como una HISTORIA corta que avanza paso a paso. Lo imaginario es la pregunta; las consecuencias se
explican con ciencia real (física, biología, ecología, historia)."""),
        ("""- Un solo tema contado como historia paso a paso: "cómo funciona", "cómo empezó" o "por qué pasa".
  Estructura:
  1. Gancho (lo más sorprendente) y la promesa de explicarlo.
  2. El contexto mínimo para entender: dónde, quién o qué (1 o 2 frases).
  3. La historia en 2 pasos, cada uno con un detalle concreto (un número, un nombre, una
     comparación con algo cotidiano). Cada paso deja una pequeña intriga que el siguiente resuelve
     ("Pero había un problema...", "Y aquí viene lo raro...", "Entonces...").
  4. El remate: la respuesta completa a lo que prometió el gancho ("Lo más curioso...", "Y ojo...").""",
         """- Un solo escenario "¿Qué pasaría si...?" contado como una línea de tiempo que escala:
  1. Gancho: la pregunta, concreta y visual ("¿Qué pasaría si la Tierra dejara de girar?").
  2. El primer efecto, casi inmediato ("En el primer segundo...", "Al día siguiente...").
  3. 2 consecuencias que van empeorando o sorprendiendo cada vez más, con marcas de tiempo
     ("una semana después", "en un año", "en mil años") y un detalle concreto en cada una (un número,
     un lugar, un animal, una comparación cotidiana). Cada paso deja una intriga para el siguiente.
  4. El remate: la consecuencia más inesperada, la que nadie se imagina ("Pero lo más raro sería...").
- Escenarios que despiertan curiosidad y se pueden mostrar: la naturaleza (si desaparecieran las
  abejas, si los océanos se secaran), el espacio (si la Luna se acercara al doble), el cuerpo (si no
  durmieras nunca), la historia (si los dinosaurios no se hubieran extinguido). Nada de desastres
  con víctimas reales, guerras, enfermedades ni miedo gratuito: asombro, no angustia.
- Lo que digas como consecuencia debe ser lo que la ciencia predice o lo que los expertos estiman.
  Si es una estimación, dilo ("los científicos calculan que...", "probablemente..."). Nunca inventes
  cifras."""),
        ("""  * Contradicción: choca con lo que todos creen ("¡La banana es una baya y la fresa no!").
  * Imposible a la vista: algo que suena a error ("¡En Venus un día dura más que un año!").
  * Número extremo y concreto ("¡Este animal tiene tres corazones!").
  * Contigo: lo conecta con quien mira ("¡Tu cuerpo brilla, pero no lo puedes ver!").""",
         """  * Pregunta directa: "¿Qué pasaría si la Luna desapareciera?".
  * Cuenta regresiva: "Si la Tierra dejara de girar, tendrías 3 segundos.".
  * Contigo: "¿Qué le pasaría a tu cuerpo si no durmieras nunca?".
  * Choque: "Si las abejas desaparecieran, tu desayuno también."."""),
        ("""  Ejemplos: "¡Este animal hace popó en forma de cubo!", "¡En Venus el Sol sale por el oeste!",
  "¿Un pueblo chileno con escuela en la Antártica?".""",
         """  Ejemplos: "¿Qué pasaría si la Luna desapareciera esta noche?", "¿Y si los mosquitos dejaran de
  existir?", "¿Qué pasaría si nunca durmieras?"."""),
        ("""- La PENÚLTIMA frase es una pregunta al espectador, de máximo 10 palabras, sobre el tema del video
  y fácil de contestar en los comentarios con una palabra, un número o un nombre. Que dé ganas de
  opinar o de apostar, no un "sí o no" genérico.
  Ejemplos: "¿Qué animal crees que tiene más corazones?", "¿Tú habrías aguantado un año en Venus?",
  "¿Cuál es la fruta más rara que has probado?".""",
         """- La PENÚLTIMA frase es una pregunta al espectador con DOS opciones concretas, de máximo 12 palabras:
  que obligue a tomar partido y se conteste con una palabra en los comentarios. Es lo que más genera
  comentarios, y los comentarios hacen que YouTube muestre el video a más gente.
  Ejemplos: "¿Tú sobrevivirías, sí o no?", "¿Te quedarías en la ciudad o huirías al campo?",
  "¿Qué extrañarías más: el chocolate o el café?"."""),
        (f"""- "sorpresa": 1 palabra donde {PERSONAJE} abre grande los ojos (el remate, por ejemplo "curioso").""",
         f"""- "sorpresa": 1 palabra donde {PERSONAJE} abre grande los ojos (el remate, la consecuencia más rara)."""),
        ("""- La segunda frase abre una pregunta que solo se responde al final, para que se queden: promete el
  porqué ("Y la razón te va a sorprender.") o suma un detalle aún más raro. No expliques todo
  de una vez: la respuesta completa llega en el remate.""",
         """- La PRIMERA frase es la pregunta y nada más: concreta, con "tú" o con un momento preciso
  ("mañana", "esta noche", "en un segundo"), de máximo 10 palabras y terminada en "?".
- La SEGUNDA frase (antes del segundo 4) ya da un primer golpe concreto: una consecuencia con un
  número o un plazo ("En siete segundos, el cielo se pondría negro."). PROHIBIDAS las promesas vacías
  ("La respuesta te va a sorprender", "Quédate hasta el final", "Esto es increíble"): en vez de
  prometer algo sorprendente, dilo.
- No resuelvas todo de una vez: la consecuencia más rara queda para el remate."""),
    ]
    for a, b in cambios:
        assert a in s, a[:60]
        s = s.replace(a, b)
    return s + ELEGIR_ESCENARIO


# Lo que hace que alguien que iba a deslizar se quede. Sale de los "¿qué pasaría si...?" en español más
# vistos de los últimos 60 días (salida/estadisticas/nichos-2026-12-14.json).
ELEGIR_ESCENARIO = f"""
ELEGIR EL ESCENARIO (antes de escribir; es lo que más decide las vistas)
- En "escenarios_candidatos" propone 8 escenarios distintos y ponle a cada uno una nota de 1 a 10 con
  estos 5 criterios (2 puntos cada uno):
  1. Se entiende en 2 segundos, sin contexto: una sola idea concreta, no una abstracción.
  2. Te toca a ti: tu cuerpo, tu casa, tu comida, tu ciudad, tu día ("si nunca durmieras", "si el
     agua del grifo fuera de mar"), o algo que todos conocen.
  3. La consecuencia más interesante NO es la obvia: hay un efecto dominó que nadie se imagina.
  4. Se puede mostrar: un lugar, un animal, un objeto, el cielo, el mar, el espacio, el cuerpo.
  5. Da ganas de opinar o apostar en los comentarios.
- Escribe el guion del que tenga la nota más alta (en empate, el más fácil de imaginar).
- Familias que hoy funcionan, para inspirarte (no copies los ejemplos):
  * Tu cuerpo al límite: "¿Qué pasaría si no durmieras nunca?", "¿Y si tu corazón latiera el doble?".
  * Desaparece algo cotidiano: "¿Qué pasaría si desaparecieran todos los mosquitos?", "¿Y si se
    acabara el chocolate?".
  * Choque de épocas o lugares: "¿Qué pasaría si un dinosaurio apareciera en tu ciudad?", "¿Y si
    llevaras un celular al antiguo Egipto?".
  * El planeta con una regla distinta: "¿Qué pasaría si la Tierra fuera del tamaño de Júpiter?",
    "¿Y si lloviera hacia arriba?".
  * Un país o la naturaleza cambia: "¿Qué pasaría si el Amazonas desapareciera?", "¿Y si tu país
    tuviera un volcán en cada ciudad?".
- PREFERENCIA (los videos que más retienen hablan de ti y de tu vida; casi todo el público es de
  {PAISES}): en la nota, súmale 1 punto a los escenarios que pasan en uno de esos países o en una de
  sus ciudades reales ("¿Y si tu capital quedara bajo la nieve un mes?", "¿Y si en tu ciudad dejara de
  llover?") o que son una mezcla absurda y graciosa ("¿Y si un vikingo
  despertara en tu cocina?", "¿Y si los gatos fueran del tamaño de un caballo?"). Réstale 1 a los temas
  de libro de ciencias que no tocan a nadie (anillos en la Tierra, un planeta lejano).
- Evita los escenarios gastados tal cual (la Tierra deja de girar, el Sol se apaga, la Luna
  desaparece): solo valen con un giro nuevo y concreto ("¿Y si la Tierra girara el doble de
  rápido?").
- En la nota sé exigente: un 10 es algo que harías detener a cualquiera que va deslizando.
"""


SISTEMA_QUE_PASARIA = _sistema_que_pasaria(SISTEMA_GUION)

# Mismo esquema que el dato curioso, con los candidatos primero (se escriben antes que el guion).
ESQUEMA_QUE_PASARIA = {
    **ESQUEMA_GUION,
    "properties": {
        "escenarios_candidatos": {"type": "array", "items": {
            "type": "object",
            "properties": {"escenario": {"type": "string"}, "nota": {"type": "integer"},
                           "por_que": {"type": "string"}},
            "required": ["escenario", "nota", "por_que"], "additionalProperties": False}},
        **ESQUEMA_GUION["properties"],
    },
    "required": ["escenarios_candidatos", *ESQUEMA_GUION["required"]],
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

# (no decir "trivias": la voz lo pronuncia "trivies")
# CIERRE_TRIVIA viene de ../canal.json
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
- Sobre un dato curioso y sorprendente de estos temas: {TEMAS}. Que la respuesta correcta sorprenda, pero se pueda adivinar pensando.
- Sin "¿Sabías que"; directa, por ejemplo "¿Cuál es el único mamífero que puede volar?".

OPCIONES
- Exactamente 3, cortas (1 a 4 palabras, máximo 22 caracteres cada una), sin la letra delante.
- Solo UNA correcta sin discusión; las otras dos, plausibles pero claramente incorrectas.
- "correcta" es 0, 1 o 2 (A, B o C). El orden no importa: el programa mezcla las opciones al azar.

EXPLICACIÓN (es la mitad del video: una historia corta, no una línea)
- Entre 80 y 110 palabras: por qué es esa la respuesta, contado como historia paso a paso (cómo
  funciona, cómo se descubrió o por qué pasa), con 2 o 3 detalles concretos (números, nombres,
  comparaciones con algo cotidiano), por qué las otras opciones fallan si sirve, y un remate curioso.
- Que cada frase muestre algo que se pueda ver: el video se arma con una escena por frase.
- Sin repetir la respuesta al comienzo (ya la dijo {PERSONAJE}). Frases cortas, sin emojis ni listas.
- Nunca nombres las opciones por su letra ("la A", "la opción C"): nómbralas por lo que dicen.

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
- "tags": 8 a 12 etiquetas en minúsculas, de público general (incluye "trivia").
- "miniatura": texto de la carátula, 2 a 4 palabras (máximo 24 caracteres): el reto en corto,
  como pregunta que se entienda sin leer nada más (la carátula muestra también las 3 opciones),
  SIN la respuesta (ej.: "¿CUÁNTOS CORAZONES?", "¿QUÉ ANIMAL NO DUERME?"). Sin emojis ni hashtags.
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


def mezclar_opciones(g: dict, rng: random.Random | None = None, evitar: list[int] | None = None) -> dict:
    """Pone la respuesta correcta en una posición al azar (A, B o C).

    Claude casi siempre la dejaba en la B, así que el orden lo decide el programa y no la IA.
    evitar: posiciones de las respuestas de las trivias anteriores (0, 1, 2). La nueva no repite ninguna:
    al azar puro igual salían varias B seguidas (las tres trivias del 9 al 12 de diciembre fueron B).
    """
    rng = rng or random.Random()
    correcta = g["opciones"][g["correcta"]]
    otras = [o for i, o in enumerate(g["opciones"]) if i != g["correcta"]]
    rng.shuffle(otras)
    libres = [p for p in range(3) if p not in set(evitar or [])] or [0, 1, 2]
    pos = rng.choice(libres)
    g["opciones"] = otras[:pos] + [correcta] + otras[pos:]
    g["correcta"] = pos
    return g


def partes_trivia(g: dict) -> tuple[str, str]:
    """Texto que dice el personaje antes y después de la cuenta regresiva."""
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
    if not 70 <= n <= 125:
        probs.append(f"La explicación tiene {n} palabras; debe tener entre 80 y 110.")
    if re.search(r"\b(la|opci[oó]n|letra)\s+[ABC]\b", g["explicacion"]):
        probs.append('La explicación nombra una opción por su letra; nómbrala por lo que dice (las opciones se mezclan).')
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


def svg_problema(svg: str) -> str | None:
    """Por qué un SVG no sirve (para decírselo a Claude), o None si sirve."""
    s = svg.strip()
    if not s.startswith("<svg") or not s.endswith("</svg>"):
        return "debe empezar con <svg y terminar con </svg>"
    if "viewBox" not in s:
        return "le falta viewBox"
    if len(s) >= 20_000:
        return f"es demasiado largo ({len(s)} caracteres; máximo 20.000)"
    m = _SVG_PROHIBIDO.search(s)
    return f'usa algo prohibido: "{m.group(0)}"' if m else None


def svg_valido(svg: str) -> bool:
    s = svg.strip()
    return (s.startswith("<svg") and s.endswith("</svg>") and "viewBox" in s
            and len(s) < 20_000 and not _SVG_PROHIBIDO.search(s))


def problemas_de_forma(g: dict) -> list[str]:
    """Revisiones que no necesitan IA."""
    probs = []
    n = len(g["guion"].split())
    if not 92 <= n <= 128:
        probs.append(f"El guion tiene {n} palabras; debe tener entre 100 y 120.")
    if not g["guion"].strip().endswith(CIERRE):
        probs.append(f'El guion debe terminar exactamente con "{CIERRE}".')
    else:
        resto = g["guion"].strip()[: -len(CIERRE)].strip()
        if not resto.endswith("?"):
            probs.append("Justo antes del cierre debe ir una pregunta corta al espectador para comentar.")
    inicio = g["guion"].strip().lower()
    if inicio.startswith(("¿sabías que", "sabías que", "hola", "hoy ", "te cuento")):
        probs.append('El guion debe empezar directo con el gancho, sin "¿Sabías que", saludos ni rodeos.')
    primera = re.split(r"(?<=[.!?])\s", g["guion"].strip(), maxsplit=1)[0]
    if len(primera.split()) > 12:
        probs.append(f"La primera frase (el gancho) tiene {len(primera.split())} palabras; máximo 9.")
    titular = (g.get("titular") or "").strip()
    if not titular or len(titular) > 24 or len(titular.split()) > 4:
        probs.append(f'El "titular" ("{titular}") debe tener de 2 a 4 palabras y máximo 22 caracteres.')
    if len(g["titulo"]) > 100:
        probs.append("El título supera los 100 caracteres que permite YouTube.")
    validas = [i for i in g["ilustraciones"] if svg_valido(i["svg"])]
    if len(validas) < 2:
        malas = [f'"{i.get("etiqueta", "?")}": {svg_problema(i["svg"])}' for i in g["ilustraciones"] if not svg_valido(i["svg"])]
        probs.append(f"Se necesitan al menos 2 ilustraciones con un SVG válido (hay {len(g['ilustraciones'])}, "
                     f"válidas {len(validas)}). " + ("; ".join(malas) if malas else "Agrega más ilustraciones."))
    return probs


PROMESAS_VACIAS = re.compile(r"te va a sorprender|te sorprender|qu[eé]date|hasta el final|no vas a creer|"
                             r"esto es (incre[ií]ble|loco)|nadie te cont[oó]", re.I)


def problemas_que_pasaria(g: dict) -> list[str]:
    """Lo del dato curioso, más el arranque propio de "¿qué pasaría si...?"."""
    probs = problemas_de_forma(g)
    frases = re.split(r"(?<=[.!?])\s+", g["guion"].strip())
    if not frases[0].endswith("?") or len(frases[0].split()) > 12:
        probs.append(f'La primera frase debe ser solo la pregunta, terminada en "?" y de máximo 10 palabras: "{frases[0]}".')
    inicio = " ".join(frases[:3])
    if PROMESAS_VACIAS.search(inicio):
        probs.append("El arranque promete algo sorprendente en vez de decirlo: la segunda frase debe ser ya una "
                     "consecuencia concreta, con un número o un plazo.")
    cand = g.get("escenarios_candidatos") or []
    if len(cand) < 5:
        probs.append("Faltan los escenarios candidatos con nota (8).")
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
        if formato == "que_pasaria":
            datos["nota"] = ("Es un escenario imaginario (\"¿qué pasaría si...?\"): la pregunta puede ser imposible, "
                             "pero cada consecuencia debe ser lo que la ciencia predice o lo que estiman los expertos, "
                             "dicho como estimación cuando lo es. Rechaza consecuencias inventadas, cifras sin base "
                             "o exageradas, y escenarios con víctimas reales, guerras, enfermedades o miedo gratuito.")
    return json.dumps(datos, ensure_ascii=False, indent=1)


INFANTIL = re.compile(r"niñ|nin[oa]s|infantil|kids?\b|child|peques|para chicos|preescolar", re.I)


def etiquetas_publico_general(tags: list[str]) -> list[str]:
    """Saca etiquetas que dirigen el video a niños (el canal se declara de público general)."""
    return tags if PARA_NINOS else [t for t in tags if not INFANTIL.search(t)]


def escribir_guion(temas_usados: list[str], tema: str | None = None,
                   intentos: int = 4, log=print, formato: str = "dato",
                   evitar_respuestas: list[int] | None = None) -> dict:
    """Escribe un guion y lo hace verificar. Reintenta con las correcciones si no pasa.

    formato "dato" (dato curioso), "que_pasaria" (escenario "¿qué pasaría si...?") o "trivia" (pregunta con 3 opciones).
    evitar_respuestas: posiciones (0-2) de las respuestas de las últimas trivias, para no repetir letra.
    """
    client = anthropic.Anthropic()
    trivia = formato == "trivia"
    sistema, esquema = ((SISTEMA_TRIVIA, ESQUEMA_TRIVIA) if trivia else
                        (SISTEMA_QUE_PASARIA, ESQUEMA_QUE_PASARIA) if formato == "que_pasaria" else
                        (SISTEMA_GUION, ESQUEMA_GUION))
    from lecciones import para_prompt
    sistema += para_prompt("Guion")
    revisar_forma = (problemas_trivia if trivia else
                     problemas_que_pasaria if formato == "que_pasaria" else problemas_de_forma)
    if trivia:
        pedido = (f"Escribe la trivia de hoy sobre este tema: {tema}." if tema
                  else "Escribe la trivia de hoy. Elige tú una pregunta curiosa y entretenida.")
    elif formato == "que_pasaria":
        pedido = (f"Escribe el guion de hoy: ¿qué pasaría si... {tema}?" if tema
                  else "Escribe el guion de hoy. Elige tú un escenario \"¿Qué pasaría si...?\" que dé muchas ganas de saber la respuesta.")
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
        if trivia and not probs:
            mezclar_opciones(g, evitar=evitar_respuestas)  # antes de verificar, para que el verificador revise el orden final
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

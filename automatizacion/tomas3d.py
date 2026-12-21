"""
Claude escribe la lista de tomas del Short en 3D a partir del guion ya aprobado.

Recibe las frases del guion (tal como las dice la voz) y devuelve qué escena del catálogo
se ve durante cada una, con los textos en pantalla. Después se valida y corrige en Python,
así un error del modelo nunca rompe el render.
"""
from __future__ import annotations

import re

import anthropic

from canal import NOMBRE, PERSONAJE  # ../canal.json
from ia import _pedir_json

ESCENAS = ["pueblo", "espacio", "orbita", "mesa", "superficie", "mar", "paisaje", "laboratorio",
           "microscopio", "cuerpo", "historia", "estructura"]
ACCIONES = ["llega", "duda", "explica", "despide"]
PLANETAS = ["venus", "tierra", "marte", "mercurio", "jupiter", "luna"]
ANIMALES = ["pez", "pulpo", "tortuga", "ballena", "medusa", "perro", "gato", "pajaro", "rana", "abeja",
            "tardigrado", "pinguino", "conejo", "trex", "sauropodo", "mamut",
            "koala", "mono", "elefante", "leon", "jirafa", "oso", "tiburon", "delfin",
            "serpiente", "cocodrilo", "buho", "murcielago", "caballo", "cebra", "vaca", "gallina", "hormiga", "mariposa", "arana", "caracol", "cangrejo", "camello", "canguro", "panda", "zorro", "perezoso", "ajolote", "hipopotamo", "foca", "estrella"]
OBJETOS = ["trompo", "banana", "fresa", "manzana", "uva", "tomate", "ampolleta", "reloj", "huevo", "diamante",
           "libro", "lupa", "iman", "pila", "planta", "celular", "hielo", "moneda", "vela", "taza", "lapiz", "pelota", "chocolate", "miel"]
ESTRUCTURAS = ["torre_eiffel", "piramide", "puente", "faro", "rascacielos", "cohete", "avion", "barco", "tren", "auto", "molino", "muralla", "torre_reloj", "globo", "iglu", "moai"]
LUGARES = ["montana", "volcan", "desierto", "polo", "selva"]
EPOCAS = ["prehistoria", "hielo", "egipto", "roma", "medieval"]
ORGANOS = ["corazon", "cerebro", "pulmones", "estomago", "huesos", "ojo"]

SISTEMA_TOMAS = """Eres el director de arte de "NOMBRE_CANAL", un canal de YouTube Shorts animado en 3D
(estilo maqueta de juguete). Recibes el guion de un Short dividido en frases numeradas y decides qué
se ve en pantalla durante cada frase, eligiendo SOLO del catálogo de abajo.

CATÁLOGO DE ESCENAS
- pueblo: PERSONAJE en un pueblito con casas, cerco y un letrero de madera donde va "texto".
  accion: llega (entra caminando y saluda; ideal para presentar), duda (se rasca, aparecen "?"; para
  preguntas como "¿cómo es posible?"), explica (apunta al letrero), despide (saluda y salta; SOLO el cierre).
  Puede llevar un animal a su lado.
- espacio: el planeta gira en primer plano con estrellas y nebulosa; PERSONAJE flota con casco (o, si hay
  animal, flota el animal). planeta: venus | tierra | marte | mercurio | jupiter | luna.
  reves: true si el dato es que gira al revés.
- orbita: el Sol en el centro con planetas girando. modo "una" (un solo planeta y su recorrido, para
  hablar de su año/órbita) o "varias" (varios planetas; "reves" marca en rojo al que gira al revés).
- superficie: suelo de un planeta naranjo (Venus) con el Sol saliendo; letreros OESTE / ESTE.
- mesa: mesa de madera con 1 a 3 objetos que giran despacio: trompo, banana, fresa, manzana, uva,
  tomate, ampolleta, reloj, huevo, diamante, libro (abierto), lupa, iman, pila, planta (en maceta),
  celular, hielo (cubos), moneda (gira), vela (encendida), taza (de café humeante), lapiz, pelota,
  chocolate, miel. PERSONAJE se asoma detrás. El trompo se va frenando (sirve
  para hablar de girar lento). Para comparar cosas, pon 2 o 3.
- mar: fondo del mar con corales, algas, burbujas y un cardumen; animal protagonista (pez, pulpo,
  tortuga, ballena, medusa, tiburon, delfin). PERSONAJE con casco de buzo (pompon false lo saca).
- paisaje: lugar montana | volcan (en erupción) | desierto | polo (nieve, hielo) | selva (palmeras, río).
  Puede llevar un animal (si no, va sin animal).
- laboratorio: mesón con matraces burbujeantes, microscopio, tubos de ensayo y una pizarra donde va
  "texto" (ideal para fórmulas o números). Puede llevar un animal chico sobre el mesón.
- microscopio: vista redonda por el lente con células; puede llevar un animal diminuto (tardigrado, solo
  si el guion habla de él).
- cuerpo: holograma de un cuerpo humano con un órgano encendido: corazon (late), cerebro, pulmones
  (respiran), estomago, huesos (esqueleto), ojo.
- estructura (SOLO la que el guion nombra; nunca otra "parecida" para ilustrar una idea: hablando de
  la Torre Eiffel no va el puente ni el Big Ben): una construcción o vehículo grande en el centro, la cámara gira a su alrededor y PERSONAJE
  al lado. estructura: torre_eiffel | piramide (pirámides de Egipto) | puente (colgante, con autos) |
  faro (con luz que gira) | rascacielos (ciudad) | cohete (despega durante la toma) | avion (cruza
  entre nubes) | barco (con chimenea humeante) | tren (a vapor, avanza) | auto (avanza por la calle) |
  molino (de viento, aspas que giran) | muralla (china, sobre cerros) | torre_reloj (tipo Big Ben) |
  globo (aerostático, sube) | iglu | moai (Rapa Nui, Isla de Pascua). Puede llevar un animal al lado.
- historia: epoca prehistoria (dinosaurios, volcán) | hielo (cueva, fogata, mamut) | egipto (pirámides,
  obelisco, Nilo) | roma (Coliseo, templo) | medieval (castillo). Puede llevar un animal.

ANIMALES: pez, pulpo, tortuga, ballena, medusa, perro, gato, pajaro, rana, abeja, tardigrado,
pinguino, conejo, trex, sauropodo, mamut, koala, mono, elefante, leon, jirafa, oso, tiburon, delfin,
serpiente, cocodrilo, buho, murcielago, caballo, cebra, vaca, gallina, hormiga, mariposa, arana, caracol, cangrejo, camello, canguro, panda, zorro, perezoso, ajolote, hipopotamo, foca, estrella (de mar).
Acuáticos (van en "mar"): pez, pulpo, tortuga, ballena, medusa, tiburon, delfin, cangrejo, estrella, ajolote.
transforma (solo tardígrado): "barril" (se seca y se encoge durante la toma) o "revive".

EXTRAS DE CUALQUIER TOMA
- texto: palabra o frase cortísima en MAYÚSCULAS (máx. 3 palabras, 18 letras) que refuerza la idea
  de la frase. No repitas la frase completa: es un titular. Deja "" si la toma se entiende sola.
- texto2: un segundo dato corto (va en amarillo, abajo). Casi siempre "".
- contador: si la frase dice un número importante, contador_hasta = ese número (el número aparece
  grande contando desde 0) y contador_sufijo = la unidad corta ("DÍAS", "AÑOS", "KM", "°C").
  Solo números que el guion dice. 0 = sin contador. No uses contador y texto2 a la vez con texto largo.

REGLAS
- Cada toma cubre 1 frase (a veces 2 si son muy cortas y van juntas). "frases" = cuántas cubre.
  La suma de "frases" debe ser exactamente el total de frases.
- La primera toma es el gancho: la imagen más llamativa del tema, nunca el pueblo.
- Cambia de escena entre tomas seguidas (o al menos de parámetros) para que el video tenga ritmo.
  La última toma antes de la despedida NO va en el pueblo (la despedida ya es en el pueblo).
  El video dura 30 a 40 segundos: usa escenas distintas del catálogo (lo ideal es una toma
  nueva cada 2 a 4 segundos) y aprovecha todo el catálogo; no repitas la misma escena con los mismos
  parámetros más de dos veces.
- La PENÚLTIMA frase es una pregunta al espectador para que comente: dale su propia toma en pueblo,
  accion duda, con un "texto" corto que resuma la pregunta (ej.: "¿CUÁNTOS CORAZONES?") y, si
  encaja, el animal del tema al lado.
- La ÚLTIMA toma cubre SOLO la última frase (el cierre "¡Sígueme...!"): pueblo, accion despide,
  texto "¡SÍGUEME!".
- LO QUE SE VE TIENE QUE SER LO QUE SE DICE. Si el tema es un animal del catálogo, ese animal es el
  protagonista: va en la primera toma y en la mayoría de las demás (paisaje en su hábitat, pueblo a su
  lado, laboratorio sobre el mesón, mar si vive en el agua).
- Nunca pongas un animal que el guion no nombre (nada de "decorar" con uno cualquiera). Si el animal
  del tema no está en el catálogo, no pongas ninguno: usa escenas y "texto" que lo describan.
- Si el tema no tiene una escena exacta, elige la más cercana y apóyate en "texto" (por ejemplo
  laboratorio con la pizarra, o pueblo explica con el letrero). Nunca muestres algo que contradiga el dato.
- Los campos que no apliquen van vacíos: "" en textos y opciones, 0 en contador, false en reves,
  [] en objetos, true en pompon.
"""
# el nombre del canal y del personaje salen de canal.json
SISTEMA_TOMAS = SISTEMA_TOMAS.replace("NOMBRE_CANAL", NOMBRE).replace("PERSONAJE", PERSONAJE)

_OPC = lambda valores: {"type": "string", "enum": [""] + valores}  # noqa: E731

ESQUEMA_TOMAS = {
    "type": "object",
    "properties": {
        "tomas": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "frases": {"type": "integer"},
                    "escena": {"type": "string", "enum": ESCENAS},
                    "accion": _OPC(ACCIONES),
                    "planeta": _OPC(PLANETAS),
                    "modo": _OPC(["una", "varias"]),
                    "reves": {"type": "boolean"},
                    "objetos": {"type": "array", "items": {"type": "string", "enum": OBJETOS}},
                    "animal": _OPC(ANIMALES),
                    "transforma": _OPC(["barril", "revive"]),
                    "lugar": _OPC(LUGARES),
                    "epoca": _OPC(EPOCAS),
                    "estructura": _OPC(ESTRUCTURAS),
                    "organo": _OPC(ORGANOS),
                    "pompon": {"type": "boolean"},
                    "texto": {"type": "string"},
                    "texto2": {"type": "string"},
                    "contador_hasta": {"type": "number"},
                    "contador_sufijo": {"type": "string"},
                },
                "required": ["frases", "escena", "accion", "planeta", "modo", "reves", "objetos", "animal",
                             "transforma", "lugar", "epoca", "estructura", "organo", "pompon", "texto", "texto2",
                             "contador_hasta", "contador_sufijo"],
                "additionalProperties": False,
            },
        },
    },
    "required": ["tomas"],
    "additionalProperties": False,
}

CIERRE = {"n": 1, "escena": "pueblo", "accion": "despide", "texto": "¡SÍGUEME!"}


COLA = 1.3  # segundos de video después de la voz (igual que en video/src/guion.ts)


def tramos_frases(palabras: list[dict]) -> list[tuple[float, float]]:
    """Inicio y fin (segundos) de cada frase de la voz (termina en . ! ?)."""
    res, inicio = [], None
    for p in palabras:
        if inicio is None:
            inicio = p["inicio"]
        if re.search(r"[.!?]$", p["texto"]):
            res.append((inicio, p["fin"]))
            inicio = None
    if inicio is not None:
        res.append((inicio, palabras[-1]["fin"]))
    return res


def con_tiempos(lista: list[dict], datos: dict) -> list[dict]:
    """Pasa de "n frases por toma" a segundos (desde/hasta) usando los tiempos de la voz."""
    tramos = tramos_frases(datos["palabras"])
    tomas, i = [], 0
    for n, toma in enumerate(lista):
        desde = 0 if n == 0 else tramos[min(i, len(tramos) - 1)][0]
        i += toma["n"]
        tomas.append({k: v for k, v in toma.items() if k != "n"} | {"desde": round(desde, 3)})
    for a, b in zip(tomas, tomas[1:] + [None]):
        a["hasta"] = b["desde"] if b else round(datos["finVoz"] + COLA, 3)
    return tomas


def textos_frases(palabras: list[dict]) -> list[str]:
    """Las frases tal como las agrupa la voz (mismo corte que `frases()`: termina en . ! ?)."""
    res, actual = [], []
    for p in palabras:
        actual.append(p["texto"])
        if re.search(r"[.!?]$", p["texto"]):
            res.append(" ".join(actual))
            actual = []
    if actual:
        res.append(" ".join(actual))
    return res


_SUELTAS = {"EN", "LA", "EL", "LOS", "LAS", "DE", "DEL", "Y", "O", "A", "AL", "CON", "POR", "PARA", "UN", "UNA", "SU", "QUE", "SE"}


def _corto(texto: str, maximo: int) -> str:
    """Acorta sin dejar frases cojas ("SE DERRITE EN LA") ni signos ¡ ¿ sin cerrar."""
    texto = " ".join(texto.upper().split())
    if len(texto) <= maximo:
        palabras = texto.split()
    else:
        palabras = texto[:maximo].rsplit(" ", 1)[0].split() or [texto[:maximo]]
    while len(palabras) > 1 and palabras[-1].strip("¡!¿?.,") in _SUELTAS:
        palabras.pop()
    corto = " ".join(palabras).rstrip(",.")
    for abre, cierra in (("¡", "!"), ("¿", "?")):
        if abre in corto and cierra not in corto:
            corto += cierra
    return corto


def limpiar(crudas: list[dict], total: int) -> list[dict]:
    """Convierte la respuesta del modelo en tomas válidas que cubren exactamente `total` frases."""
    tomas: list[dict] = []
    for c in crudas:
        t: dict = {"n": max(1, int(c.get("frases") or 1)), "escena": c["escena"]}
        for campo in ("accion", "planeta", "modo", "animal", "transforma", "lugar", "epoca", "estructura", "organo"):
            if c.get(campo):
                t[campo] = c[campo]
        if c.get("reves"):
            t["reves"] = True
        if c.get("objetos"):
            t["objetos"] = c["objetos"][:3]
        if c.get("pompon") is False:
            t["pompon"] = False
        for campo, maximo in (("texto", 22), ("texto2", 22)):
            if (c.get(campo) or "").strip():
                t[campo] = _corto(c[campo], maximo)
        if (c.get("contador_hasta") or 0) > 0:
            t["contador"] = {"hasta": c["contador_hasta"], "sufijo": _corto(c.get("contador_sufijo") or "", 18)}
        if t["escena"] == "pueblo" and "accion" not in t:
            t["accion"] = "explica"
        if t.get("accion") == "despide":  # la despedida es solo para el cierre
            t["accion"] = "explica"
        if t["escena"] in ("espacio", "orbita") and "planeta" not in t:
            t["planeta"] = "tierra" if t["escena"] == "espacio" else "venus"
        tomas.append(t)

    # el cierre siempre es su propia toma, y el resto cubre exactamente las frases anteriores
    cuerpo = max(0, total - 1)
    res, usadas = [], 0
    for t in tomas:
        if usadas >= cuerpo:
            break
        t["n"] = min(t["n"], cuerpo - usadas)
        usadas += t["n"]
        res.append(t)
    if usadas < cuerpo:
        if res:
            res[-1]["n"] += cuerpo - usadas
        else:
            res.append({"n": cuerpo, "escena": "pueblo", "accion": "explica"})
    if res and res[0]["escena"] == "pueblo" and res[0].get("accion") == "explica":
        res[0]["accion"] = "llega"
    return res + [dict(CIERRE)]


# Cómo se nombra cada animal en el guion (para no mostrar uno que no se dice y sí mostrar el del tema)
NOMBRES_ANIMAL = {
    "pez": r"pez|peces", "pulpo": r"pulpos?", "tortuga": r"tortugas?", "ballena": r"ballenas?",
    "medusa": r"medusas?", "perro": r"perros?|perritos?|cachorros?", "gato": r"gatos?|gatitos?",
    "pajaro": r"p[aá]jaros?|aves?", "rana": r"ranas?|sapos?", "abeja": r"abejas?",
    "tardigrado": r"tard[ií]grados?|osos? de agua", "pinguino": r"ping[uü]inos?", "conejo": r"conejos?",
    "trex": r"t\.? ?-?rex|tiranosaurios?", "sauropodo": r"saur[oó]podos?|braquiosaurios?|diplodocus|brontosaurios?",
    "mamut": r"mamut(s|es)?", "koala": r"koalas?", "mono": r"monos?|chimpanc[eé]s?|gorilas?|orangutan(es)?",
    "elefante": r"elefantes?", "leon": r"le[oó]n|leones|leonas?", "jirafa": r"jirafas?",
    "oso": r"osos?(?! de agua)", "tiburon": r"tibur[oó]n(es)?", "delfin": r"delf[ií]n(es)?",
    "serpiente": r"serpientes?|culebras?|v[ií]boras?|cobras?|pit[oó]n(es)?", "cocodrilo": r"cocodrilos?|caimanes|caim[aá]n|lagartos?",
    "buho": r"b[uú]hos?|lechuzas?", "murcielago": r"murci[eé]lagos?", "caballo": r"caballos?|yeguas?|potros?",
    "cebra": r"cebras?", "vaca": r"vacas?|toros?|bueyes", "gallina": r"gallinas?|gallos?|pollos?|pollitos?",
    "hormiga": r"hormigas?", "mariposa": r"mariposas?|orugas?", "arana": r"ara[ñn]as?|tar[aá]ntulas?",
    "caracol": r"caracol(es)?|babosas?", "cangrejo": r"cangrejos?", "camello": r"camellos?|dromedarios?",
    "canguro": r"canguros?", "panda": r"pandas?", "zorro": r"zorros?", "perezoso": r"perezosos?",
    "ajolote": r"ajolotes?|axolotes?", "hipopotamo": r"hipop[oó]tamos?", "foca": r"focas?|lobos? marinos?",
    "estrella": r"estrellas? de mar",
}
ACUATICOS = {"pez", "pulpo", "tortuga", "ballena", "medusa", "tiburon", "delfin", "cangrejo", "estrella", "ajolote"}
HABITAT = {"koala": "selva", "mono": "selva", "rana": "selva", "elefante": "desierto", "leon": "desierto",
           "jirafa": "desierto", "oso": "montana", "conejo": "montana", "pinguino": "polo",
           "serpiente": "selva", "cocodrilo": "selva", "perezoso": "selva", "mariposa": "selva", "arana": "selva",
           "camello": "desierto", "canguro": "desierto", "cebra": "desierto", "hipopotamo": "selva",
           "foca": "polo", "panda": "montana", "zorro": "montana", "buho": "montana", "caballo": "montana",
           "vaca": "montana", "gallina": "montana", "hormiga": "montana", "caracol": "montana", "murcielago": "montana"}


def animales_nombrados(texto: str) -> dict[str, int]:
    """Animales del catálogo que el texto nombra, con cuántas veces."""
    cuenta = {}
    for animal, patron in NOMBRES_ANIMAL.items():
        n = len(re.findall(rf"\b(?:{patron})\b", texto, flags=re.IGNORECASE))
        if n:
            cuenta[animal] = n
    return cuenta


NOMBRES_ESTRUCTURA = {
    "torre_eiffel": r"eiffel", "piramide": r"pir[aá]mides?", "puente": r"puentes?",
    "faro": r"faros?\b", "rascacielos": r"rascacielos|edificios? (m[aá]s )?alto|ciudad(es)?\b|avenidas?", "cohete": r"cohetes?|naves? espacial",
    "avion": r"avi[oó]n|aviones|aeroplano", "barco": r"barcos?|buques?|transatl[aá]ntico|naveg",
    "tren": r"\btren(es)?\b|locomotora|ferrocarril", "auto": r"\bautos?\b|coches?|autom[oó]vil",
    "molino": r"molinos?", "muralla": r"muralla", "torre_reloj": r"big ben|torre del reloj|campanario",
    "globo": r"globos? aerost", "iglu": r"igl[uú]s?|inuit", "moai": r"mo[aá]is?|isla de pascua|rapa nui",
}


def estructuras_nombradas(texto: str) -> dict[str, int]:
    bajo = texto.lower()
    return {e: n for e, pat in NOMBRES_ESTRUCTURA.items() if (n := len(re.findall(pat, bajo)))}


def frases_por_toma(tomas: list[dict], texto: str) -> list[str]:
    """El texto que dice la voz durante cada toma (cada toma cubre "n" frases seguidas)."""
    frases = [f for f in re.split(r"(?<=[.!?])\s+", texto.strip()) if f]
    res, i = [], 0
    for t in tomas:
        n = max(1, int(t.get("n") or 1))
        res.append(" ".join(frases[i:i + n]))
        i += n
    return res


def _lugar_de_frase(frase: str) -> bool:
    """¿La frase habla de un lugar con escena propia (la Luna, un bosque, un desierto)?"""
    return bool(re.search(r"\bluna\b|astronauta|apolo|bosque|[aá]rbol|selva|plantas?|musgo|hierba|desierto|arena",
                          frase.lower()))


def _sin_estructura(t: dict, frase: str) -> None:
    """Qué mostrar cuando la estructura o el suelo elegido no calzan con lo que se dice."""
    bajo = frase.lower()
    for k in ("estructura", "lugar"):
        t.pop(k, None)
    if re.search(r"\bluna\b|astronauta|apolo", bajo):
        t["escena"], t["planeta"] = "espacio", "luna"
    elif re.search(r"bosque|[aá]rbol|selva|plantas?|musgo|hierba", bajo):
        t["escena"], t["lugar"] = "paisaje", "selva"
    elif "rascacielos" in estructuras_nombradas(bajo):
        t["escena"], t["estructura"] = "estructura", "rascacielos"
    elif re.search(r"desierto|arena", bajo):
        t["escena"], t["lugar"] = "paisaje", "desierto"
    else:
        t["escena"], t["accion"] = "pueblo", "explica"


def ajustar_estructuras(tomas: list[dict], tema: str, texto: str) -> list[dict]:
    """Nunca mostrar otra construcción "de ejemplo". Una estructura va solo si su frase la nombra, o si es la
    protagonista del guion (nombrada 3 veces o más, como la Torre Eiffel en su historia). En "¿qué pasaría si
    los humanos desaparecieran?" el puente (nombrado una vez) aparecía con "las pisadas del Apolo"."""
    nombradas = estructuras_nombradas(texto)
    protagonistas = {e for e, n in nombradas.items() if n >= 3}
    for t, frase in zip(tomas, frases_por_toma(tomas, texto)):
        if t.get("escena") != "estructura":
            continue
        en_frase = estructuras_nombradas(frase)
        if t.get("estructura") in en_frase or t.get("estructura") in protagonistas:
            continue
        if en_frase:
            t["estructura"] = max(en_frase, key=en_frase.get)
        elif protagonistas and not _lugar_de_frase(frase):
            t["estructura"] = max(protagonistas, key=nombradas.get)
        else:
            _sin_estructura(t, frase)
    return tomas


PLANETA_DISTINTO = r"\bmarte\b|\bvenus\b|\bmercurio\b|j[uú]piter|otro planeta|otro mundo"


def ajustar_superficie(tomas: list[dict], tema: str, texto: str) -> list[dict]:
    """La "superficie" es el suelo naranjo de Venus con letreros OESTE/ESTE: solo cuando se habla de otro planeta.
    En la ciudad sin humanos salía con "avenidas vacías" y "ciudad bosque" (Gemini, 6/10)."""
    if re.search(PLANETA_DISTINTO, tema.lower()):
        return tomas
    for t, frase in zip(tomas, frases_por_toma(tomas, texto)):
        if t.get("escena") == "superficie" and not re.search(PLANETA_DISTINTO, frase.lower()):
            _sin_estructura(t, frase)
    return tomas


PLANETAS_FUERA = r"\bmarte\b|\bvenus\b|\bmercurio\b|j[uú]piter|\bluna\b"


def ajustar_otro_planeta(tomas: list[dict], tema: str, texto: str = "") -> list[dict]:
    """Si el tema es otro planeta (Marte, Venus...), el "paisaje" de la Tierra no va: el desierto con pirámides
    o el pasto se ven terrestres (Gemini lo marcó grave en la trivia de los atardeceres de Marte). Pasa a la
    superficie de un planeta, con el Sol en el horizonte."""
    if not re.search(PLANETAS_FUERA, tema.lower()):
        return tomas
    # salvo que esa frase hable de la Tierra (la ciudad sin humanos nombra la Luna, pero su bosque es terrestre)
    terrestre = r"bosque|[aá]rbol|selva|plantas?|hierba|musgo|ciudad|\btierra\b|oc[eé]ano|r[ií]o"
    frases = frases_por_toma(tomas, texto) if texto else [""] * len(tomas)
    for t, frase in zip(tomas, frases):
        if t.get("escena") == "paisaje" and not re.search(terrestre, frase.lower()):
            t["escena"] = "superficie"
            t.pop("lugar", None)
    return tomas


def evitar_salto_final(tomas: list[dict]) -> list[dict]:
    """Dos tomas seguidas en el pueblo hacen "saltar" a Pompón de lugar con el mismo fondo (Gemini lo marcó como
    aparición brusca, al final y a mitad del video). Una de las dos pasa al laboratorio, con su texto en la pizarra:
    la primera, salvo que sea la que llega o la despedida (esas se quedan en el pueblo)."""
    for i in range(1, len(tomas)):
        a, b = tomas[i - 1], tomas[i]
        if a.get("escena") != "pueblo" or b.get("escena") != "pueblo":
            continue
        fijas = ("llega", "despide")
        cambia = a if a.get("accion") not in fijas else b if b.get("accion") not in fijas else None
        if cambia is None:  # llega seguida de la despedida: la que llega pasa a explicar en el laboratorio
            cambia = a
        cambia["escena"] = "laboratorio"
        cambia.pop("accion", None)
    return tomas


def ajustar_animales(tomas: list[dict], tema: str, texto: str) -> list[dict]:
    """Lo que se ve tiene que ser lo que se dice: saca los animales que el guion no nombra y pone al
    protagonista (el animal del tema) en las escenas donde cabe y no hay otro."""
    ajustar_estructuras(tomas, tema, texto)
    ajustar_superficie(tomas, tema, texto)
    ajustar_otro_planeta(tomas, tema, texto)
    evitar_salto_final(tomas)
    nombrados = animales_nombrados(texto)
    del_tema = animales_nombrados(tema)
    protagonista = max(del_tema or nombrados or {"": 0}, key=lambda a: (a in del_tema, nombrados.get(a, 0))) or None
    for t in tomas:
        if t.get("animal") and t["animal"] not in nombrados:
            t.pop("animal")
            t.pop("transforma", None)
        if not protagonista or t.get("animal"):
            continue
        cabe = (t["escena"] == "mar") if protagonista in ACUATICOS else (
            t["escena"] in ("paisaje", "laboratorio") or (t["escena"] == "pueblo" and t.get("accion") != "despide"))
        if cabe:
            t["animal"] = protagonista
            if t["escena"] == "paisaje" and protagonista in HABITAT and not t.get("lugar"):
                t["lugar"] = HABITAT[protagonista]
    return tomas


def escribir_tomas(g: dict, frases: list[str], log=print) -> list[dict]:
    """Pide a Claude la lista de tomas para un guion ya aprobado. Devuelve tomas con "n" (frases que cubre)."""
    numeradas = "\n".join(f"{i}. {f}" for i, f in enumerate(frases, 1))
    mensaje = (f"Tema: {g.get('tema', '')}\n\nGuion en {len(frases)} frases:\n{numeradas}\n\n"
               f"Arma la lista de tomas (la suma de \"frases\" debe dar {len(frases)}).")
    log("Claude arma la lista de tomas 3D...")
    from lecciones import para_prompt
    respuesta = _pedir_json(anthropic.Anthropic(), SISTEMA_TOMAS + para_prompt("Tomas 3D"), mensaje,
                            ESQUEMA_TOMAS, effort="medium")
    tomas = limpiar(respuesta["tomas"], len(frases))
    log(f"{len(tomas)} tomas: " + ", ".join(t["escena"] for t in tomas))
    return tomas

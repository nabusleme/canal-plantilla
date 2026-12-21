"""Convierte un guion + la voz en los datos (props) que usa el video de Remotion."""
import unicodedata

from canal import CANAL, ETIQUETA_DATO, ETIQUETA_TRIVIA, PALABRA_SALTO  # ../canal.json

ETIQUETA_QUE_PASARIA = CANAL.get("etiqueta_que_pasaria", "¿QUÉ PASARÍA SI...?")

PUNTUACION = "¿?¡!.,:;\"'()«»…—-"


def normalizar(s: str) -> str:
    s = unicodedata.normalize("NFD", s.lower().strip(PUNTUACION + " "))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return s.strip(PUNTUACION)


def palabras_para_subtitulos(guion: str, palabras_tts: list[dict]) -> list[dict]:
    """Usa las palabras del guion (con signos ¿? ¡!) si coinciden una a una con las de la voz."""
    # La voz a veces junta varias palabras en una ("unos 385 millones"): se separan repartiendo el tiempo
    separadas = []
    for w in palabras_tts:
        partes = w["texto"].split()
        paso = (w["fin"] - w["inicio"]) / max(len(partes), 1)
        separadas += [{"texto": p, "inicio": w["inicio"] + k * paso, "fin": w["inicio"] + (k + 1) * paso}
                      for k, p in enumerate(partes)]
    palabras_tts = separadas
    tokens = guion.split()
    if len(tokens) == len(palabras_tts):
        return [{**w, "texto": t} for w, t in zip(palabras_tts, tokens)]
    return palabras_tts


def buscar(palabras: list[dict], ref: str, desde: int = 0) -> int | None:
    """Índice de la primera palabra (desde `desde`) que coincide con `ref` (usa su primera palabra)."""
    partes = ref.split()
    if not partes:
        return None
    r = normalizar(partes[0])
    if not r:
        return None
    norm = [normalizar(w["texto"]) for w in palabras]
    for i in range(desde, len(palabras)):
        if norm[i] == r:
            return i
    for i in range(desde, len(palabras)):  # coincidencia parcial (plurales, etc.)
        if len(r) >= 4 and (norm[i].startswith(r) or r.startswith(norm[i]) and len(norm[i]) >= 4):
            return i
    return None


VACIAS = {"al", "de", "del", "el", "la", "los", "las", "en", "y", "se", "un", "una", "su", "sus", "por", "con", "que"}


def inicio_de_frase(palabras: list[dict], i: int) -> int:
    """Índice de la primera palabra de la frase que contiene la palabra i."""
    while i > 0 and not palabras[i - 1]["texto"].rstrip("»\"'").endswith((".", "?", "!", ":")):
        i -= 1
    return i


def ajustar_inicio(palabras: list[dict], etiqueta: str, i_desde: int, i_hasta: int | None) -> int:
    """Si la ilustración empieza en una frase que no nombra lo dibujado, la mueve a la frase que sí.

    Busca las palabras de la etiqueta (sin números ni palabras vacías) dentro de su tramo; si la
    primera aparición está en una frase posterior a la de inicio, empieza en esa frase.
    """
    claves = {normalizar(w) for w in etiqueta.split()} - VACIAS
    claves = {c for c in claves if len(c) >= 3 and not c.isdigit()}
    if not claves:
        return i_desde
    fin = i_hasta if i_hasta is not None else len(palabras)
    for i in range(i_desde, fin):
        w = normalizar(palabras[i]["texto"])
        if any(w == c or (len(c) >= 4 and w.startswith(c)) for c in claves):
            frase = inicio_de_frase(palabras, i)
            return max(i_desde, frase)
    return i_desde


def fin_de_frase(palabras: list[dict], i: int) -> float:
    """Segundo en que termina la frase que contiene la palabra i."""
    while i < len(palabras) - 1 and not palabras[i]["texto"].rstrip("»\"'").endswith((".", "?", "!", ":")):
        i += 1
    return palabras[i]["fin"]


ADELANTO = 0.15  # segundos: la ilustración entra un poquito antes de la palabra


def construir(g: dict, palabras_tts: list[dict], boca: list[float], audio: str,
              etiqueta: str = ETIQUETA_DATO, extra_momentos: dict | None = None,
              inicio_busqueda: int = 1, gancho: bool = True) -> dict:
    """g: guion con 'guion', 'sorpresa', 'enfasis', 'ilustraciones' (desde/hasta por palabra).

    inicio_busqueda: desde qué palabra buscar momentos e ilustraciones (en la trivia, la explicación).
    gancho: la primera ilustración ya está en pantalla en el primer cuadro (no entra animada).
    """
    palabras = palabras_para_subtitulos(g["guion"], palabras_tts)
    fin_voz = palabras[-1]["fin"]
    t = lambda i: palabras[i]["inicio"]  # noqa: E731

    i_salto = buscar(palabras, PALABRA_SALTO, inicio_busqueda)
    salto = t(i_salto) if i_salto is not None else None
    limite = (salto - 0.2) if salto is not None else fin_voz

    sorpresa = [{"desde": t(0), "hasta": t(0) + 1.0}]  # "¿Sabías…?"
    for w in g.get("sorpresa", []):
        i = buscar(palabras, w, max(2, inicio_busqueda))
        if i is not None:
            sorpresa.append({"desde": t(i), "hasta": t(i) + 1.0})

    enfasis = sorted({t(i) for w in g.get("enfasis", [])
                      if (i := buscar(palabras, w, inicio_busqueda)) is not None}
                     | ({t(0)} if gancho else set()))  # saltito con la primera palabra

    ilustraciones = []
    previo = inicio_busqueda
    items = g.get("ilustraciones", [])
    for n, il in enumerate(items):
        primera = gancho and n == 0
        i_desde = 0 if primera else buscar(palabras, il["desde"], previo)
        if i_desde is None:
            continue
        i_hasta = buscar(palabras, il["hasta"], i_desde + 1)
        if i_hasta is None and n + 1 < len(items):
            i_hasta = buscar(palabras, items[n + 1]["desde"], i_desde + 1)
        if not primera:
            i_desde = ajustar_inicio(palabras, il["etiqueta"], i_desde, i_hasta)
        # la del gancho "empieza" antes del video, así en el cuadro 0 ya está entera
        desde = -0.4 if primera else max(0.0, t(i_desde) - ADELANTO)
        hasta = min(t(i_hasta) if i_hasta is not None else desde + 4.0, limite)
        if not il.get("componente"):
            # Un dibujo acompaña su frase: se va cuando la frase termina (mínimo ~2,5 s en pantalla)
            fin = fin_de_frase(palabras, i_desde)
            if fin - desde < 2.5 and fin < limite:
                fin = fin_de_frase(palabras, next(k for k, w in enumerate(palabras) if w["fin"] >= fin) + 1)
            hasta = min(fin + 0.4, limite)  # la "hasta" de la IA solía cortar antes de la última palabra
        if ilustraciones and desde < ilustraciones[-1]["hasta"]:
            ilustraciones[-1]["hasta"] = desde  # que no se pisen
        if hasta - desde < 1.2:
            continue
        item = {"desde": desde, "hasta": hasta, "etiqueta": il["etiqueta"].upper()[:20]}
        if il.get("componente"):
            item["componente"] = il["componente"]
        else:
            item["svg"] = il["svg"]
        ilustraciones.append(item)
        previo = i_desde + 1

    # Sin huecos: un dibujo queda en pantalla hasta que aparece el siguiente (pantalla vacía = se van)
    for a, b in zip(ilustraciones, ilustraciones[1:]):
        if not a.get("componente"):
            a["hasta"] = max(a["hasta"], b["desde"])

    momentos = {"sorpresa": sorpresa, "enfasis": enfasis, "apuntaGorro": None, "salto": salto}
    momentos.update(extra_momentos or {})
    return {
        "audio": audio,
        "etiqueta": ETIQUETA_QUE_PASARIA if g.get("formato") == "que_pasaria" and etiqueta == ETIQUETA_DATO else etiqueta,
        "palabras": palabras,
        "boca": boca,
        "finVoz": fin_voz,
        "momentos": momentos,
        "ilustraciones": ilustraciones,
    }


MIN_TARJETAS = 2.0  # segundos mínimos con la respuesta marcada antes de pasar a los dibujos
MAX_TARJETAS = 3.2


def construir_trivia(g: dict, antes: str, despues: str, pal_antes: list[dict], pal_despues: list[dict],
                     boca: list[float], audio: str, cuenta: dict, tics: list[float]) -> dict:
    """Trivia: tarjetas A/B/C mientras pregunta, cuenta regresiva en `cuenta` y luego la explicación.

    pal_despues ya viene desplazada al tiempo en que suena dentro del audio completo.
    """
    pa = palabras_para_subtitulos(antes, pal_antes)
    pd = palabras_para_subtitulos(despues, pal_despues)

    # Las letras de las opciones: las últimas "A", "B", "C" de la primera parte (la pregunta puede traer "a")
    norm = [normalizar(w["texto"]) for w in pa]
    pos, hasta = [], len(pa)
    for letra in "cba":
        i = next((k for k in range(hasta - 1, -1, -1) if norm[k] == letra), None)
        if i is None:
            raise ValueError(f"No encontré la opción {letra.upper()} en la voz")
        pos.insert(0, i)
        hasta = i
    revela = pd[0]["inicio"]

    datos = construir(
        {**g, "guion": f"{antes} {despues}"}, pa + pd, boca, audio, etiqueta=ETIQUETA_TRIVIA,
        extra_momentos={"apuntaGorro": {"desde": cuenta["desde"], "hasta": cuenta["hasta"]}},  # pensando
        inicio_busqueda=len(pa) + 2, gancho=False,  # al comienzo están las tarjetas
    )

    # Las tarjetas quedan un rato con la respuesta marcada; los dibujos de la explicación van después
    ils = datos["ilustraciones"]
    fin_tarjetas = revela + MAX_TARJETAS
    if ils:
        fin_tarjetas = max(revela + MIN_TARJETAS, min(fin_tarjetas, ils[0]["desde"]))
    datos["ilustraciones"] = [
        {**il, "desde": max(il["desde"], fin_tarjetas)} for il in ils if il["hasta"] - fin_tarjetas >= 1.2
    ]
    m = datos["momentos"]
    m["sorpresa"].append({"desde": revela, "hasta": revela + 1.0})
    m["enfasis"] = sorted(set(m["enfasis"]) | {revela})
    datos["trivia"] = {
        "opciones": [{"letra": "ABC"[n], "texto": g["opciones"][n].strip().rstrip("."),
                      "desde": pa[i]["inicio"]} for n, i in enumerate(pos)],
        "correcta": g["correcta"],
        "cuenta": cuenta,
        "tics": list(tics),
        "revela": revela,
        "hasta": fin_tarjetas,
    }
    return datos


def ejemplo_pulpo(palabras_tts: list[dict], boca: list[float], guion: str) -> dict:
    """El episodio del pulpo con sus ilustraciones animadas hechas a mano."""
    g = {
        "guion": guion,
        "sorpresa": ["curioso"],
        "enfasis": ["tres", "azul", "detiene"],
        "ilustraciones": [
            {"desde": "pulpo", "hasta": "dos", "etiqueta": "PULPO", "componente": "pulpo"},
            {"desde": "dos", "hasta": "azul", "etiqueta": "3 CORAZONES", "componente": "corazones"},
            {"desde": "azul", "hasta": "lo", "etiqueta": "SANGRE AZUL", "componente": "gota"},
            {"desde": "nada", "hasta": "sígueme", "etiqueta": "¡SE DETIENE!", "componente": "pausa"},
        ],
    }
    palabras = palabras_para_subtitulos(guion, palabras_tts)
    i_como, i_gorro, i_tres = (buscar(palabras, w) for w in ("como", "gorro", "tres"))
    extra = {
        "apuntaGorro": {"desde": palabras[i_como]["inicio"], "hasta": palabras[i_gorro]["fin"] + 0.3},
        "tres": palabras[i_tres]["inicio"],
    }
    return construir(g, palabras_tts, boca, "episodios/ejemplo/voz.mp3", extra_momentos=extra, gancho=False)

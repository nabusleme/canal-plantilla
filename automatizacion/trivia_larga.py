"""Trivia larga: 5 a 10 preguntas NUEVAS (no son las de los Shorts) en un video horizontal.

  python trivia_larga.py                          → 8 preguntas; el tema rota (el menos usado)
  python trivia_larga.py --preguntas 5 --tema "volcanes"
  python trivia_larga.py --no-subir               → solo hace el video (../salida/trivia_<fecha>_<tema>/)

Cada pregunta la escribe Claude y la revisa el verificador, igual que las trivias de los Shorts
(unos 0,15 a 0,30 USD por pregunta). Se sube como privado. Las preguntas usadas quedan en
trivias-largas.json para no repetirlas (ni aquí ni en los Shorts).
"""
import argparse
import datetime as dt
import json
import sys

import producir
from producir import BASE, SALIDA, log, slug
from canal import HASHTAGS_LARGO, TEMAS_TRIVIA_LARGA
from recopilacion import NOMBRE, dibujos, guion_simple, palabra, renderizar_largo, subir, tiempo

REGISTRO = BASE / "trivias-largas.json"
# Temas que rotan (en canal.json → "temas_trivia_larga": [cómo se dice, cómo va en la portada])
TEMAS = [tuple(t) for t in TEMAS_TRIVIA_LARGA] or [("cultura general", "DE CULTURA GENERAL")]
MINIMO = 5


def leer_registro() -> list[dict]:
    return json.loads(REGISTRO.read_text(encoding="utf-8")) if REGISTRO.exists() else []


def temas_usados() -> list[str]:
    """Todo lo ya preguntado o contado (Shorts y trivias largas), para no repetir."""
    return [h["tema"] for h in producir.leer_historial()] + [p for r in leer_registro() for p in r["preguntas"]]


def elegir_tema(registro: list[dict]) -> tuple[str, str]:
    ultima_vez = {r["tema"]: r["fecha"] for r in registro}
    return min(TEMAS, key=lambda t: ultima_vez.get(t[0], ""))  # el que hace más tiempo no sale


def escribir_preguntas(tema: str, cantidad: int) -> list[dict]:
    from ia import ErrorIA, escribir_guion
    usados = temas_usados()
    preguntas = []
    for k in range(1, cantidad + 1):
        log(f"Pregunta {k} de {cantidad}")
        try:
            g = escribir_guion(usados, tema=f"{tema} (una pregunta distinta de las anteriores)",
                               log=log, formato="trivia",
                               evitar_respuestas=[p["correcta"] for p in preguntas[-2:]])  # no 2 iguales seguidas
        except ErrorIA as ex:
            log(f"  Se omite: {ex}")
            continue
        preguntas.append(g)
        usados.append(g["tema"])
    return preguntas


def main() -> int:
    ap = argparse.ArgumentParser(description="Video largo de trivia con preguntas nuevas")
    ap.add_argument("--preguntas", type=int, default=8)
    ap.add_argument("--tema", help="tema de la trivia (si no, rota entre los de la lista)")
    ap.add_argument("--no-subir", action="store_true")
    args = ap.parse_args()
    producir.cargar_env()
    registro = leer_registro()

    if args.tema:
        tema, rotulo = args.tema, args.tema.upper()[:18]
    else:
        tema, rotulo = elegir_tema(registro)
    cantidad = max(MINIMO, min(10, args.preguntas))
    log(f"Trivia larga: {cantidad} preguntas sobre {tema}")

    preguntas = escribir_preguntas(tema, cantidad)
    if len(preguntas) < MINIMO:
        log(f"Solo salieron {len(preguntas)} preguntas aprobadas; se necesitan {MINIMO}. No se hace.")
        return 1
    n = len(preguntas)

    destino = SALIDA / f"trivia_{dt.date.today()}_{slug(tema)}"
    destino.mkdir(parents=True, exist_ok=True)
    (destino / "preguntas.json").write_text(json.dumps(preguntas, ensure_ascii=False, indent=1), encoding="utf-8")

    intro = (f"¡{palabra(n).capitalize()} preguntas sobre {tema} que casi nadie acierta! "
             f"Anota tus respuestas y al final cuéntame cuántas sacaste. ¿Listo? ¡Empecemos!")
    despedida = ("¿Cuántas acertaste? Escribe tu puntaje en los comentarios. "
                 "¡Y sígueme para más preguntas cada semana!")
    prefijos = [f"Pregunta número {palabra(k)}." for k in range(1, n)] + ["Y la última pregunta."]
    piezas = [("intro", guion_simple(intro), "")]
    piezas += [("dato", {**g, "titulo": g["pregunta"]}, pref) for g, pref in zip(preguntas, prefijos)]
    piezas.append(("outro", guion_simple(despedida), ""))
    rotulos = {"linea1": "PREGUNTAS", "linea2": rotulo, "cartel": "TRIVIA", "unidad": "PREGUNTA",
               "lema": "MÁS PREGUNTAS CADA SEMANA"}
    caratula = {"linea1": "PREGUNTAS", "linea2": rotulo, "gancho": "¿Cuántas sabes?", "svgs": dibujos(preguntas)}
    t, inicios = renderizar_largo(piezas, destino, n, caratula, rotulos)

    minutos = max(1, round(t / 60))
    titulo = f"Trivia: {n} preguntas sobre {tema} que casi nadie acierta ({minutos} min) | {NOMBRE}"
    if len(titulo) > 100:
        titulo = f"Trivia: {n} preguntas sobre {tema} | {NOMBRE}"[:100]
    descripcion = (
        f"¿Cuántas vas a acertar? {n} preguntas sobre {tema} con 3 opciones cada una: piensa tu "
        f"respuesta durante la cuenta regresiva y escribe tu puntaje en los comentarios.\n\n"
        + "\n".join(f"{tiempo(c)} Pregunta {k}" for k, c in enumerate(inicios, 1))
        + f"\n\n#Trivia #PreguntasYRespuestas {HASHTAGS_LARGO}"
    )
    tags = ["trivia", "preguntas y respuestas", "quiz", "cultura general", "datos curiosos", tema]
    for g in preguntas:
        tags += [x for x in g.get("tags", []) if x not in tags and "short" not in x.lower()]
    datos = {"titulo": titulo, "descripcion": descripcion, "tags": tags, "duracion": round(t)}
    (destino / "publicar.txt").write_text(
        f"TÍTULO\n{titulo}\n\nDESCRIPCIÓN\n{descripcion}\n\nETIQUETAS\n{', '.join(tags)}\n\n"
        "RESPUESTAS (no van en la descripción)\n"
        + "\n".join(f"{k}. {g['pregunta']} → {'ABC'[g['correcta']]}: {g['opciones'][g['correcta']]}"
                    for k, g in enumerate(preguntas, 1)) + "\n", encoding="utf-8")
    log(f"Listo: {destino / 'video.mp4'} ({tiempo(t)})")

    url = None if args.no_subir else subir(destino, datos)
    registro.append({"fecha": f"{dt.date.today()}", "tema": tema, "titulo": titulo,
                     "preguntas": [g["tema"] for g in preguntas], **({"youtube": url} if url else {})})
    REGISTRO.write_text(json.dumps(registro, ensure_ascii=False, indent=1), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())

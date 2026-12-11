"""Recopilación semanal: junta los Shorts públicos de la semana en un video horizontal y lo sube.

  python recopilacion.py               → últimos 7 días, sube a YouTube como privado
  python recopilacion.py --dias 14     → otra ventana de tiempo
  python recopilacion.py --no-subir    → solo hace el video (queda en ../salida/recopilacion_<fecha>/)

Rehace cada Short desde su guion (guiones/<carpeta>.json, sin IA), lo pone al centro de un fondo
horizontal con el número y el título del dato, agrega una portada y arma capítulos en la
descripción. Solo usa videos que ya publicaste (públicos): así entra solo lo que revisaste.
Los videos largos suman horas de visualización, que cuentan para monetizar.
"""
import argparse
import datetime as dt
import json
import math
import re
import shutil
import subprocess
import sys
from pathlib import Path

import producir
from producir import BASE, NPX, SALIDA, VIDEO, log

GUIONES = BASE / "guiones"
from canal import CIERRE_DATO, HASHTAGS_LARGO, NOMBRE  # ../canal.json
REGISTRO_RECOP = BASE / "recopilaciones.json"
MINIMO = 3


def duracion(mp4: Path) -> float:
    r = subprocess.run([NPX, "remotion", "ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "csv=p=0", str(mp4)], cwd=VIDEO, check=True, capture_output=True, text=True)
    return float(r.stdout.strip())


def guion_de(carpeta: str) -> dict | None:
    for f in (GUIONES / f"{carpeta}.json", SALIDA / carpeta / "guion.json"):
        if f.exists():
            return json.loads(f.read_text(encoding="utf-8"))
    return None


def estado(urls: list[str]) -> dict[str, int]:
    """Enlaces públicos hoy en el canal, con sus vistas (sin credenciales: todos, con 0 vistas)."""
    import youtube
    if not youtube.hay_credenciales():
        return {u: 0 for u in urls}
    from googleapiclient.discovery import build
    ids = {u.rsplit("/", 1)[-1]: u for u in urls}
    yt = build("youtube", "v3", credentials=youtube.credenciales(), cache_discovery=False)
    res, lista = {}, list(ids)
    for k in range(0, len(lista), 50):
        r = yt.videos().list(part="status,statistics", id=",".join(lista[k:k + 50])).execute()
        for v in r.get("items", []):
            if v["status"]["privacyStatus"] == "public":
                res[ids[v["id"]]] = int(v.get("statistics", {}).get("viewCount", 0))
    return res


def elegir(dias: int, hasta: dt.date) -> list[tuple[dict, dict]]:
    desde = hasta - dt.timedelta(days=dias - 1)
    historial = producir.leer_historial()
    candidatos = [e for e in historial
                  if e.get("youtube") and desde <= dt.date.fromisoformat(e["fecha"]) <= hasta]
    ok = estado([e["youtube"] for e in candidatos])
    elegidos = []
    for e in candidatos:
        if e["youtube"] not in ok:
            log(f"  (no está público, queda fuera) {e['titulo']}")
            continue
        g = guion_de(e["carpeta"])
        if g is None:
            log(f"  (sin guion guardado, queda fuera) {e['titulo']}")
            continue
        elegidos.append(({**e, "vistas": ok[e["youtube"]]}, g))
    return elegidos


still = producir.still


def dibujos(guiones: list[dict]) -> list[str]:
    """El primer dibujo de cada guion (para la carátula)."""
    return [i["svg"] for g in guiones for i in g.get("ilustraciones", [])[:1] if i.get("svg")]


def tiempo(seg: float) -> str:
    s = int(seg)
    return f"{s // 60}:{s % 60:02d}" if s < 3600 else f"{s // 3600}:{s % 3600 // 60:02d}:{s % 60:02d}"


NUMEROS = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez",
           "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte"]


def palabra(n: int) -> str:
    return NUMEROS[n] if n < len(NUMEROS) else str(n)


def primera_frase(texto: str) -> str:
    m = re.match(r"\s*([¡¿]?[^.!?]*[.!?]+)", texto)
    return m.group(1).strip() if m else texto.strip()


def guion_simple(texto: str) -> dict:
    return {"formato": "dato", "guion": texto, "sorpresa": [], "enfasis": [], "ilustraciones": []}


def ordenar_y_presentar(elegidos: list[tuple[dict, dict]]) -> tuple[list[tuple[dict, dict]], str, list[str]]:
    """Gancho: la intro adelanta el dato curioso más visto y lo deja para el final (así se quedan)."""
    n = len(elegidos)
    datos = [x for x in elegidos if x[1].get("formato") != "trivia"]
    if datos:
        estrella = max(datos, key=lambda x: x[0].get("vistas", 0))
        orden = [x for x in elegidos if x is not estrella] + [estrella]
        intro = (f"{primera_frase(estrella[1]['guion'])} ¿Cómo es posible? Te lo cuento al final. "
                 f"Pero antes, {palabra(n - 1)} datos que casi nadie conoce. ¿Cuántos ya sabías? ¡Empecemos!")
        prefijos = [f"Dato número {palabra(k)}." for k in range(1, n)] + ["Y ahora, lo que te prometí."]
    else:
        orden = elegidos
        intro = f"¡{palabra(n).capitalize()} preguntas que casi nadie acierta! ¿Cuántas vas a adivinar? ¡Empecemos!"
        prefijos = [f"Pregunta número {palabra(k)}." for k in range(1, n + 1)]
    return orden, intro, prefijos


DESPEDIDA = f"¿Cuál te sorprendió más? Cuéntamelo en los comentarios. {CIERRE_DATO}"
PAUSA = {"intro": 0.4, "dato": 0.7, "outro": 1.5}  # segundos después de la voz


def renderizar_largo(piezas: list[tuple[str, dict, str]], destino: Path, total: int, caratula: dict,
                     rotulos: dict | None = None) -> tuple[float, list[float]]:
    """Anima cada pieza (tipo, guion, prefijo) en la escena horizontal "Recopilacion" y la renderiza.

    Devuelve la duración total y dónde empieza cada "dato" (el primero en 0:00: capítulos de YouTube).
    También deja la miniatura. La usan la recopilación semanal y la trivia larga.
    """
    from producir import EPISODIOS
    ids, segmentos, inicios, t = [], [], [], 0.0
    try:
        for k, (tipo, g, pref) in enumerate(piezas):
            id_ = f"largo-{k:02d}"
            ids.append(id_)
            log(f"{tipo}: {g.get('titulo', g['guion'][:60])}")
            ep = producir.preparar_episodio(g, id_, prefijo=pref, sin_cierre=tipo == "dato", gancho=False)
            cuadros = math.ceil((ep["finVoz"] + PAUSA[tipo]) * producir.FPS)
            seg = {"tipo": tipo, "ep": ep, "cuadros": cuadros}
            if tipo == "dato":
                seg |= {"numero": len(inicios) + 1, "titulo": g["titulo"]}
                inicios.append(0.0 if not inicios else t)
            segmentos.append(seg)
            t += cuadros / producir.FPS

        log(f"Renderizando el video largo ({tiempo(t)})...")
        props = destino / "props.json"
        props.write_text(json.dumps({"total": total, "segmentos": segmentos,
                                     **({"rotulos": rotulos} if rotulos else {})}, ensure_ascii=False),
                         encoding="utf-8")
        producir.correr([NPX, "remotion", "render", "Recopilacion", str(destino / "video.mp4"),
                         f"--props={props}", "--log=error"])
        props.unlink()
        try:
            still("MiniaturaLarga", destino / "miniatura.jpg", {"total": total, **caratula})
        except RuntimeError as ex:
            log(f"No se pudo hacer la carátula: {str(ex)[:200]}")
    finally:
        for id_ in ids:
            shutil.rmtree(EPISODIOS / id_, ignore_errors=True)
    return t, inicios


def armar(elegidos: list[tuple[dict, dict]], destino: Path) -> dict:
    """Recopilación: intro con gancho, cada dato de la semana (sin su cierre) y despedida."""
    orden, intro, prefijos = ordenar_y_presentar(elegidos)
    n = len(orden)
    piezas = [("intro", guion_simple(intro), "")]
    piezas += [("dato", g, pref) for (_, g), pref in zip(orden, prefijos)]
    piezas.append(("outro", guion_simple(DESPEDIDA), ""))
    estrella = orden[-1][1]  # el dato que la intro promete para el final
    gancho = next((i["etiqueta"] for i in estrella.get("ilustraciones", []) if i.get("etiqueta")), "¡El último te sorprende!")
    caratula = {"linea1": "DATOS", "linea2": "CURIOSOS", "gancho": estrella.get("miniatura") or gancho,
                "svgs": dibujos([estrella] + [g for _, g in orden[:-1]])}
    t, inicios = renderizar_largo(piezas, destino, n, caratula)
    elegidos[:] = orden  # para que la lista de videos quede en el orden del video
    capitulos = [(c, g["titulo"], e["youtube"]) for c, (e, g) in zip(inicios, orden)]

    minutos = max(1, round(t / 60))
    titulo = f"{n} datos curiosos que te van a sorprender ({minutos} min) | {NOMBRE}"
    descripcion = (
        f"Los datos curiosos de esta semana, todos juntos en un solo video. ¿Cuál te sorprendió más? "
        f"¡Cuéntame en los comentarios!\n\n"
        + "\n".join(f"{tiempo(c)} {tit}" for c, tit, _ in capitulos)
        + "\n\nCada dato en su Short:\n"
        + "\n".join(f"▶ {tit}: {url}" for _, tit, url in capitulos)
        + f"\n\n{HASHTAGS_LARGO}"
    )
    tags = ["datos curiosos", "recopilación", "sabías que", "curiosidades"]
    for _, g in elegidos:
        tags += [x for x in g.get("tags", []) if x not in tags and "short" not in x.lower()]
    datos = {"titulo": titulo, "descripcion": descripcion, "tags": tags, "duracion": round(t),
             "videos": [e["carpeta"] for e, _ in elegidos]}
    (destino / "recopilacion.json").write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding="utf-8")
    (destino / "publicar.txt").write_text(
        f"TÍTULO\n{titulo}\n\nDESCRIPCIÓN\n{descripcion}\n\nETIQUETAS\n{', '.join(tags)}\n\n"
        f"MINIATURA\nminiatura.jpg\n", encoding="utf-8")
    return datos


def subir(destino: Path, datos: dict) -> str | None:
    import youtube
    if not youtube.hay_credenciales():
        log("Sin credenciales de YouTube: el video queda solo en la carpeta.")
        return None
    log("Subiendo a YouTube (privado)...")
    url = youtube.subir_video(destino / "video.mp4", datos["titulo"], datos["descripcion"], datos["tags"])
    (destino / "youtube.txt").write_text(url + "\n", encoding="utf-8")
    log(f"Subido: {url}")
    youtube.poner_miniatura(url, destino / "miniatura.jpg", log=log)
    return url


def main() -> int:
    ap = argparse.ArgumentParser(description="Recopilación semanal de Shorts en un video largo")
    ap.add_argument("--dias", type=int, default=7)
    ap.add_argument("--no-subir", action="store_true")
    args = ap.parse_args()
    producir.cargar_env()

    hoy = dt.date.today()
    log(f"Recopilación: videos públicos de los últimos {args.dias} días")
    elegidos = elegir(args.dias, hoy)
    if len(elegidos) < MINIMO:
        log(f"Hay {len(elegidos)} videos públicos con guion; se necesitan al menos {MINIMO}. No se hace esta semana.")
        return 0

    destino = SALIDA / f"recopilacion_{hoy}"
    destino.mkdir(parents=True, exist_ok=True)
    datos = armar(elegidos, destino)
    log(f"Listo: {destino / 'video.mp4'} ({tiempo(datos['duracion'])})")

    url = None if args.no_subir else subir(destino, datos)
    registro = json.loads(REGISTRO_RECOP.read_text(encoding="utf-8")) if REGISTRO_RECOP.exists() else []
    registro.append({"fecha": f"{hoy}", "titulo": datos["titulo"], "videos": datos["videos"],
                     **({"youtube": url} if url else {})})
    if url:  # solo se registra lo que de verdad se subió
        REGISTRO_RECOP.write_text(json.dumps(registro, ensure_ascii=False, indent=1), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""Produce un Short del canal de punta a punta.

  python producir.py                 → elige tema, escribe, verifica, genera voz y video
  python producir.py --tema "abejas" → sobre un tema dado
  python producir.py --cantidad 3    → varios seguidos
  python producir.py --formato trivia → solo trivia (dato | que_pasaria | trivia; por defecto que_pasaria)
  python producir.py --ejemplo       → rehace el episodio de ejemplo (pulpo), sin IA
  python producir.py --rehacer CARPETA → rehace ese video con su guion.json, sin IA
  python producir.py --estilo 2d     → dato curioso con el dibujo plano de antes (por defecto: 3d)

Los datos curiosos salen en 3D (Claude elige las escenas, ver tomas3d.py); si algo del 3D falla,
el video se hace igual en 2D. La trivia sigue en 2D.

Cada video queda en ../salida/<fecha>_<tema>/ con video.mp4, publicar.txt y guion.json.
"""
import argparse
import array
import datetime as dt
import json
import math
import os
import re
import shutil
import subprocess
import sys
import traceback
import unicodedata
import wave
from pathlib import Path

AQUI = Path(__file__).resolve().parent
BASE = AQUI.parent
VIDEO = BASE / "video"
SALIDA = BASE / "salida"
EPISODIOS = VIDEO / "public" / "episodios"
HISTORIAL = BASE / "historial.json"  # va en el repo: así la IA no repite temas
GUIONES = BASE / "guiones"  # va en el repo: la recopilación semanal rehace los videos con ellos
REGISTRO = SALIDA / "registro.log"
FPS = 30
NPX = "npx.cmd" if os.name == "nt" else "npx"

sys.path.insert(0, str(VIDEO / "scripts"))
from voz import generar_voz  # noqa: E402
from boca import calcular_boca  # noqa: E402
import episodio as ep_mod  # noqa: E402
import youtube  # noqa: E402


def log(msg: str) -> None:
    linea = f"[{dt.datetime.now():%Y-%m-%d %H:%M:%S}] {msg}"
    print(linea, flush=True)
    SALIDA.mkdir(parents=True, exist_ok=True)
    with open(REGISTRO, "a", encoding="utf-8") as f:
        f.write(linea + "\n")


def cargar_env() -> None:
    """Lee automatizacion/.env (ANTHROPIC_API_KEY=...) si existe, sin pisar el entorno."""
    env = AQUI / ".env"
    if env.exists():
        for linea in env.read_text(encoding="utf-8").splitlines():
            if "=" in linea and not linea.lstrip().startswith("#"):
                k, v = linea.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


def slug(s: str) -> str:
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:40] or "video"


def correr(cmd: list[str]) -> None:
    r = subprocess.run(cmd, cwd=VIDEO, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        raise RuntimeError(f"Falló: {' '.join(cmd[:3])}...\n{(r.stderr or r.stdout)[-2000:]}")


def voz_y_boca(texto: str, carpeta: Path) -> tuple[list[dict], list[float]]:
    mp3, wav = carpeta / "voz.mp3", carpeta / "voz.wav"
    palabras = generar_voz(texto, str(mp3))
    correr([NPX, "remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3), "-ac", "1", "-ar", "16000", str(wav)])
    boca = calcular_boca(str(wav), FPS)
    wav.unlink()
    return palabras, boca


PAUSA_TRIVIA = 3.4  # segundos de cuenta regresiva entre la pregunta y la respuesta
TICS = (0.4, 1.4, 2.4)  # "3", "2", "1" dentro de la pausa
RATE = 24000


def _a_wav(mp3: Path, wav: Path) -> array.array:
    correr([NPX, "remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3),
            "-ac", "1", "-ar", str(RATE), str(wav)])
    with wave.open(str(wav), "rb") as w:
        return array.array("h", w.readframes(w.getnframes()))


def _escribir_wav(ruta: Path, muestras: array.array) -> None:
    with wave.open(str(ruta), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(muestras.tobytes())


def _tic(agudo: bool = False) -> array.array:
    """Un 'tic' corto de reloj, hecho a mano (sin archivos de sonido)."""
    n, f = int(RATE * 0.07), (1400 if agudo else 1000)
    return array.array("h", (int(9000 * math.exp(-i / (RATE * 0.015)) * math.sin(2 * math.pi * f * i / RATE))
                             for i in range(n)))


def voz_trivia(antes: str, despues: str, carpeta: Path):
    """Voz de la pregunta + pausa con tics + voz de la respuesta, en un solo voz.wav.

    Devuelve (palabras de antes, palabras de después ya desplazadas, boca, ventana de la cuenta).
    """
    pal_a = generar_voz(antes, str(carpeta / "a.mp3"))
    pal_d = generar_voz(despues, str(carpeta / "d.mp3"))
    ma = _a_wav(carpeta / "a.mp3", carpeta / "a.wav")
    md = _a_wav(carpeta / "d.mp3", carpeta / "d.wav")
    # la cuenta parte cuando termina la última palabra (el MP3 trae un poco de silencio al final)
    inicio_pausa = pal_a[-1]["fin"] + 0.25
    ma = ma[:int(inicio_pausa * RATE)]
    ma.extend([0] * (int(inicio_pausa * RATE) - len(ma)))
    pausa = array.array("h", [0] * int(PAUSA_TRIVIA * RATE))

    # la boca se calcula sin los tics, para que el personaje no "hable" con el reloj
    _escribir_wav(carpeta / "sin_tics.wav", ma + pausa + md)
    boca = calcular_boca(str(carpeta / "sin_tics.wav"), FPS)
    for n, s in enumerate(TICS):
        tic, k = _tic(agudo=n == len(TICS) - 1), int(s * RATE)
        pausa[k:k + len(tic)] = tic
    _escribir_wav(carpeta / "voz.wav", ma + pausa + md)

    desfase = inicio_pausa + PAUSA_TRIVIA
    pal_d = [{**w, "inicio": w["inicio"] + desfase, "fin": w["fin"] + desfase} for w in pal_d]
    for f in ("a.mp3", "d.mp3", "a.wav", "d.wav", "sin_tics.wav"):
        (carpeta / f).unlink()
    return pal_a, pal_d, boca, {"desde": inicio_pausa, "hasta": desfase}


# canal.json → "estilo_video": "2d" (el dibujo plano), "3d" (escenas 3D hechas por código) o "mixto" (fondos
# realistas con IA y el personaje 3D encima; necesita GEMINI_API_KEY). Si algo falla, baja al siguiente: mixto → 3d → 2d.
from canal import CANAL, FORMATO  # ../canal.json
_ESTILO_CANAL = CANAL.get("estilo_video", "2d")
FONDOS = (os.environ.get("FONDOS") or ("si" if _ESTILO_CANAL == "mixto" else "no")) != "no"
ESTILO = os.environ.get("ESTILO_DATO") or ("2d" if _ESTILO_CANAL == "2d" else "3d")  # lo cambia --estilo

# Música y efectos de sonido (opcionales): los archivos que dejes en sonidos/musica y sonidos/efectos.
# Si las carpetas están vacías, el video sale igual que antes (solo la voz). Ver sonidos/LEEME.md.
SONIDOS = BASE / "sonidos"
FORMATOS_AUDIO = (".mp3", ".wav", ".m4a", ".ogg")
TIPOS_EFECTO = ("whoosh", "pop", "ding", "boing")


def _audios(carpeta: Path) -> list[Path]:
    if not carpeta.is_dir():
        return []
    return sorted(f for f in carpeta.iterdir() if f.is_file() and f.suffix.lower() in FORMATOS_AUDIO)


def agregar_sonidos(datos: dict, id_: str) -> None:
    """Elige una pista de música (distinta cada día) y los efectos disponibles, y los deja junto al episodio."""
    carpeta_ep = EPISODIOS / id_
    pistas = _audios(SONIDOS / "musica")
    if pistas:
        pista = pistas[sum(map(ord, id_)) % len(pistas)]  # cambia con cada video, sin azar
        shutil.copy(pista, carpeta_ep / f"musica{pista.suffix.lower()}")
        datos["musica"] = f"episodios/{id_}/musica{pista.suffix.lower()}"
    efectos: dict[str, list[str]] = {}
    for f in _audios(SONIDOS / "efectos"):
        tipo = next((t for t in TIPOS_EFECTO if f.stem.lower().startswith(t)), None)
        if tipo:
            nombre = f"efecto_{tipo}_{len(efectos.get(tipo, []))}{f.suffix.lower()}"
            shutil.copy(f, carpeta_ep / nombre)
            efectos.setdefault(tipo, []).append(f"episodios/{id_}/{nombre}")
    if efectos:
        datos["efectos"] = efectos
    if pistas or efectos:
        log(f"Sonidos: {'música ' + pista.name if pistas else 'sin música'}, "
            f"efectos {', '.join(f'{k} ({len(v)})' for k, v in efectos.items()) or 'ninguno'}")


def renderizar(props: Path, salida_mp4: Path, composicion: str = "Short") -> None:
    log(f"Renderizando video ({composicion})...")
    extra = []
    if composicion == "Short3D":  # con tarjeta de video en Windows; por software (CPU) en GitHub
        extra = [gl_3d()]
    correr([NPX, "remotion", "render", composicion, str(salida_mp4), f"--props={props}", "--log=error", *extra])


def video_3d(g: dict, id_: str, destino: Path) -> bool:
    """Arma las tomas 3D (las escribe Claude la primera vez y quedan en el guion) y renderiza.
    Devuelve False si algo falla, para hacer el video en 2D."""
    from tomas3d import ajustar_animales, con_tiempos, escribir_tomas, textos_frases, tramos_frases
    import fondos
    props = EPISODIOS / id_ / "episodio.json"
    try:
        datos = json.loads(props.read_text(encoding="utf-8"))
        if not g.get("tomas3d"):
            frases = textos_frases(datos["palabras"])
            if g.get("formato") == "trivia":
                # pregunta, opciones, cuenta y "¡Es la B…!": el personaje pensando a la derecha (las tarjetas
                # van a la izquierda). Claude arma las tomas solo para la explicación y el cierre.
                revela = datos["trivia"]["revela"]
                k = sum(1 for a, _ in tramos_frases(datos["palabras"]) if a < revela - 0.05) + 1
                k = min(k, len(frases) - 1)
                g["tomas3d"] = [{"n": k, "escena": "pueblo", "accion": "piensa"}] + escribir_tomas(g, frases[k:], log)
            elif FONDOS and fondos.disponible():
                # estilo mixto (desde 2026-12-14): 1 a 3 fondos realistas por frase con el personaje 3D encima
                g["tomas3d"] = fondos.escribir_tomas_fotos(g, frases, log)
            else:
                g["tomas3d"] = escribir_tomas(g, frases, log)
        if any(t.get("escena") == "foto" and not all((destino / "fotos" / f).exists()
                                                     for f in (t.get("fotos") or [t.get("foto") or "-"]))
               for t in g["tomas3d"]):
            g["tomas3d"] = fondos.generar_fondos(g["tomas3d"], destino / "fotos", log)
        # nada de animales que el guion no nombra; el animal del tema donde cabe
        g["tomas3d"] = ajustar_animales(g["tomas3d"], g.get("tema", ""), g.get("guion", ""))
        datos["tomas"] = con_tiempos(g["tomas3d"], datos)
        # escena "foto": la imagen está en destino/fotos/ y Remotion la lee desde public/episodios/<id>/
        for t in datos["tomas"]:
            if t.get("foto"):
                fotos = t.get("fotos") or [t["foto"]]
                for f in fotos:
                    shutil.copy(destino / "fotos" / f, EPISODIOS / id_ / f)
                t["fotos"] = [f"episodios/{id_}/{f}" for f in fotos]
                t["foto"] = t["fotos"][0]
        # titular de los primeros segundos: lo mismo que dice la voz (los guiones antiguos no lo traen: la
        # carátula). En la trivia, la pregunta en corto bajo el cartel TRIVIA (antes solo se oía)
        datos["gancho"] = (g.get("titular") or g.get("miniatura") or "").strip()
        try:
            agregar_sonidos(datos, id_)
        except Exception as e:  # noqa: BLE001 — sin música antes que sin video
            log(f"No se pudieron agregar los sonidos ({type(e).__name__}: {e}). Sale solo con la voz.")
            datos.pop("musica", None)
            datos.pop("efectos", None)
        props.write_text(json.dumps(datos, ensure_ascii=False), encoding="utf-8")
        renderizar(props, destino / "video.mp4", "Short3D")
        g["estilo"] = "3d"
        return True
    except Exception as e:  # noqa: BLE001 — cualquier falla del 3D: se hace en 2D
        log(f"El 3D falló ({type(e).__name__}: {str(e)[:300]}). Se hace en 2D.")
        with open(REGISTRO, "a", encoding="utf-8") as f:
            traceback.print_exc(file=f)
        g.pop("tomas3d", None)
        return False


def leer_historial() -> list[dict]:
    return json.loads(HISTORIAL.read_text(encoding="utf-8")) if HISTORIAL.exists() else []


def siguiente_formato(historial: list[dict]) -> str:
    """Qué formato toca hoy. "¿Qué pasaría si...?" es el que más rinde en Shorts en español (medición de
    diciembre de 2026: mediana de 860 mil vistas; 30 de los 50 más vistos eran de canales chicos).

    canal.json → "formato": "que_pasaria" (lo recomendado), "dato", "trivia" o "alternar" (dato y trivia por turnos,
    como la primera versión de la plantilla)."""
    if FORMATO in ("que_pasaria", "dato", "trivia"):
        return FORMATO
    ultimo = historial[-1].get("formato", "dato") if historial else "dato"
    return "dato" if ultimo == "trivia" else "trivia"


def gl_3d() -> str:
    """Con tarjeta de video en Windows; por software (CPU) en GitHub. GL_3D lo fuerza."""
    return f"--gl={os.environ.get('GL_3D') or ('angle' if os.name == 'nt' else 'swangle')}"


def still(composicion: str, salida: Path, props: dict, tres_d: bool = False) -> None:
    """Imagen fija de Remotion (JPG si la salida termina en .jpg: YouTube acepta hasta 2 MB)."""
    props_json = salida.with_suffix(".props.json")
    props_json.write_text(json.dumps(props, ensure_ascii=False), encoding="utf-8")
    extra = ["--image-format=jpeg", "--jpeg-quality=88"] if salida.suffix.lower() in (".jpg", ".jpeg") else []
    if tres_d:
        extra.append(gl_3d())
    try:
        correr([NPX, "remotion", "still", composicion, str(salida), f"--props={props_json}", "--log=error", *extra])
    finally:
        props_json.unlink(missing_ok=True)


def caratula_short(g: dict, destino: Path) -> None:
    """Carátula del Short: el primer dibujo, el texto corto de "miniatura" y el personaje sorprendido."""
    ilus = [i for i in g.get("ilustraciones", []) if i.get("svg")]
    if g.get("formato") == "trivia":
        # el reto y las 3 opciones, nunca la respuesta (los dibujos de la trivia la muestran: no van)
        texto = g.get("miniatura") or "¿CUÁL ES?"
        try:
            still("MiniaturaTrivia3D", destino / "miniatura.jpg", {"texto": texto, "opciones": g["opciones"]}, tres_d=True)
            return
        except RuntimeError as ex:
            log(f"No se pudo hacer la carátula 3D de la trivia, va la 2D: {str(ex)[:200]}")
        ilus = []
    texto = g.get("miniatura") or (ilus[0]["etiqueta"] if ilus else g["titulo"])
    etiqueta = None
    if g.get("formato") == "que_pasaria" and g.get("titular"):
        # el escenario dicho claro ("¿TAMAÑO HORMIGA?"), no un acertijo ("UNA GOTA TE ATRAPA"): en la
        # cuadrícula del canal y en TikTok la carátula tiene que decir de qué trata el video
        texto, etiqueta = g["titular"], CANAL.get("etiqueta_que_pasaria", "¿QUÉ PASARÍA SI...?")
    if g.get("estilo") == "3d" and g.get("tomas3d"):  # la primera escena del video, congelada
        primera = {k: v for k, v in g["tomas3d"][0].items() if k != "n"} | {"desde": 0, "hasta": 4}
        props: dict = {"texto": texto, "toma": primera}
        if etiqueta:
            props["etiqueta"] = etiqueta
        temporal = None
        if primera.get("escena") == "foto" and primera.get("foto"):
            # el fondo realista: public/episodios ya se borró tras el render, se vuelve a copiar solo esa foto
            origen = destino / "fotos" / Path(primera["foto"]).name
            if origen.exists():
                temporal = EPISODIOS / f"caratula_{destino.name}"
                temporal.mkdir(parents=True, exist_ok=True)
                shutil.copy(origen, temporal / origen.name)
                props["foto"] = f"episodios/{temporal.name}/{origen.name}"
        try:
            still("Miniatura3D", destino / "miniatura.jpg", props, tres_d=True)
            return
        except RuntimeError as ex:
            log(f"No se pudo hacer la carátula 3D, va la 2D: {str(ex)[:200]}")
        finally:
            if temporal:
                shutil.rmtree(temporal, ignore_errors=True)
    try:
        still("MiniaturaShort", destino / "miniatura.jpg",
              {"texto": texto, "svg": ilus[0]["svg"] if ilus else None, "trivia": g.get("formato") == "trivia"})
    except RuntimeError as ex:  # sin carátula, YouTube elige un cuadro del video
        log(f"No se pudo hacer la carátula: {str(ex)[:200]}")


def ultimas_respuestas(historial: list[dict], n: int = 2) -> list[int]:
    """Posiciones (0=A, 1=B, 2=C) de las respuestas de las últimas n trivias, para no repetir letra."""
    res = []
    for h in reversed(historial):
        if h.get("formato") != "trivia":
            continue
        letra = h.get("respuesta")
        if letra is None:  # entradas antiguas: la letra está en su guion
            guion = SALIDA / h.get("carpeta", "") / "guion.json"
            if guion.exists():
                c = json.loads(guion.read_text(encoding="utf-8")).get("correcta")
                letra = "ABC"[c] if c in (0, 1, 2) else None
        if letra in ("A", "B", "C"):
            res.append("ABC".index(letra))
        if len(res) >= n:
            break
    return res


def producir_uno(tema: str | None, formato: str = "alternar") -> Path:
    from ia import escribir_guion  # importa anthropic solo cuando hace falta

    historial = leer_historial()
    if formato == "alternar":
        formato = siguiente_formato(historial)
    log("Formato: " + {"trivia": "trivia", "que_pasaria": "¿qué pasaría si...?"}.get(formato, "dato curioso"))
    largas = BASE / "trivias-largas.json"  # preguntas de los videos largos de trivia: tampoco se repiten
    usados = [h["tema"] for h in historial] + (
        [q for r in json.loads(largas.read_text(encoding="utf-8")) for q in r["preguntas"]] if largas.exists() else [])
    g = escribir_guion(usados, tema, log=log, formato=formato,
                       evitar_respuestas=ultimas_respuestas(historial) if formato == "trivia" else None)
    log(f"Guion aprobado: {g['titulo']}")

    id_ = f"{dt.datetime.now():%Y-%m-%d_%H%M}_{slug(g['tema'])}"
    destino = SALIDA / id_
    destino.mkdir(parents=True, exist_ok=True)
    hacer_video(g, id_, destino)
    caratula_short(g, destino)

    (destino / "guion.json").write_text(json.dumps(g, ensure_ascii=False, indent=1), encoding="utf-8")
    GUIONES.mkdir(exist_ok=True)
    (GUIONES / f"{id_}.json").write_text(json.dumps(g, ensure_ascii=False, indent=1), encoding="utf-8")
    (destino / "publicar.txt").write_text(
        f"TÍTULO\n{g['titulo']}\n\n"
        f"DESCRIPCIÓN\n{youtube.descripcion_completa(g)}\n\n"
        f"ETIQUETAS (pegar en 'Etiquetas')\n{', '.join(g['tags'])}\n\n"
        f"GUION\n{g['guion']}\n"
        + (f"\nRESPUESTA (no la pongas en el título)\n{'ABC'[g['correcta']]}: {g['opciones'][g['correcta']]}\n"
           if formato == "trivia" else ""),
        encoding="utf-8",
    )
    entrada = {"fecha": f"{dt.date.today()}", "formato": formato, "tema": g["tema"], "titulo": g["titulo"],
               "carpeta": id_}
    if formato == "trivia":
        entrada["respuesta"] = "ABC"[g["correcta"]]  # la próxima trivia no repite esta letra
    historial.append(entrada)
    HISTORIAL.write_text(json.dumps(historial, ensure_ascii=False, indent=1), encoding="utf-8")
    log(f"Listo: {destino}")

    if youtube.hay_credenciales():  # si falla, el video igual queda en la carpeta
        entrada["youtube"] = youtube.subir_carpeta(destino, log=log)
        if entrada["youtube"] and youtube.ultimo_programado:  # así otra tanda no lo pisa a la misma hora
            entrada["publica"] = youtube.ultimo_programado.isoformat(timespec="minutes")
        HISTORIAL.write_text(json.dumps(historial, ensure_ascii=False, indent=1), encoding="utf-8")
    return destino


def preparar_episodio(g: dict, id_: str, prefijo: str = "", sin_cierre: bool = False,
                      gancho: bool = True) -> dict:
    """Voz + boca + datos del episodio en public/episodios/<id_>/ (la carpeta queda: bórrala al terminar).

    prefijo: texto que se dice antes del guion; sin_cierre: quita el "¡Sígueme...!" del final
    (los dos los usa la recopilación semanal).
    """
    from ia import CIERRE, CIERRE_TRIVIA
    def quitar(texto: str, cierre: str) -> str:
        """Saca el cierre (y versiones antiguas: cualquier frase final con "sígueme" o "comentarios")."""
        if not sin_cierre:
            return texto
        texto = texto.strip()
        if texto.endswith(cierre):
            return texto[: -len(cierre)].rstrip()
        frases = re.findall(r"[^.!?¡¿]*[¡¿]?[^.!?]*[.!?]+", texto)
        while frases and re.search(r"s[ií]gueme|comentarios|acertaste", frases[-1], re.I):
            frases.pop()
        return "".join(frases).strip() or texto
    carpeta_ep = EPISODIOS / id_
    carpeta_ep.mkdir(parents=True, exist_ok=True)
    log("Generando voz...")
    if g.get("formato") == "trivia":
        from ia import partes_trivia
        antes, despues = partes_trivia(g)
        antes, despues = f"{prefijo} {antes}".strip(), quitar(despues, CIERRE_TRIVIA)
        pal_a, pal_d, boca, cuenta = voz_trivia(antes, despues, carpeta_ep)
        datos = ep_mod.construir_trivia(g, antes, despues, pal_a, pal_d, boca,
                                        f"episodios/{id_}/voz.wav", cuenta, TICS)
    else:
        texto = f"{prefijo} {quitar(g['guion'], CIERRE)}".strip()
        palabras, boca = voz_y_boca(texto, carpeta_ep)
        datos = ep_mod.construir({**g, "guion": texto}, palabras, boca, f"episodios/{id_}/voz.mp3",
                                 gancho=gancho and not prefijo)
    props = carpeta_ep / "episodio.json"
    props.write_text(json.dumps(datos, ensure_ascii=False), encoding="utf-8")
    log(f"Voz de {datos['finVoz']:.1f}s, {len(datos['ilustraciones'])} ilustraciones")
    return datos


def hacer_video(g: dict, id_: str, destino: Path, estilo: str | None = None) -> None:
    """Voz + boca + datos del episodio + render a destino/video.mp4.

    estilo: "3d" o "2d". Si no se dice: el que ya tenga el guion, o ESTILO.
    """
    estilo = estilo or g.get("estilo") or ESTILO
    try:
        preparar_episodio(g, id_)
        if estilo == "3d" and video_3d(g, id_, destino):
            return
        g["estilo"] = "2d"
        renderizar(EPISODIOS / id_ / "episodio.json", destino / "video.mp4")
    finally:
        shutil.rmtree(EPISODIOS / id_, ignore_errors=True)  # public/ liviano: Remotion lo copia en cada render


def rehacer(carpeta: str) -> None:
    """Vuelve a hacer el video de una carpeta de salida con su guion.json (sin usar la IA)."""
    destino = Path(carpeta)
    if not (destino / "guion.json").exists():
        destino = SALIDA / carpeta
    g = json.loads((destino / "guion.json").read_text(encoding="utf-8"))
    log(f"Rehaciendo: {g['titulo']}")
    hacer_video(g, destino.name, destino)
    (destino / "guion.json").write_text(json.dumps(g, ensure_ascii=False, indent=1), encoding="utf-8")
    log(f"Listo: {destino}")


def rehacer_ejemplo() -> None:
    carpeta = EPISODIOS / "ejemplo"
    pal = json.loads((carpeta / "palabras.json").read_text(encoding="utf-8"))
    boca = json.loads((carpeta / "boca.json").read_text(encoding="utf-8"))
    datos = ep_mod.ejemplo_pulpo(pal["palabras"], boca, pal["texto"])
    (carpeta / "episodio.json").write_text(json.dumps(datos, ensure_ascii=False), encoding="utf-8")
    log(f"Ejemplo listo: {len(datos['ilustraciones'])} ilustraciones, {datos['finVoz']:.1f}s")


def main() -> int:
    ap = argparse.ArgumentParser(description="Produce Shorts del canal")
    ap.add_argument("--tema", help="tema del video (si no, lo elige la IA)")
    ap.add_argument("--cantidad", type=int, default=int(CANAL.get("videos_por_dia", 1)),
                    help='cuántos videos (por defecto canal.json → "videos_por_dia")')
    ap.add_argument("--formato", choices=["alternar", "dato", "que_pasaria", "trivia"], default="alternar",
                    help="alternar = el formato de canal.json (lo normal); o forzar ¿qué pasaría si...?, dato curioso o trivia")
    ap.add_argument("--ejemplo", action="store_true", help="rehace el episodio de ejemplo del pulpo")
    ap.add_argument("--rehacer", metavar="CARPETA", help="rehace el video de una carpeta de salida, sin IA")
    ap.add_argument("--estilo", choices=["3d", "2d"], help="estilo de los datos curiosos (por defecto 3d)")
    args = ap.parse_args()
    global ESTILO
    if args.estilo:
        ESTILO = args.estilo

    if args.rehacer:
        cargar_env()  # el 3D puede pedir a Claude la lista de tomas
        rehacer(args.rehacer)
        return 0
    if args.ejemplo:
        rehacer_ejemplo()
        return 0

    cargar_env()
    if not (os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("ANTHROPIC_AUTH_TOKEN")
            or (Path.home() / ".config" / "anthropic").exists()):
        log("ERROR: falta la clave de Anthropic. Pégala en automatizacion/.env "
            "(ANTHROPIC_API_KEY=...) o inicia sesión con `ant auth login`.")
        return 2
    errores = 0
    for n in range(args.cantidad):
        try:
            producir_uno(args.tema, args.formato)
        except Exception as e:  # registra y sigue con el siguiente
            errores += 1
            nombre = type(e).__name__
            if nombre in ("AuthenticationError", "PermissionDeniedError"):
                log("ERROR: no hay credenciales válidas de Anthropic. "
                    "Pon tu clave en automatizacion/.env (ANTHROPIC_API_KEY=...).")
            else:
                log(f"ERROR ({nombre}): {e}")
                with open(REGISTRO, "a", encoding="utf-8") as f:
                    traceback.print_exc(file=f)
    if errores and errores < args.cantidad:
        # alguno sí salió: no se marca como fallido, para que el automático no repita los que ya están
        log(f"AVISO: {errores} de {args.cantidad} videos fallaron (ver {REGISTRO.name}).")
        return 0
    return 1 if errores else 0


if __name__ == "__main__":
    sys.exit(main())

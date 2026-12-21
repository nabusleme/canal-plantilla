"""Subida de videos a YouTube como privados, programados para hacerse públicos solos a una hora fija.

Hora de publicación (hora local del canal, canal.json → "zona_horaria"): variable HORA_PUBLICAR, por
defecto canal.json → "hora_publicar". Con "no" quedan
privados y tú los pasas a públicos en YouTube Studio. Mientras estén programados puedes cambiar la
hora o cancelarla en Studio.

  python youtube.py --autorizar            → una sola vez: inicia sesión con la cuenta del canal
  python youtube.py --subir CARPETA ...    → sube carpetas de ../salida (las ya subidas se saltan)
  python youtube.py --pendientes           → sube todo lo de ../salida que aún no se haya subido

Credenciales (en este orden):
  1. Variables de entorno YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN (GitHub Actions).
  2. automatizacion/token.json, creado por --autorizar (tu PC).
"""
import argparse
import datetime as dt
import json
import os
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
SALIDA = AQUI.parent / "salida"
CLIENT_SECRET = AQUI / "client_secret.json"
TOKEN = AQUI / "token.json"
# Subir videos, leer la lista y sus estadísticas, y administrar videos ya subidos (borrar o reprogramar;
# solo con --borrar / --programar, que piden confirmación). Un token autorizado antes sigue sirviendo para subir.
SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.force-ssl",
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/yt-analytics.readonly",
]

from canal import CATEGORIA, HASHTAGS, HASHTAGS_FORMATO, HORA_PUBLICAR as _HORA, NOMBRE, ZONA  # ../canal.json
# ¿Contenido dirigido a niños? Es una declaración legal que decides tú (ver la guía). Por defecto: no.
PARA_NINOS = os.environ.get("YT_PARA_NINOS", "no").lower() in ("si", "sí", "true", "1")
HORA_PUBLICAR = (os.environ.get("HORA_PUBLICAR") or _HORA).strip()  # "no" = quedan privados y los publicas tú
# Las 18:00 son del video automático. Los videos hechos a mano (Run workflow sin "automatico", o desde tu PC)
# no salen a esa hora: van a HORA_MANUAL, o a la hora que escribas si no es la del automático.
HORA_AUTOMATICO = _HORA if ":" in _HORA else "18:00"
HORA_MANUAL = os.environ.get("HORA_MANUAL", "12:00").strip()
MARGEN = dt.timedelta(minutes=30)  # si la hora de hoy está más cerca que esto, se pasa a mañana
SEPARACION = dt.timedelta(hours=3)  # mínimo entre dos videos que se hacen públicos
HISTORIAL = AQUI.parent / "historial.json"  # cada video guarda ahí cuándo se publica ("publica")
_programados: list[dt.datetime] = []
ultimo_programado: dt.datetime | None = None  # hora de publicación del último video subido


def es_automatico() -> bool:
    """El video del día: el horario de GitHub (schedule) o el reloj externo (Run workflow con automatico=si)."""
    evento = os.environ.get("GITHUB_EVENT_NAME", "")
    if evento == "schedule":
        return True
    if evento == "workflow_dispatch":
        try:
            datos = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8"))
            return str(datos.get("inputs", {}).get("automatico", "no")).lower() == "si"
        except (KeyError, OSError, ValueError):
            return False
    return False  # desde tu PC


def programados_en_historial() -> list[dt.datetime]:
    """Horas de publicación ya tomadas por videos de otras tandas (las guardadas en historial.json)."""
    try:
        historial = json.loads(HISTORIAL.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    horas = []
    for h in historial:
        try:
            horas.append(dt.datetime.fromisoformat(h["publica"]))
        except (KeyError, TypeError, ValueError):
            pass
    return horas


def hora_publicacion(ahora: dt.datetime | None = None, ocupadas: list[dt.datetime] | None = None,
                     automatico: bool | None = None) -> dt.datetime | None:
    """Próxima hora libre (hora local), con margen y a 3 h o más de cualquier otro video programado.

    El automático sale a las 18:00. Uno hecho a mano sale a HORA_MANUAL (o a la hora pedida) y nunca
    a menos de 3 h de las 18:00 de ese día, que quedan para el automático.
    """
    if HORA_PUBLICAR.lower() in ("", "no", "nunca", "privado"):
        return None
    from zoneinfo import ZoneInfo
    zona = ZoneInfo(ZONA)
    automatico = es_automatico() if automatico is None else automatico
    pedida = HORA_PUBLICAR if HORA_PUBLICAR.lower() != "auto" else HORA_AUTOMATICO
    if not automatico and pedida == HORA_AUTOMATICO:
        pedida = HORA_MANUAL
    h, m = (int(x) for x in pedida.split(":"))
    ha, ma = (int(x) for x in HORA_AUTOMATICO.split(":"))
    ahora = (ahora or dt.datetime.now(zona)).astimezone(zona)
    cuando = ahora.replace(hour=h, minute=m, second=0, microsecond=0)
    if cuando < ahora + MARGEN:
        cuando += dt.timedelta(days=1)
    ocupadas = (_programados + programados_en_historial()) if ocupadas is None else ocupadas

    def choca(c: dt.datetime) -> bool:
        if any(abs(c - o) < SEPARACION for o in ocupadas):
            return True
        if not automatico:  # las 18:00 de ese día (y del siguiente, si es de noche) son del automático
            reservada = c.replace(hour=ha, minute=ma, second=0, microsecond=0)
            return any(abs(c - (reservada + dt.timedelta(days=d))) < SEPARACION for d in (-1, 0, 1))
        return False

    for _ in range(40):  # unos 5 días como máximo, de 3 en 3 horas
        if not choca(cuando):
            break
        cuando += SEPARACION
    return cuando


def credenciales():
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials

    # Sin pedir permisos al renovar: así sigue funcionando un token autorizado antes de agregar
    # el permiso de estadísticas (solo tendrá los permisos con que se autorizó).
    cid, csec, rt = (os.environ.get(k) for k in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN"))
    if cid and csec and rt:
        creds = Credentials(None, refresh_token=rt, client_id=cid, client_secret=csec,
                            token_uri="https://oauth2.googleapis.com/token")
    elif TOKEN.exists():
        creds = Credentials.from_authorized_user_file(str(TOKEN))
    else:
        return None
    creds.refresh(Request())
    return creds


def hay_credenciales() -> bool:
    return bool(os.environ.get("YT_REFRESH_TOKEN") or TOKEN.exists())


def descripcion_completa(g: dict) -> str:
    extra = " #Trivia" if g.get("formato") == "trivia" else ""
    return f"{g['descripcion']}\n\n{HASHTAGS}{extra}"


# Hashtags en el título: uno del tema (de las etiquetas que eligió Claude), el del formato y #Shorts.
HASHTAG_FORMATO = HASHTAGS_FORMATO
_GENERICAS = {"que pasaria si", "que pasa si", "y si", "ciencia", "curiosidades", "curiosidad", "datos curiosos",
              "dato curioso", "shorts", "trivia", "aprender", "educacion", "sabias que"}


def _es_generica(texto: str) -> bool:
    return texto in _GENERICAS or texto == _sin_tildes(NOMBRE)


def _sin_tildes(s: str) -> str:
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")


def _hashtag(etiqueta: str) -> str | None:
    """'randy gardner' -> '#RandyGardner'. None si es genérica, muy larga o no sirve como hashtag."""
    palabras = "".join(c if c.isalnum() else " " for c in etiqueta).split()
    if not palabras or len(palabras) > 2 or _es_generica(_sin_tildes(" ".join(palabras))):
        return None
    h = "".join(p[:1].upper() + p[1:] for p in palabras)
    return f"#{h}" if 3 <= len(h) <= 18 and not h.isdigit() else None


def titulo_con_hashtags(g: dict, maximo: int = 100) -> str:
    """El título del guion con hashtags al final, sin pasar el límite de 100 caracteres de YouTube."""
    titulo = g["titulo"].strip()
    tema = next((h for t in g.get("tags", []) if (h := _hashtag(t))), None)
    formato = HASHTAG_FORMATO.get(g.get("formato", "") or "dato", "#DatosCuriosos")
    lista = [h for h in (tema, formato, "#Shorts") if h]
    lista = list(dict.fromkeys(lista))  # sin repetidos
    while lista and len(titulo) + len(" ".join(lista)) + 1 > maximo:
        lista.pop(0)  # si no cabe, sale primero el del tema, luego el del formato
    return f"{titulo} {' '.join(lista)}" if lista else titulo


def subir_video(video: Path, titulo: str, descripcion: str, tags: list[str],
                publicar: dt.datetime | None = None) -> str:
    """Sube como privado (programado para hacerse público en `publicar`, si viene) y devuelve el enlace."""
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload

    limpiar = lambda s: s.replace("<", "").replace(">", "")  # noqa: E731  (YouTube los rechaza)
    etiquetas, largo = [], 0
    from ia import etiquetas_publico_general
    for t in etiquetas_publico_general(tags):  # YouTube admite ~500 caracteres de etiquetas en total
        largo += len(t) + 3
        if largo > 450:
            break
        etiquetas.append(limpiar(t))

    yt = build("youtube", "v3", credentials=credenciales(), cache_discovery=False)
    cuerpo = {
        "snippet": {
            "title": limpiar(titulo)[:100],
            "description": limpiar(descripcion)[:4900],
            "tags": etiquetas,
            "categoryId": CATEGORIA,
            "defaultLanguage": "es",
            "defaultAudioLanguage": "es",
        },
        "status": {"privacyStatus": "private", "selfDeclaredMadeForKids": PARA_NINOS},
    }
    if publicar:  # YouTube exige "private" + publishAt (UTC) para programar
        cuerpo["status"]["publishAt"] = publicar.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    media = MediaFileUpload(str(video), mimetype="video/mp4", chunksize=-1, resumable=True)
    pedido = yt.videos().insert(part="snippet,status", body=cuerpo, media_body=media)
    respuesta = None
    while respuesta is None:
        _, respuesta = pedido.next_chunk()
    return f"https://youtu.be/{respuesta['id']}"


def poner_miniatura(url: str, imagen: Path, log=print) -> None:
    """Carátula propia. Exige un canal verificado con teléfono; si falla, YouTube usa una suya."""
    if not imagen.exists():
        return
    try:
        from googleapiclient.discovery import build
        from googleapiclient.http import MediaFileUpload
        yt = build("youtube", "v3", credentials=credenciales(), cache_discovery=False)
        tipo = "image/jpeg" if imagen.suffix.lower() in (".jpg", ".jpeg") else "image/png"
        yt.thumbnails().set(videoId=url.rsplit("/", 1)[-1],
                            media_body=MediaFileUpload(str(imagen), mimetype=tipo)).execute()
        log("Carátula puesta.")
    except Exception as ex:  # noqa: BLE001
        log(f"No se pudo poner la carátula (se puede subir a mano en Studio): {str(ex)[:200]}")


def subir_carpeta(carpeta: Path, log=print) -> str | None:
    """Sube el video de una carpeta de salida. Deja el enlace en youtube.txt para no subirlo dos veces."""
    marca = carpeta / "youtube.txt"
    if marca.exists():
        log(f"Ya estaba subido: {marca.read_text(encoding='utf-8').strip()}")
        return None
    g = json.loads((carpeta / "guion.json").read_text(encoding="utf-8"))
    try:
        publicar = hora_publicacion()
    except Exception as ex:  # noqa: BLE001  (hora mal escrita o sin zona horaria: queda privado)
        log(f"No se pudo calcular la hora de publicación ({ex}); queda privado.")
        publicar = None
    log(f"Subiendo a YouTube (privado): {titulo_con_hashtags(g)}")
    url = subir_video(carpeta / "video.mp4", titulo_con_hashtags(g), descripcion_completa(g), g["tags"], publicar)
    marca.write_text(url + "\n", encoding="utf-8")
    global ultimo_programado
    ultimo_programado = publicar
    if publicar:
        _programados.append(publicar)
        log(f"Subido: {url} — se hace público solo el {publicar:%d-%m a las %H:%M} (hora local)")
    else:
        log(f"Subido: {url} (privado: pásalo a público en YouTube Studio)")
    poner_miniatura(url, carpeta / "miniatura.jpg", log=log)
    return url


def autorizar() -> None:
    from google_auth_oauthlib.flow import InstalledAppFlow

    if not CLIENT_SECRET.exists():
        sys.exit(f"Falta {CLIENT_SECRET.name}: descárgalo de Google Cloud (ver la guía, paso 2).")
    flujo = InstalledAppFlow.from_client_secrets_file(str(CLIENT_SECRET), SCOPES)
    creds = flujo.run_local_server(port=0, prompt="consent", access_type="offline",
                                   success_message="Listo. Ya puedes cerrar esta pestaña y volver a la terminal.")
    TOKEN.write_text(creds.to_json(), encoding="utf-8")
    print(f"\nAutorizado. Guardado en {TOKEN.name} (no se sube a GitHub).\n")
    print("Para GitHub, crea estos 3 secretos (Settings > Secrets and variables > Actions):\n")
    print(f"  YT_CLIENT_ID      = {creds.client_id}")
    print(f"  YT_CLIENT_SECRET  = {creds.client_secret}")
    print(f"  YT_REFRESH_TOKEN  = {creds.refresh_token}\n")
    print("No compartas estos valores con nadie.")


def _id_video(url_o_id: str) -> str:
    return url_o_id.rstrip("/").split("/")[-1].split("v=")[-1].split("&")[0]


def borrar_video(url_o_id: str, log=print) -> None:
    """Borra un video del canal. No se puede deshacer."""
    from googleapiclient.discovery import build

    vid = _id_video(url_o_id)
    yt = build("youtube", "v3", credentials=credenciales(), cache_discovery=False)
    yt.videos().delete(id=vid).execute()
    log(f"Borrado: https://youtu.be/{vid}")


def programar_video(url_o_id: str, cuando: dt.datetime | None, log=print) -> None:
    """Deja un video privado que se hace público solo a esa hora (o público ya, si cuando es None)."""
    from googleapiclient.discovery import build

    vid = _id_video(url_o_id)
    yt = build("youtube", "v3", credentials=credenciales(), cache_discovery=False)
    actual = yt.videos().list(part="status", id=vid).execute()["items"][0]["status"]
    estado = {"privacyStatus": "public" if cuando is None else "private",
              "selfDeclaredMadeForKids": actual.get("selfDeclaredMadeForKids", PARA_NINOS)}
    if cuando is not None:
        estado["publishAt"] = cuando.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    yt.videos().update(part="status", body={"id": vid, "status": estado}).execute()
    log(f"https://youtu.be/{vid}: " + ("público ahora" if cuando is None else f"se publica el {cuando:%d-%m a las %H:%M}"))


def main() -> int:
    ap = argparse.ArgumentParser(description=f"Sube videos de {NOMBRE} a YouTube como privados")
    ap.add_argument("--autorizar", action="store_true")
    ap.add_argument("--subir", nargs="+", metavar="CARPETA")
    ap.add_argument("--pendientes", action="store_true")
    ap.add_argument("--borrar", metavar="VIDEO", help="borra un video (pide escribir BORRAR para confirmar)")
    ap.add_argument("--programar", nargs=2, metavar=("VIDEO", "CUANDO"),
                    help='CUANDO: "AAAA-MM-DD HH:MM" (hora local) o "ahora" para publicarlo ya')
    a = ap.parse_args()

    if a.autorizar:
        autorizar()
        return 0
    if not hay_credenciales():
        print("Primero corre: python youtube.py --autorizar")
        return 2
    if a.borrar:
        if input(f"Escribe BORRAR para borrar {a.borrar} (no se puede deshacer): ").strip() != "BORRAR":
            print("No se borró nada.")
            return 1
        borrar_video(a.borrar)
        return 0
    if a.programar:
        from zoneinfo import ZoneInfo
        vid, cuando = a.programar
        programar_video(vid, None if cuando == "ahora" else
                        dt.datetime.strptime(cuando, "%Y-%m-%d %H:%M").replace(tzinfo=ZoneInfo(ZONA)))
        return 0
    if a.pendientes:
        carpetas = sorted(p for p in SALIDA.iterdir() if (p / "video.mp4").exists() and not (p / "youtube.txt").exists())
    else:
        carpetas = [Path(c) if (Path(c) / "guion.json").exists() else SALIDA / c for c in (a.subir or [])]
    if not carpetas:
        print("No hay nada que subir.")
    for c in carpetas:
        subir_carpeta(c)
    return 0


if __name__ == "__main__":
    sys.exit(main())

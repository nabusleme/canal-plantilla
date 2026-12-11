"""Lee las estadísticas de los videos del canal (solo lectura) y arma un informe.

  python estadisticas.py            → todos los videos del canal
  python estadisticas.py --ultimos 10

Deja el informe en ../salida/estadisticas/<fecha>.md (y .json con los datos crudos).
Necesita haber autorizado con los permisos de lectura: python youtube.py --autorizar
"""
import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path

import youtube
from canal import NOMBRE

SALIDA = youtube.SALIDA / "estadisticas"
PUNTOS_RETENCION = (0.0, 0.05, 0.1, 0.2, 0.3, 0.5, 0.75, 0.9)


def _segundos(iso: str) -> int:
    """Duración ISO 8601 de YouTube (PT1M5S) a segundos."""
    m = re.fullmatch(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    if not m:
        return 0
    h, mi, s = (int(x or 0) for x in m.groups())
    return h * 3600 + mi * 60 + s


def videos_del_canal(yt, ultimos: int | None) -> list[dict]:
    canal = yt.channels().list(part="contentDetails", mine=True).execute()["items"][0]
    lista = canal["contentDetails"]["relatedPlaylists"]["uploads"]
    ids, token = [], None
    while True:
        r = yt.playlistItems().list(part="contentDetails", playlistId=lista, maxResults=50,
                                    pageToken=token).execute()
        ids += [i["contentDetails"]["videoId"] for i in r["items"]]
        token = r.get("nextPageToken")
        if not token or (ultimos and len(ids) >= ultimos):
            break
    ids = ids[:ultimos] if ultimos else ids
    videos = []
    for k in range(0, len(ids), 50):
        r = yt.videos().list(part="snippet,contentDetails,status,statistics", id=",".join(ids[k:k + 50])).execute()
        for v in r["items"]:
            videos.append({
                "id": v["id"],
                "titulo": v["snippet"]["title"],
                "publicado": v["snippet"]["publishedAt"][:10],
                "estado": v["status"]["privacyStatus"],
                "duracion": _segundos(v["contentDetails"]["duration"]),
                "vistas_totales": int(v["statistics"].get("viewCount", 0)),
            })
    return videos


def _consulta(an, **kw) -> dict:
    return an.reports().query(ids="channel==MINE", **kw).execute()


def metricas(an, video: dict, hasta: str) -> dict:
    base = dict(startDate=video["publicado"], endDate=hasta, filters=f"video=={video['id']}")
    datos = {}
    # "engagedViews" (vistas que no se deslizaron de inmediato) puede no estar disponible: se intenta aparte
    for nombres in ("views,averageViewDuration,averageViewPercentage,likes,comments,shares,subscribersGained",
                    "engagedViews"):
        try:
            r = _consulta(an, metrics=nombres, **base)
            if r.get("rows"):
                datos.update(zip([c["name"] for c in r["columnHeaders"]], r["rows"][0]))
        except Exception as e:  # noqa: BLE001  (métrica no disponible para este canal)
            datos.setdefault("errores", []).append(f"{nombres}: {str(e)[:120]}")
    try:
        r = _consulta(an, metrics="audienceWatchRatio,relativeRetentionPerformance",
                      dimensions="elapsedVideoTimeRatio", **base)
        datos["retencion"] = [{"momento": f[0], "quedan": f[1], "vs_similares": f[2]} for f in r.get("rows", [])]
    except Exception as e:  # noqa: BLE001
        datos["retencion"] = []
        datos.setdefault("errores", []).append(f"retención: {str(e)[:120]}")
    return datos


def _retencion_en(ret: list[dict], x: float):
    if not ret:
        return None
    return min(ret, key=lambda p: abs(p["momento"] - x))["quedan"]


def informe(videos: list[dict]) -> str:
    lineas = [f"# Estadísticas de {NOMBRE} — {dt.date.today()}", "",
              "Retención: porcentaje de quienes empezaron el video que sigue viéndolo en ese segundo "
              "(puede pasar de 100 % si lo repiten).", ""]
    cab = "| Video | Estado | Vistas | Vistas con interés | Vio en promedio | 1 s | 3 s | Mitad | Me gusta | Subs |"
    lineas += [cab, "|" + "---|" * (cab.count("|") - 1)]
    for v in videos:
        m, d = v["metricas"], v["duracion"] or 1
        ret = m.get("retencion", [])
        pct = lambda x: f"{x * 100:.0f} %" if x is not None else "–"  # noqa: E731
        vistas = int(m.get("views", v["vistas_totales"]))  # si Analytics aún no tiene datos, el contador público
        interes = m.get("engagedViews")
        interes_txt = f"{int(interes)} ({interes / vistas * 100:.0f} %)" if interes is not None and vistas else "–"
        lineas.append(
            f"| [{v['titulo'][:45]}](https://youtu.be/{v['id']}) | {v['estado']} | {vistas} | {interes_txt} | "
            f"{m.get('averageViewDuration', 0):.0f} s de {d} s ({m.get('averageViewPercentage', 0):.0f} %) | "
            f"{pct(_retencion_en(ret, 1 / d))} | {pct(_retencion_en(ret, 3 / d))} | {pct(_retencion_en(ret, 0.5))} | "
            f"{int(m.get('likes', 0))} | {int(m.get('subscribersGained', 0))} |"
        )
    lineas += ["", "Las cifras de YouTube Analytics tardan 1 a 2 días en aparecer; los videos de hoy salen en 0."]
    errores = sorted({e for v in videos for e in v["metricas"].get("errores", [])})
    if errores:
        lineas += ["", "Avisos de la API:", *[f"- {e}" for e in errores[:5]]]
    return "\n".join(lineas) + "\n"


def main() -> int:
    ap = argparse.ArgumentParser(description="Estadísticas de los videos (solo lectura)")
    ap.add_argument("--ultimos", type=int, help="solo los N videos más recientes")
    a = ap.parse_args()

    from googleapiclient.discovery import build

    creds = youtube.credenciales()
    if not creds:
        print("Primero corre: python youtube.py --autorizar")
        return 2
    faltan = [s for s in youtube.SCOPES if s not in (creds.granted_scopes or creds.scopes or [])]
    if any("readonly" in s for s in faltan):
        print("Falta el permiso de lectura de estadísticas. Corre de nuevo: python youtube.py --autorizar")
        return 2

    yt = build("youtube", "v3", credentials=creds, cache_discovery=False)
    an = build("youtubeAnalytics", "v2", credentials=creds, cache_discovery=False)
    hoy = f"{dt.date.today()}"
    videos = videos_del_canal(yt, a.ultimos)
    for v in videos:
        print(f"Leyendo: {v['titulo'][:60]}")
        v["metricas"] = metricas(an, v, hoy)

    SALIDA.mkdir(parents=True, exist_ok=True)
    (SALIDA / f"{hoy}.json").write_text(json.dumps(videos, ensure_ascii=False, indent=1), encoding="utf-8")
    texto = informe(videos)
    (SALIDA / f"{hoy}.md").write_text(texto, encoding="utf-8")
    print("\n" + texto)
    print(f"Guardado en {SALIDA / (hoy + '.md')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

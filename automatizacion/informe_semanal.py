"""Informe de los lunes: cómo le fue al canal en la semana y qué temas y duraciones retuvieron mejor.

    python informe_semanal.py

Lo corre solo GitHub cada lunes (.github/workflows/informe-semanal.yml) y lo deja en informes/<fecha>.md, dentro
del repo, para leerlo en GitHub. Solo lee estadísticas: no gasta IA ni cambia nada del canal.
Es el paso de las semanas 3 a 6 del plan de 90 días (2026-12-20): medir cada semana y repetir lo que funciona.
"""
from __future__ import annotations

import datetime as dt
import json
import sys
from pathlib import Path

import estadisticas
from canal import NOMBRE
import youtube

RAIZ = Path(__file__).resolve().parent.parent
INFORMES = RAIZ / "informes"
MINIMO_VISTAS = 300  # con menos vistas los porcentajes todavía no dicen nada

# Metas del plan de 90 días
META_INTERES = 65  # % de vistas con interés
META_VIDEO = 5_000  # vistas de un video (semanas 1-2)
META_VIRAL = 50_000  # vistas de un video (semanas 3-6)
META_PARTE2 = 10_000  # desde aquí el video merece una parte 2
META_SUBS = (500, 1_000)


def _pct(a: float | None, b: float | None) -> float | None:
    return a / b * 100 if a is not None and b else None


def _f(x: float | None, suf: str = " %") -> str:
    return f"{x:.0f}{suf}" if x is not None else "–"


def _miles(n: float | int | None) -> str:
    return f"{int(n):,}".replace(",", ".") if n is not None else "–"


def totales_canal(an, desde: dt.date, hasta: dt.date) -> dict:
    """Totales del canal entre dos fechas (incluidas). "engagedViews" se pide aparte: puede no estar disponible."""
    datos = {}
    for nombres in ("views,estimatedMinutesWatched,subscribersGained,subscribersLost,likes,comments,shares",
                    "engagedViews"):
        try:
            r = estadisticas._consulta(an, metrics=nombres, startDate=f"{desde}", endDate=f"{hasta}")
            if r.get("rows"):
                datos.update(zip([c["name"] for c in r["columnHeaders"]], r["rows"][0]))
        except Exception as e:  # noqa: BLE001
            datos.setdefault("errores", []).append(f"{nombres}: {str(e)[:120]}")
    return datos


def suscriptores(yt) -> int | None:
    try:
        c = yt.channels().list(part="statistics", mine=True).execute()["items"][0]
        return int(c["statistics"].get("subscriberCount", 0))
    except Exception:  # noqa: BLE001
        return None


def _fila(v: dict) -> dict:
    m = v["metricas"]
    vistas = int(m.get("views") or v["vistas_totales"])
    return {
        "titulo": v["titulo"], "id": v["id"], "publicado": v["publicado"], "duracion": v["duracion"],
        "vistas": vistas, "interes": _pct(m.get("engagedViews"), vistas),
        "visto": m.get("averageViewPercentage"), "subs": int(m.get("subscribersGained", 0)),
        "comentarios": int(m.get("comments", 0)),
        "mitad": estadisticas._retencion_en(m.get("retencion", []), 0.5),
    }


def _tramo(seg: int) -> str:
    return "menos de 40 s" if seg < 40 else "40 a 50 s" if seg <= 50 else "51 a 65 s" if seg <= 65 else "más de 65 s"


def _promedio(xs: list[float | None]) -> float | None:
    xs = [x for x in xs if x is not None]
    return sum(xs) / len(xs) if xs else None


def armar(semana: dict, anterior: dict, filas: list[dict], subs: int | None, hoy: dt.date) -> str:
    L = [f"# Informe semanal de {NOMBRE} — {hoy}", "",
         "Semana del " + f"{hoy - dt.timedelta(days=7)} al {hoy - dt.timedelta(days=1)}. "
         "Las cifras de YouTube tardan 1 a 2 días: los videos de los últimos días todavía suben.", ""]

    # 1. La semana contra la anterior
    def cambio(k):
        a, b = semana.get(k), anterior.get(k)
        if a is None:
            return "–", "–"
        d = (f"{round((a - b) / b * 100):+d} %".replace("+0 %", "igual") if b else
             "igual" if not a else "nuevo")
        return _miles(a), d
    L += ["## La semana", "", "| Indicador | Esta semana | Cambio vs. la anterior |", "|---|---|---|"]
    for k, nombre in (("views", "Vistas"), ("engagedViews", "Vistas con interés"),
                      ("estimatedMinutesWatched", "Minutos vistos"), ("subscribersGained", "Suscriptores nuevos"),
                      ("comments", "Comentarios"), ("shares", "Veces compartido")):
        a, d = cambio(k)
        L.append(f"| {nombre} | {a} | {d} |")
    L.append("")

    # 2. Metas del plan
    interes = _pct(semana.get("engagedViews"), semana.get("views"))
    mejor = max(filas, key=lambda f: f["vistas"], default=None)
    ok = lambda c: "cumplida" if c else "pendiente"  # noqa: E731
    L += ["## Metas del plan", "",
          "| Meta | Hoy | Estado |", "|---|---|---|",
          f"| Vistas con interés sobre {META_INTERES} % | {_f(interes)} en la semana | "
          f"{ok(interes is not None and interes >= META_INTERES)} |",
          f"| Un video sobre {_miles(META_VIDEO)} vistas | {_miles(mejor['vistas']) if mejor else '–'} (el mejor) | "
          f"{ok(bool(mejor) and mejor['vistas'] >= META_VIDEO)} |",
          f"| Tres videos sobre {_miles(META_VIRAL)} vistas | {sum(f['vistas'] >= META_VIRAL for f in filas)} | "
          f"{ok(sum(f['vistas'] >= META_VIRAL for f in filas) >= 3)} |",
          f"| {_miles(META_SUBS[0])} suscriptores (y luego {_miles(META_SUBS[1])}) | {_miles(subs)} | "
          f"{ok(subs is not None and subs >= META_SUBS[0])} |", ""]

    # 3. Los videos de las últimas dos semanas, del que más retuvo al que menos
    desde = f"{hoy - dt.timedelta(days=14)}"
    recientes = sorted((f for f in filas if f["publicado"] >= desde),
                       key=lambda f: (f["vistas"] >= MINIMO_VISTAS, f["interes"] or 0, f["visto"] or 0), reverse=True)
    L += ["## Videos de las últimas dos semanas", "",
          f"Primero los que tienen {MINIMO_VISTAS} vistas o más, ordenados por vistas con interés (los que la "
          "gente no deslizó). Vio en promedio puede pasar de 100 % si lo repiten. \"–\": YouTube aún no tiene "
          "el dato.", "",
          "| Video | Publicado | Duración | Vistas | Con interés | Vio en promedio | Llega a la mitad | Comentarios | Subs |",
          "|---|---|---|---|---|---|---|---|---|"]
    for f in recientes:
        L.append(f"| [{f['titulo'][:50]}](https://youtu.be/{f['id']}) | {f['publicado']} | {f['duracion']} s | "
                 f"{_miles(f['vistas'])} | {_f(f['interes'])} | {_f(f['visto'])} | "
                 f"{_f(f['mitad'] * 100 if f['mitad'] is not None else None)} | {f['comentarios']} | {f['subs']} |")
    if not recientes:
        L.append("| (sin videos en las últimas dos semanas) | | | | | | | | |")
    L.append("")

    # 4. Qué duración retiene mejor (todos los videos con suficientes vistas)
    medibles = [f for f in filas if f["vistas"] >= MINIMO_VISTAS and f["interes"] is not None]
    tramos: dict[str, list[dict]] = {}
    for f in medibles:
        tramos.setdefault(_tramo(f["duracion"]), []).append(f)
    L += ["## Qué duración retiene mejor", "",
          f"Todos los videos con {MINIMO_VISTAS} vistas o más.", "",
          "| Duración | Videos | Vistas promedio | Con interés | Vio en promedio |", "|---|---|---|---|---|"]
    for t in ("menos de 40 s", "40 a 50 s", "51 a 65 s", "más de 65 s"):
        g = tramos.get(t, [])
        if g:
            L.append(f"| {t} | {len(g)} | {_miles(sum(f['vistas'] for f in g) / len(g))} | "
                     f"{_f(_promedio([f['interes'] for f in g]))} | {_f(_promedio([f['visto'] for f in g]))} |")
    L.append("")

    # 5. Repetir y evitar
    orden = sorted(medibles, key=lambda f: (f["interes"] or 0), reverse=True)
    L += ["## Para repetir y para evitar", "", "Más retuvieron (temas a repetir o parecidos):"]
    L += [f"- [{f['titulo'][:70]}](https://youtu.be/{f['id']}): {_f(f['interes'])} con interés, "
          f"{_miles(f['vistas'])} vistas" for f in orden[:3]] or ["- (todavía no hay videos con suficientes vistas)"]
    L += ["", "Menos retuvieron (evitar temas así):"]
    L += [f"- [{f['titulo'][:70]}](https://youtu.be/{f['id']}): {_f(f['interes'])} con interés, "
          f"{_miles(f['vistas'])} vistas" for f in orden[-3:][::-1]] if len(orden) > 3 else ["- (pocos videos todavía)"]
    parte2 = [f for f in filas if f["vistas"] >= META_PARTE2]
    L += ["", f"Merecen una parte 2 (más de {_miles(META_PARTE2)} vistas):"]
    L += [f"- [{f['titulo'][:70]}](https://youtu.be/{f['id']}): {_miles(f['vistas'])} vistas" for f in parte2] \
        or ["- Ninguno todavía."]

    errores = sorted(set(semana.get("errores", []) + anterior.get("errores", [])))
    if errores:
        L += ["", "Avisos de la API:", *[f"- {e}" for e in errores[:5]]]
    return "\n".join(L) + "\n"


def main() -> int:
    from googleapiclient.discovery import build

    creds = youtube.credenciales()
    if not creds:
        print("Faltan las credenciales de YouTube (YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN o token.json).")
        return 2
    yt = build("youtube", "v3", credentials=creds, cache_discovery=False)
    an = build("youtubeAnalytics", "v2", credentials=creds, cache_discovery=False)
    hoy = dt.date.today()
    semana = totales_canal(an, hoy - dt.timedelta(days=7), hoy - dt.timedelta(days=1))
    anterior = totales_canal(an, hoy - dt.timedelta(days=14), hoy - dt.timedelta(days=8))
    if "views" not in semana:
        errores = semana.get("errores") or []
        if any("403" in e for e in errores):
            print("YouTube negó el permiso de estadísticas (error 403). La clave YT_REFRESH_TOKEN de GitHub es antigua: "
                  "se creó antes de agregar el permiso de Analytics. Reemplázala por el refresh_token de "
                  "automatizacion/token.json (que se autorizó con todos los permisos).")
        print("No se pudieron leer las estadísticas:", errores)
        return 2
    videos = [v for v in estadisticas.videos_del_canal(yt, None) if v["estado"] == "public"]
    for v in videos:
        v["metricas"] = estadisticas.metricas(an, v, f"{hoy}")
    texto = armar(semana, anterior, [_fila(v) for v in videos], suscriptores(yt), hoy)
    INFORMES.mkdir(exist_ok=True)
    (INFORMES / f"{hoy}.md").write_text(texto, encoding="utf-8")
    (INFORMES / "ultimo.md").write_text(texto, encoding="utf-8")
    print(texto)
    print(f"Guardado en {INFORMES / f'{hoy}.md'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

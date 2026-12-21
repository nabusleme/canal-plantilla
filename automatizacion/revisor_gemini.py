"""Revisor de videos con Gemini: mira y escucha un video y anota cada falla con su segundo exacto.

  python revisor_gemini.py <video.mp4> [más videos...]

Manda el video a Gemini a 10 cuadros por segundo y con sonido, y le pide el segundo de cada falla
(textos cortados, sonidos que llegan tarde, cosas que aparecen de golpe), una nota de 1 a 10 y qué
le impide el 10. Deja el informe al lado del video, en <video>.revision.md, y lo muestra en pantalla.

La clave va en automatizacion/.env como GEMINI_API_KEY=... (nunca en el código ni en git).
Modelo: variable GEMINI_MODELO (por defecto gemini-pro-latest). Cada revisión gasta saldo de Gemini.
"""
from __future__ import annotations

import json
import os
import sys
import time
from pathlib import Path

AQUI = Path(__file__).resolve().parent
MODELO = os.environ.get("GEMINI_MODELO", "gemini-pro-latest")
FPS = 10

ENCARGO = """Mira y escucha este video. Dime el segundo exacto de cada fallo: textos cortados, sonidos
que llegan tarde, cosas que aparecen de golpe. Ponle nota de 1 a 10 y dime qué le impide el 10.

Contexto: es un YouTube Short vertical en español, de un canal de MASCOTA con una
mascota llamada PERSONAJE: DESCRIPCION. La voz es sintética a propósito,
así que no cuentes como fallo que suene a voz de computador. Sí cuenta todo lo demás: textos o
subtítulos cortados, tapados o encimados, letras fuera de cuadro, la boca o los subtítulos
desfasados de la voz, sonidos que llegan tarde o temprano, cortes o saltos bruscos, objetos que
aparecen o desaparecen de golpe, cosas que atraviesan a otras, personajes fuera de cuadro, una
imagen que no calza con lo que dice la voz, y errores en los datos que se dicen.

Para cada fallo da el segundo exacto (con un decimal) en que empieza, qué tipo de fallo es, qué se ve
o se oye, y qué tan grave es. No inventes fallos: si un tramo está bien, no lo anotes."""
try:  # nombre y descripción del personaje desde canal.json
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from canal import DESCRIPCION_PERSONAJE, PARA_NINOS, PERSONAJE
    ENCARGO = (ENCARGO.replace("MASCOTA", "contenido para niños" if PARA_NINOS else "público general")
               .replace("PERSONAJE", PERSONAJE).replace("DESCRIPCION", DESCRIPCION_PERSONAJE))
except Exception:  # noqa: BLE001
    ENCARGO = ENCARGO.replace("MASCOTA", "Shorts").replace("PERSONAJE", "el personaje").replace(": DESCRIPCION", "")

ESQUEMA = {
    "type": "object",
    "properties": {
        "nota": {"type": "integer", "description": "De 1 a 10"},
        "que_impide_el_10": {"type": "string"},
        "fallos": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "segundo": {"type": "number"},
                    "tipo": {"type": "string", "enum": ["texto", "sonido", "aparicion_brusca", "sincronia",
                                                        "encuadre", "imagen_no_calza", "dato", "otro"]},
                    "descripcion": {"type": "string"},
                    "gravedad": {"type": "string", "enum": ["leve", "media", "grave"]},
                },
                "required": ["segundo", "tipo", "descripcion", "gravedad"],
            },
        },
    },
    "required": ["nota", "que_impide_el_10", "fallos"],
}


def cargar_clave() -> str:
    env = AQUI / ".env"
    if env.exists():
        for linea in env.read_text(encoding="utf-8").splitlines():
            if "=" in linea and not linea.lstrip().startswith("#"):
                k, v = linea.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))
    clave = os.environ.get("GEMINI_API_KEY", "")
    if not clave:
        sys.exit("Falta GEMINI_API_KEY en automatizacion/.env")
    return clave


def revisar(video: Path, client=None) -> dict:
    """Sube el video, pide la revisión y devuelve {nota, que_impide_el_10, fallos, tokens}."""
    from google import genai
    from google.genai import types

    client = client or genai.Client(api_key=cargar_clave())
    archivo = client.files.upload(file=str(video), config={"mime_type": "video/mp4"})
    try:
        while archivo.state and archivo.state.name == "PROCESSING":
            time.sleep(3)
            archivo = client.files.get(name=archivo.name)
        if archivo.state and archivo.state.name != "ACTIVE":
            raise RuntimeError(f"Gemini no pudo procesar el video ({archivo.state.name})")
        r = client.models.generate_content(
            model=MODELO,
            contents=[types.Content(role="user", parts=[
                types.Part(file_data=types.FileData(file_uri=archivo.uri, mime_type="video/mp4"),
                           video_metadata=types.VideoMetadata(fps=FPS)),
                types.Part(text=ENCARGO),
            ])],
            config=types.GenerateContentConfig(response_mime_type="application/json",
                                               response_json_schema=ESQUEMA, temperature=0.2),
        )
        datos = json.loads(r.text)
        datos["fallos"] = sorted(datos.get("fallos", []), key=lambda f: f.get("segundo", 0))
        u = r.usage_metadata
        datos["tokens"] = {"entrada": getattr(u, "prompt_token_count", None),
                           "salida": getattr(u, "candidates_token_count", None)}
        return datos
    finally:
        try:
            client.files.delete(name=archivo.name)  # no dejar el video guardado en Google
        except Exception:  # noqa: BLE001
            pass


def informe(video: Path, d: dict) -> str:
    lineas = [f"# Revisión de Gemini: {video.name}", "",
              f"**Nota: {d['nota']}/10** (modelo {MODELO}, {FPS} cuadros por segundo, con sonido)", "",
              f"**Qué le impide el 10:** {d['que_impide_el_10']}", ""]
    if d["fallos"]:
        lineas.append("| Segundo | Tipo | Gravedad | Qué pasa |")
        lineas.append("|---|---|---|---|")
        for f in d["fallos"]:
            desc = f["descripcion"].replace("|", "/").replace("\n", " ")
            lineas.append(f"| {f['segundo']:.1f} | {f['tipo']} | {f['gravedad']} | {desc} |")
    else:
        lineas.append("Sin fallos anotados.")
    t = d.get("tokens") or {}
    lineas += ["", f"_Tokens: {t.get('entrada')} de entrada, {t.get('salida')} de salida._"]
    return "\n".join(lineas) + "\n"


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 1
    peor = 10
    for ruta in sys.argv[1:]:
        video = Path(ruta)
        if not video.exists():
            print(f"No existe: {video}")
            return 1
        print(f"Revisando {video.name} con {MODELO}...", flush=True)
        try:
            d = revisar(video)
        except Exception as ex:  # noqa: BLE001
            msg = str(ex)
            if "402" in msg or "credits are depleted" in msg or "RESOURCE_EXHAUSTED" in msg:
                print("Gemini no tiene saldo: carga crédito en https://ai.studio/projects (Facturación) "
                      "y vuelve a intentar.")
            elif "API_KEY_INVALID" in msg or "401" in msg or "403" in msg:
                print("Gemini rechazó la clave: revisa GEMINI_API_KEY en automatizacion/.env.")
            else:
                print(f"Gemini falló: {msg[:300]}")
            return 3
        texto = informe(video, d)
        destino = video.with_suffix(".revision.md")
        destino.write_text(texto, encoding="utf-8")
        (video.with_suffix(".revision.json")).write_text(json.dumps(d, ensure_ascii=False, indent=1),
                                                         encoding="utf-8")
        print(texto)
        print(f"Informe guardado en {destino}")
        peor = min(peor, d["nota"])
    return 0 if peor >= 9 else 2  # 2 = hay algo que arreglar


if __name__ == "__main__":
    sys.exit(main())

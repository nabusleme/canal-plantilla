"""Genera la voz de un texto y los tiempos de cada palabra (para subtítulos).

Uso suelto: python scripts/voz.py guion.txt salida.mp3 palabras.json
"""
import asyncio
import json
import sys

import edge_tts

from pathlib import Path

# La voz se elige en canal.json (carpeta principal del proyecto)
_CANAL = json.loads((Path(__file__).resolve().parents[2] / "canal.json").read_text(encoding="utf-8"))
VOZ = _CANAL["voz"]["nombre"]
VELOCIDAD = _CANAL["voz"].get("velocidad", "+0%")
TONO = _CANAL["voz"].get("tono", "+0Hz")


async def _generar(texto: str, mp3_path: str) -> list[dict]:
    comm = edge_tts.Communicate(texto, VOZ, rate=VELOCIDAD, pitch=TONO, boundary="WordBoundary")
    palabras = []
    with open(mp3_path, "wb") as audio:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                audio.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                # offset y duration vienen en unidades de 100 ns
                palabras.append({
                    "texto": chunk["text"],
                    "inicio": chunk["offset"] / 10_000_000,
                    "fin": (chunk["offset"] + chunk["duration"]) / 10_000_000,
                })
    if not palabras:
        raise RuntimeError("La voz no devolvió tiempos de palabras")
    return palabras


def generar_voz(texto: str, mp3_path: str) -> list[dict]:
    """Escribe el MP3 y devuelve [{texto, inicio, fin}, ...] en segundos."""
    return asyncio.run(_generar(texto.strip(), mp3_path))


if __name__ == "__main__":
    guion_path, mp3_path, json_path = sys.argv[1:4]
    texto = open(guion_path, encoding="utf-8").read().strip()
    palabras = generar_voz(texto, mp3_path)
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump({"texto": texto, "palabras": palabras}, f, ensure_ascii=False, indent=1)
    print(f"{len(palabras)} palabras, termina en {palabras[-1]['fin']:.2f}s")

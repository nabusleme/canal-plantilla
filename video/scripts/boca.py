"""Calcula cuánto abrir la boca en cada cuadro del video, según el volumen de la voz.

Uso suelto: python scripts/boca.py voz.wav boca.json 30
Devuelve una lista con un valor de 0 (cerrada) a 1 (muy abierta) por cuadro.
"""
import array
import json
import math
import sys
import wave


def calcular_boca(wav_path: str, fps: int = 30) -> list[float]:
    with wave.open(wav_path, "rb") as w:
        assert w.getsampwidth() == 2 and w.getnchannels() == 1, "se espera WAV mono de 16 bits"
        rate = w.getframerate()
        muestras = array.array("h", w.readframes(w.getnframes()))

    por_cuadro = rate // fps
    rms = []
    for i in range(0, len(muestras), por_cuadro):
        bloque = muestras[i:i + por_cuadro]
        rms.append(math.sqrt(sum(s * s for s in bloque) / max(len(bloque), 1)))

    # Normaliza contra un volumen "alto" (percentil 95) para que no dependa de la grabación
    alto = sorted(rms)[int(len(rms) * 0.95)] or 1
    piso = alto * 0.08
    return [round(min(1.0, max(0.0, (v - piso) / (alto - piso))), 3) for v in rms]


if __name__ == "__main__":
    wav_path, json_path, fps = sys.argv[1:4]
    boca = calcular_boca(wav_path, int(fps))
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(boca, f)
    print(f"{len(boca)} cuadros ({len(boca) / int(fps):.2f}s)")

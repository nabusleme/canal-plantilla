"""Muestras de todos los estilos (colores, letra, fondo...) para elegir el del canal.

Uso (desde la carpeta video\\):
  python scripts/muestras_estilo.py                     → todos los temas de src/estilo.ts
  python scripts/muestras_estilo.py selva espacial      → solo esos
  python scripts/muestras_estilo.py --probar '{"tema":"selva","fuente":"bangers"}'

Deja out/muestras/<tema>.png (un cuadro del Short de ejemplo) y out/muestras/index.html para
verlos todos juntos en el navegador. No cambia canal.json: el estilo elegido se escribe después
en canal.json → "estilo".
"""
import html
import json
import re
import subprocess
import sys
from pathlib import Path

VIDEO = Path(__file__).resolve().parent.parent
SALIDA = VIDEO / "out" / "muestras"
NPX = "npx.cmd" if sys.platform == "win32" else "npx"
CUADRO = 260  # segundo ~8,7 del ejemplo: dibujo, subtítulos y cartel a la vista


def temas_disponibles() -> dict[str, str]:
    """Lee los temas (y su descripción) desde src/estilo.ts."""
    texto = (VIDEO / "src" / "estilo.ts").read_text(encoding="utf-8")
    bloque = texto[texto.index("export const TEMAS"):]
    return dict(re.findall(r'^  (\w+): \{\n    descripcion: "([^"]+)"', bloque, re.M))


def correr(cmd: list[str]) -> None:
    r = subprocess.run(cmd, cwd=VIDEO, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        raise RuntimeError((r.stdout + r.stderr)[-2000:])


def main() -> int:
    args = sys.argv[1:]
    temas = temas_disponibles()
    if args[:1] == ["--probar"]:
        pedidos = {"prueba": json.loads(args[1])}
        descripciones = {"prueba": args[1]}
    else:
        nombres = args or list(temas)
        faltan = [n for n in nombres if n not in temas]
        if faltan:
            print(f"No existen: {', '.join(faltan)}. Temas: {', '.join(temas)}")
            return 1
        pedidos = {n: {"tema": n} for n in nombres}
        descripciones = {n: temas[n] for n in nombres}

    SALIDA.mkdir(parents=True, exist_ok=True)
    print("Preparando (1 minuto)...")
    paquete = SALIDA / "_paquete"
    correr([NPX, "remotion", "bundle", "src/index.ts", f"--out-dir={paquete}", "--log=error"])
    for nombre, pedido in pedidos.items():
        print(f"  {nombre}...")
        props = SALIDA / "_props.json"
        props.write_text(json.dumps({"estiloMuestra": pedido}, ensure_ascii=False), encoding="utf-8")
        correr([NPX, "remotion", "still", str(paquete), "Short", str(SALIDA / f"{nombre}.png"),
                f"--frame={CUADRO}", f"--props={props}", "--scale=0.5", "--log=error"])
        correr([NPX, "remotion", "still", str(paquete), "Logo", str(SALIDA / f"{nombre}-logo.png"),
                f"--props={props}", "--scale=0.3", "--log=error"])
        props.unlink()

    tarjetas = "\n".join(
        f'<figure><img src="{n}.png"><figcaption><img class="logo" src="{n}-logo.png">'
        f"<b>{html.escape(n)}</b><br>{html.escape(d)}</figcaption></figure>"
        for n, d in descripciones.items())
    (SALIDA / "index.html").write_text(f"""<!doctype html><meta charset="utf-8"><title>Estilos del canal</title>
<style>body{{font-family:sans-serif;background:#f4f4f5;margin:24px}}h1{{font-size:22px}}
main{{display:flex;flex-wrap:wrap;gap:20px}}figure{{margin:0;width:270px;background:#fff;border-radius:12px;
padding:10px;box-shadow:0 2px 8px #0002}}figure>img{{width:100%;border-radius:8px}}
figcaption{{font-size:14px;margin-top:8px;line-height:1.35}}.logo{{width:44px;height:44px;border-radius:50%;
float:left;margin-right:8px}}</style><h1>Estilos del canal</h1><main>{tarjetas}</main>""", encoding="utf-8")
    print(f"Listo: {SALIDA / 'index.html'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""Lee automatizacion/lecciones.md: reglas aprendidas de las revisiones de Gemini.

Se agregan a las instrucciones de Claude al escribir guiones y armar tomas 3D, para no repetir fallas.
"""
from __future__ import annotations

import re
from pathlib import Path

ARCHIVO = Path(__file__).resolve().parent / "lecciones.md"


def leer(seccion: str) -> str:
    """Las viñetas de una sección ("Tomas 3D" o "Guion"), o "" si no hay."""
    if not ARCHIVO.exists():
        return ""
    texto = ARCHIVO.read_text(encoding="utf-8")
    m = re.search(rf"^## {re.escape(seccion)}\s*$(.*?)(?=^## |\Z)", texto, re.M | re.S)
    if not m:
        return ""
    vinetas = [l.strip() for l in m.group(1).splitlines()
               if l.strip().startswith("- ") and "Ninguna falla" not in l]
    return "\n".join(vinetas)


def para_prompt(seccion: str) -> str:
    """Bloque listo para sumar a las instrucciones de Claude (vacío si no hay lecciones)."""
    v = leer(seccion)
    if not v:
        return ""
    return ("\n\nLECCIONES DE REVISIONES ANTERIORES (fallas que ya pasaron en videos del canal; "
            "no las repitas):\n" + v)

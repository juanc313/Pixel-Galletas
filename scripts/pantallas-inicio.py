"""Pantallas de bienvenida de la app en iPhone y iPad (apple-touch-startup-image).

Android arma solo su pantalla de inicio con el color y el ícono del manifest;
iPhone no: sin estas imágenes muestra un destello blanco al abrir la app.
Cada imagen es el fondo índigo de la marca con el logo centrado, en el tamaño
exacto de cada pantalla (iOS solo usa la que coincide con el dispositivo).

Uso (desde la carpeta del proyecto):
    python scripts/pantallas-inicio.py

Genera public/img/inicio/apple-<ancho>x<alto>.png e imprime las etiquetas
<link> para el <head> de las páginas (ya están puestas; solo hace falta
volver a pegarlas si se agrega un tamaño a DISPOSITIVOS).
"""
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
LOGO = RAIZ / "public" / "img" / "logo.png"
SALIDA = RAIZ / "public" / "img" / "inicio"
FONDO = (0x15, 0x09, 0x4F)  # el mismo índigo de background_color en el manifest

# (ancho CSS, alto CSS, densidad): pantallas de iPhone y iPad en vertical.
DISPOSITIVOS = [
    (320, 568, 2),    # iPhone SE (1.ª generación)
    (375, 667, 2),    # iPhone 6/7/8, SE (2.ª y 3.ª)
    (414, 736, 3),    # iPhone 6/7/8 Plus
    (375, 812, 3),    # iPhone X, XS, 11 Pro, 12 mini, 13 mini
    (414, 896, 2),    # iPhone XR, 11
    (414, 896, 3),    # iPhone XS Max, 11 Pro Max
    (390, 844, 3),    # iPhone 12, 13, 14
    (428, 926, 3),    # iPhone 12/13 Pro Max, 14 Plus
    (393, 852, 3),    # iPhone 14 Pro, 15, 15 Pro, 16
    (430, 932, 3),    # iPhone 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
    (402, 874, 3),    # iPhone 16 Pro
    (440, 956, 3),    # iPhone 16 Pro Max
    (768, 1024, 2),   # iPad (9.7"), iPad mini
    (820, 1180, 2),   # iPad Air (10.9")
    (834, 1194, 2),   # iPad Pro 11"
    (1024, 1366, 2),  # iPad Pro 12.9"
]


def pantalla(ancho, alto, logo):
    lienzo = Image.new("RGB", (ancho, alto), FONDO)
    lado = min(logo.width, round(ancho * 0.4))  # el logo no se agranda más de su tamaño real
    marca = logo.resize((lado, lado), Image.LANCZOS)
    lienzo.paste(marca, ((ancho - lado) // 2, (alto - lado) // 2), marca)
    return lienzo


def main():
    SALIDA.mkdir(parents=True, exist_ok=True)
    logo = Image.open(LOGO).convert("RGBA")
    etiquetas = []
    for ancho_css, alto_css, densidad in DISPOSITIVOS:
        ancho, alto = ancho_css * densidad, alto_css * densidad
        nombre = f"apple-{ancho}x{alto}.png"
        # Paleta de 128 colores: el fondo es uno solo y el logo tiene pocos;
        # así cada imagen pesa una fracción de la versión a todo color.
        imagen = pantalla(ancho, alto, logo).quantize(colors=128, method=Image.Quantize.MEDIANCUT)
        imagen.save(SALIDA / nombre, optimize=True)
        etiquetas.append(
            f'  <link rel="apple-touch-startup-image" href="/img/inicio/{nombre}" '
            f'media="(device-width: {ancho_css}px) and (device-height: {alto_css}px) and '
            f'(-webkit-device-pixel-ratio: {densidad}) and (orientation: portrait)">'
        )
    total = sum((SALIDA / f"apple-{w * d}x{h * d}.png").stat().st_size for w, h, d in DISPOSITIVOS)
    print(f"{len(DISPOSITIVOS)} pantallas en {SALIDA} ({total // 1024} KB en total)\n")
    print("\n".join(etiquetas))


if __name__ == "__main__":
    main()

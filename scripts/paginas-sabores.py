# Páginas de cada sabor: WhatsApp muestra la FOTO de la galleta y Google las
# puede encontrar (están en el sitemap de src/app.js).
# Uso:  py scripts/paginas-sabores.py
#
# Por qué: el botón "Enviar por WhatsApp" abre el chat de Pixel Galletas
# directo (wa.me con el número), y un enlace así no puede llevar imágenes.
# Lo que sí hace WhatsApp es mostrar la vista previa de una PÁGINA que tenga
# etiquetas og: con una foto. Probado en celular real en los otros sitios:
# con un enlace directo a la imagen NO sale; con una página sí, y mejor en JPG.
#
# Crea, por cada sabor con foto real (public/img/sabores/<id>.webp):
#   public/img/sabores/og/<id>.jpg   foto JPG 600 px, fondo crema
#   public/s/<id>.html               página con og:image, descripción, cómo
#                                    pedirla y enlaces a los otros sabores
# El precio NO se escribe aquí: lo pone public/js/pagina-sabor.js desde el
# catálogo, para que nunca quede uno viejo. Los ingredientes salen de la
# descripción del catálogo; no agregues ninguno que no esté allá.
# Si cambias un texto, su inglés va en public/i18n/en.json (npm run traducir, o
# a mano); tests/idioma.test.js avisa si falta alguno.
# El mensaje del pedido enlaza a la del primer sabor (pedidos.js).
# Si agregas un sabor con foto a FOTOS (public/js/sabores.js), agrégalo aquí
# también; la prueba tests/datos-y-foto-pedido.test.js avisa si falta.
from PIL import Image
import html
import os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITIO = "https://www.pixelgalletas.com"
FONDO = (255, 246, 229)  # crema de la marca

# id: (nombre, qué es para el título de Google, descripción corta, cómo es)
SABORES = {
    "monster": ("Pixel Monster", "galleta azul Nueva York",
        "Galleta Nueva York azul turquesa con cobertura de chocolate blanco.",
        "Es la galleta azul de la casa: una masa turquesa, de color monstruo, con cobertura de chocolate blanco. "
        "Si buscas una galleta que se robe la foto en un cumpleaños gamer, empieza por esta."),
    "red-velvet": ("Pixel Red Velvet", "galleta red velvet Nueva York",
        "Galleta Nueva York red velvet, bien roja, con cobertura de chocolate blanco.",
        "El sabor red velvet de siempre, en versión galleta grande y generosa: masa roja intensa con cobertura "
        "de chocolate blanco. Un clásico para regalar."),
    "chocolate": ("Pixel Chocolate", "galleta de chocolate Nueva York",
        "Galleta Nueva York de chocolate con chips de cacao y galleta Biscolata.",
        "Para quien siempre elige chocolate: chips de cacao por toda la masa y una galleta Biscolata en el centro, "
        "como la pieza clave del nivel."),
    "areklim": ("Pixel AreKlim", "galleta de arequipe y leche Klim",
        "Galleta Nueva York de arequipe con leche Klim, M&M y chocolate blanco.",
        "Una fusión con sabor a casa: arequipe y leche Klim en la misma galleta, con M&M de colores y chocolate "
        "blanco. El nombre junta sus dos ingredientes: Are de arequipe y Klim de la leche."),
    "red-monster": ("Pixel Red Monster", "galleta bicolor red velvet",
        "Galleta Nueva York bicolor: mitad red velvet, mitad monster.",
        "Dos personajes en una sola galleta: un lado rojo de red velvet y otro turquesa de Pixel Monster. "
        "Es la opción si no te decides entre los dos."),
    "special-edition": ("Pixel Special Edition", "galleta de cuatro colores",
        "Edición especial de cuatro colores: todos nuestros sabores combinados.",
        "El jefe final del catálogo: una galleta de cuatro colores que combina los sabores de la casa. "
        "Puedes llevarla sola o en un combo con galletas normales, que sale más barato."),
}


def pagina(id_sabor, nombre, que_es, descripcion, como_es):
    e = lambda t: html.escape(t, quote=True)
    url = f"{SITIO}/s/{id_sabor}.html"
    foto = f"{SITIO}/img/sabores/og/{id_sabor}.jpg"
    otros = "\n".join(
        f'<li><a href="/s/{otro}.html"><img src="/img/sabores/chico/{otro}.webp" alt="" width="64" height="64" loading="lazy">{e(datos[0])}</a></li>'
        for otro, datos in SABORES.items() if otro != id_sabor
    )
    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(nombre)}: {e(que_es)} en Cúcuta</title>
<meta name="description" content="{e(descripcion)} Hecha a mano y por encargo en Cúcuta. Pide desde una.">
<link rel="canonical" href="{e(url)}">
<link rel="icon" href="/img/favicon.png">
<meta property="og:type" content="product">
<meta property="og:locale" content="es_CO">
<meta property="og:site_name" content="Pixel Galletas">
<meta property="og:title" content="{e(nombre)} · Pixel Galletas">
<meta property="og:description" content="{e(descripcion)}">
<meta property="og:url" content="{e(url)}">
<meta property="og:image" content="{e(foto)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:alt" content="Galleta {e(nombre)}">
<link rel="stylesheet" href="/css/pagina-sabor.css">
<script src="/js/idioma.js"></script>
<script type="module" src="/js/pagina-sabor.js"></script>
</head>
<body>
<header>
<a href="/?directo=1">← Pixel Galletas</a>
<button type="button" class="btn-idioma" data-idioma-boton data-actual="es" translate="no" aria-label="ES EN: idioma español, cambiar a inglés" title="Switch to English"><span lang="es">ES</span> <span lang="en">EN</span></button>
</header>
<main>
<img class="foto" src="/img/sabores/og/{id_sabor}.jpg" alt="Galleta {e(nombre)}" width="600" height="600">
<h1>{e(nombre)}</h1>
<p>{e(descripcion)}</p>
<p class="precio" id="precio" data-sabor="{id_sabor}">Mira el precio en el catálogo</p>
<a class="boton" href="/?directo=1#catalogo">Pedir en Pixel Galletas</a>
<h2>Cómo es</h2>
<p>{e(como_es)}</p>
<h2>Cómo pedirla</h2>
<p>Agrégala al carrito desde el catálogo; puedes pedir desde una sola galleta. La horneamos por encargo en Cúcuta y te escribimos por WhatsApp para acordar el día y la hora. La recoges gratis en el Centro Comercial La Estrella o te la llevamos a Cúcuta, Villa del Rosario, Los Patios y El Zulia.</p>
<p><a href="/preguntas-gamer.html">Domicilios, pagos y descuentos</a> · <a href="/terminos.html#alergenos">Alérgenos</a></p>
<h2>Otros sabores</h2>
<ul>
{otros}
</ul>
<p><a href="/combo-personalizado.html">Arma tu combo personalizado</a></p>
</main>
</body>
</html>
"""


def main():
    carpeta_og = os.path.join(RAIZ, "public", "img", "sabores", "og")
    carpeta_s = os.path.join(RAIZ, "public", "s")
    os.makedirs(carpeta_og, exist_ok=True)
    os.makedirs(carpeta_s, exist_ok=True)
    for id_sabor, datos in SABORES.items():
        origen = os.path.join(RAIZ, "public", "img", "sabores", id_sabor + ".webp")
        if not os.path.exists(origen):
            print(f"Aviso: falta {origen}; se salta {id_sabor}")
            continue
        im = Image.open(origen).convert("RGBA")
        im.thumbnail((600, 600))
        lienzo = Image.new("RGB", (600, 600), FONDO)
        lienzo.paste(im, ((600 - im.width) // 2, (600 - im.height) // 2), im)
        lienzo.save(os.path.join(carpeta_og, id_sabor + ".jpg"), "JPEG", quality=82, optimize=True, progressive=True)
        with open(os.path.join(carpeta_s, id_sabor + ".html"), "w", encoding="utf-8", newline="\n") as f:
            f.write(pagina(id_sabor, *datos))
    print(f"Listo: {len(SABORES)} páginas en public/s/ y fotos JPG en public/img/sabores/og/")


if __name__ == "__main__":
    main()

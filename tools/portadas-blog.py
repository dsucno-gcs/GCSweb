"""Genera las portadas del blog (1200x600) y las enlaza en blog/index.html.

Volver a correr cuando lleguen las capturas de Kolia y Yeastar: basta cambiar PORTADAS.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SITE = Path(__file__).resolve().parent.parent
CAPS = SITE / "assets" / "capturas"
OUT = SITE / "assets" / "blog"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1200, 600
GREEN = (33, 206, 121)


def font(name, size):
    return ImageFont.truetype(f"C:/Windows/Fonts/{name}", size)


def fondo():
    """Grafito con un halo verde suave y una linea de acento."""
    grad = Image.linear_gradient("L").resize((W, H))
    base = Image.composite(Image.new("RGB", (W, H), (17, 20, 23)), Image.new("RGB", (W, H), (40, 45, 51)), grad)
    halo = Image.new("L", (W, H), 0)
    ImageDraw.Draw(halo).ellipse((760, -260, 1380, 240), fill=70)
    halo = halo.filter(ImageFilter.GaussianBlur(120))
    base.paste(Image.new("RGB", (W, H), GREEN), (0, 0), halo)
    return base.convert("RGBA")


def tarjeta(base, img, x, y, ancho, radio=18):
    """Pega una captura con esquinas redondeadas y sombra."""
    img = img.resize((ancho, round(img.height * ancho / img.width)), Image.LANCZOS).convert("RGBA")
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, img.width - 1, img.height - 1), radio, fill=255)
    sombra = Image.new("RGBA", base.size, (0, 0, 0, 0))
    ImageDraw.Draw(sombra).rounded_rectangle((x, y + 22, x + img.width, y + 22 + img.height), radio, fill=(0, 0, 0, 150))
    base.alpha_composite(sombra.filter(ImageFilter.GaussianBlur(28)))
    base.paste(img, (x, y), mask)


def captura(nombre, caja):
    """Recorte expresado sobre la captura de 1600 px de ancho."""
    return Image.open(CAPS / nombre).convert("RGB").crop(caja)


def con_captura(nombre, caja, ancho=940):
    base = fondo()
    img = captura(nombre, caja)
    alto = round(img.height * ancho / img.width)
    tarjeta(base, img, (W - ancho) // 2, max(70, (H - alto) // 2), ancho)
    return base


def texto_centrado(d, y, texto, fnt, color):
    d.text(((W - d.textlength(texto, font=fnt)) / 2, y), texto, font=fnt, fill=color)


def kolia():
    base = fondo()
    d = ImageDraw.Draw(base)
    texto_centrado(d, 190, "Kolia", font("segoeuib.ttf", 150), (255, 255, 255))
    d.rounded_rectangle((540, 385, 660, 393), 4, fill=GREEN)
    texto_centrado(d, 415, "Omnicanalidad, desarrollada por GrupoCESA", font("segoeui.ttf", 32), (200, 206, 212))
    return base


def yeastar():
    base = fondo()
    d = ImageDraw.Draw(base)
    disco = (450, 110, 750, 410)
    d.ellipse(disco, fill=(255, 255, 255))
    badge = Image.open(SITE / "assets/logos/yeastar-diamond-partner-badge.png").convert("RGBA").resize((270, 270), Image.LANCZOS)
    base.alpha_composite(badge, (465, 125))
    texto_centrado(d, 445, "Telefonía IP para empresas", font("seguisb.ttf", 40), (255, 255, 255))
    return base


PORTADAS = {
    # articulo: (generador, texto alternativo)
    "que-es-un-voicebot": (lambda: con_captura("aris-instrucciones.webp", (373, 55, 1445, 685)),
                           "Panel de ARIS: instrucciones de un agente de voz"),
    "voicebot-vs-chatbot": (lambda: con_captura("aris-conocimiento.webp", (373, 70, 1445, 455)),
                            "Panel de ARIS: base de conocimiento del agente"),
    "ia-cobranzas-atencion-argentina": (lambda: con_captura("aris-metricas.webp", (404, 255, 1406, 525)),
                                        "Panel de ARIS: tendencia de llamadas por día"),
    "cuanto-cuesta-un-voicebot": (lambda: con_captura("aris-metricas.webp", (1010, 125, 1412, 258), 760),
                                  "Panel de ARIS: duración promedio y minutos consumidos"),
    "mejores-voicebots-argentina-2026": (lambda: con_captura("aris-metricas.webp", (216, 55, 1600, 525), 1000),
                                         "Panel de métricas de llamadas de ARIS"),
    "omnicanalidad-con-ia": (kolia, "Kolia, plataforma de omnicanalidad de GrupoCESA"),
    "telefonia-ip-yeastar-argentina": (yeastar, "Yeastar Diamond Partner"),
}

for slug, (generar, _) in PORTADAS.items():
    generar().convert("RGB").save(OUT / f"{slug}.webp", "WEBP", quality=88, method=6)

# ---- Enlazar en el indice del blog
import re

idx = SITE / "blog" / "index.html"
html = idx.read_bytes().decode("utf-8")
crlf = "\r\n" in html
html = html.replace("\r\n", "\n")


def img(slug):
    return f'<img src="../assets/blog/{slug}.webp" alt="{PORTADAS[slug][1]}" width="1200" height="600" loading="lazy">'


total = 0
for slug in PORTADAS:
    patron = re.compile(rf'(<a href="{slug}\.html" class="post-thumb g\d"[^>]*>).*?(</a>)', re.S)
    html, n = patron.subn(lambda m: f"{m[1]}\n                {img(slug)}\n              {m[2]}", html)
    total += n

html, n = re.subn(r'<div class="ft-art">\s*<div class="orb-mini">\s*<div class="eq">.*?</div>\s*</div>\s*</div>',
                  lambda m: f'<div class="ft-art">\n              {img("que-es-un-voicebot")}\n            </div>', html, flags=re.S)
if n or total:
    print(f"tarjetas: {total}, destacada: {n}")
idx.write_bytes((html.replace("\n", "\r\n") if crlf else html).encode("utf-8"))

css = SITE / "subpage.css"
texto = css.read_bytes().decode("utf-8")
if "Portadas del blog" not in texto:
    nl = "\r\n" if "\r\n" in texto else "\n"
    bloque = [
        "", "/* ---------- Portadas del blog ---------- */",
        ".post-thumb img{width:100%;height:100%;object-fit:cover;transition:transform .4s var(--ease)}",
        ".post-card:hover .post-thumb img{transform:scale(1.04)}",
        ".blog-feat .ft-art{overflow:hidden}",
        ".blog-feat .ft-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}",
        "",
    ]
    css.write_bytes((texto.rstrip("\r\n") + nl + nl.join(bloque)).encode("utf-8"))

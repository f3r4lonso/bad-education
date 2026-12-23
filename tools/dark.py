"""Portada, logo y recortes oscuros a partir del arte v3.

Uso: python tools/dark.py  (necesita Pillow, numpy y scipy)
Escribe assets/title.webp, assets/logo.webp, assets/cover.jpg y los primeros planos.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
V3, OUT = ROOT / "docs/art/v3", ROOT / "assets"
W, H = 1440, 810
rng = np.random.default_rng(817)


def load(name):
    return Image.open(V3 / f"{name}.webp").convert("RGB")


def ramp(values, low, high):
    x = np.clip((values - low) / (high - low), 0, 1)
    return x * x * (3 - 2 * x)


def title():
    src = load("f3-05")
    lum = np.asarray(src.convert("L")).astype(int)
    # La silueta de Steiner es la mancha oscura más grande de la pared derecha.
    box = np.zeros(lum.shape, bool)
    box[60:690, 900:1265] = True
    labels, _ = ndimage.label((lum < 34) & box)
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    shape = ndimage.binary_fill_holes(ndimage.binary_closing(labels == sizes.argmax(), iterations=2))
    mask = Image.fromarray((shape * 255).astype("uint8")).crop((900, 60, 1265, 690))
    # Se borra la original rellenando el hueco con el color de la pared cercana.
    grown = ndimage.binary_dilation(shape, iterations=7)
    pixels = np.asarray(src).astype(float)
    keep = (~grown).astype(float)
    weight = ndimage.gaussian_filter(keep, 22) + 1e-6
    fill = np.dstack([ndimage.gaussian_filter(pixels[..., c] * keep, 22) / weight for c in range(3)])
    src = Image.fromarray(np.where(grown[..., None], fill, pixels).astype("uint8"))
    # La sombra crece hasta que los pies se pierden en el suelo.
    scale = 1.25
    big = mask.resize((int(365 * scale), int(630 * scale)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
    shade = Image.new("L", src.size)
    shade.paste(big, (858, 50))
    img = Image.composite(Image.new("RGB", src.size, (6, 6, 9)), src, shade.point(lambda v: int(v * 0.96)))
    # La escena se desplaza a la derecha y deja el tercio izquierdo a oscuras.
    zoom = 0.9
    img = img.resize((int(W * zoom), int(H * zoom)), Image.LANCZOS)
    canvas = Image.new("RGB", (W, H), (5, 5, 8))
    left, top = W - img.width + 40, H - img.height
    canvas.paste(img, (left, top))
    canvas = ImageEnhance.Color(canvas).enhance(0.62)
    a = np.asarray(canvas).astype(float)
    y, x = np.mgrid[0:H, 0:W]
    lamp = np.exp(-(((x - 880) / 430) ** 2 + ((y - 330) / 330) ** 2))
    light = 0.2 + 0.95 * lamp
    light *= ramp(x, left + 10, left + 330) * ramp(y, top, top + 90)
    light *= 1 - 0.75 * ramp(y, 640, H)
    a = a * light[..., None] * np.array([0.95, 1.0, 0.86])
    a += rng.normal(0, 2.2, (H // 2, W // 2)).repeat(2, 0).repeat(2, 1)[..., None]
    a = np.maximum(a, [5, 5, 8])
    return Image.fromarray(np.clip(a, 0, 255).astype("uint8"))


def logo():
    """Dos líneas de tiza rasgada, dibujadas en pequeño y ampliadas a píxel vivo."""
    w, h = 300, 128
    out = Image.new("RGBA", (w, h))
    for text, size, y, color in (
        ("BAD", 84, 0, (150, 34, 30)),
        ("EDUCATION", 44, 80, (214, 203, 178)),
    ):
        font = ImageFont.truetype("palab.ttf", size)
        layer = Image.new("L", (w, h))
        d = ImageDraw.Draw(layer)
        l, t, r, b = d.textbbox((0, 0), text, font=font)
        d.text((4 - l, y - t + 4), text, font=font, fill=255)
        a = np.asarray(layer).astype(float)
        # Borde irregular, polvo y arañazos inclinados.
        jitter = ndimage.gaussian_filter(rng.normal(0, 1, (h, w)), 1.1) * size / 21
        yy, xx = np.mgrid[0:h, 0:w]
        a = ndimage.map_coordinates(a, [yy + jitter * 0.45, xx + jitter], order=1)
        dust = ndimage.gaussian_filter(rng.random((h, w)), 0.7)
        a[dust < 0.31] *= 0.15
        cuts = Image.new("L", (w, h))
        dc = ImageDraw.Draw(cuts)
        for _ in range(10):
            x0, y0 = rng.integers(-20, w), rng.integers(0, h)
            dc.line((x0, y0, x0 + rng.integers(25, 85), y0 - rng.integers(4, 26)), fill=255)
        a[np.asarray(cuts) > 0] *= 0.1
        alpha = Image.fromarray(np.where(a > 105, 255, 0).astype("uint8"))
        tone = np.array(color) * (0.78 + 0.34 * dust[..., None])
        solid = Image.fromarray(np.clip(tone, 0, 255).astype("uint8")).convert("RGBA")
        solid.putalpha(alpha)
        out.alpha_composite(solid)
    box = out.getbbox()
    out = out.crop(box)
    return out.resize((out.width * 3, out.height * 3), Image.NEAREST)


def crop(name, x, y, w, light=1.0, color=0.85):
    """Primer plano 16:9 de una escena v3; medidas en fracción del ancho y alto."""
    im = load(name)
    im = im.crop((int(x * im.width), int(y * im.height), int((x + w) * im.width), int((y + w) * im.height)))
    im = im.resize((960, 540), Image.LANCZOS)
    return ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(color)).enhance(light)


if __name__ == "__main__":
    cover, mark = title(), logo()
    cover.save(OUT / "title.webp", quality=88, method=6)
    mark.save(OUT / "logo.webp", lossless=True, method=6)
    small = mark.resize((int(W * 0.3), int(W * 0.3 * mark.height / mark.width)), Image.LANCZOS)
    cover = cover.convert("RGBA")
    cover.alpha_composite(small, (60, 70))
    cover.convert("RGB").resize((1200, 675), Image.LANCZOS).save(OUT / "cover.jpg", quality=86)
    for file, args in {
        "lock": ("q-ok", 0.26, 0.2, 0.43, 0.62),
        "last": ("f4-05", 0.27, 0.35, 0.5, 0.95),
        "hearts": ("02-05", 0.5, 0.06, 0.5, 0.85),
        "paper": ("d-02", 0.22, 0.27, 0.46, 0.85),
        "pages": ("d-02", 0.53, 0.37, 0.28, 0.8),
        "bell": ("01-05", 0.22, 0.2, 0.4, 0.75),
        "under-door": ("to-04", 0.27, 0.5, 0.46, 0.85),
    }.items():
        crop(*args).save(OUT / f"{file}.webp", quality=84, method=6)
